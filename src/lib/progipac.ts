/**
 * Lector de facturas Progipac/ARPAC (PDF) sin dependencias externas.
 * Se usa tanto en Node (script de extracción) como en el navegador (/admin).
 * IMPORTANTE: solo se conservan datos técnicos de la pieza. Precios, proveedor,
 * VIN del donante, bodegas y descuentos NUNCA se leen ni se guardan.
 */

export interface RawProgipacRecord {
  qty: number;
  hollander: string;
  side: 'Droit' | 'Gauche' | '';
  prg: string; // número numérico del PRG
  catCode: string; // ej. "630"
  catName: string; // ej. "PHARE ASSEMBLE"
  spec: string; // texto técnico en inglés/francés
  quality: string; // A, B, C...
  year: number | null;
  vehicle: string; // texto libre "HONDA CIVIC SDN LX"
  demande: string; // "HONDA CIVIC" (marca + modelo base)
}

const WIN1252 = new TextDecoder('windows-1252');

function unescapePdf(s: string): string {
  return s
    .replace(/\\([nrtbf])/g, (_m, c: string) => ({ n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' })[c] ?? '')
    .replace(/\\([0-7]{1,3})/g, (_m, o: string) => String.fromCharCode(parseInt(o, 8) & 255))
    .replace(/\\([()\\])/g, '$1');
}

function hexToBytes(h: string): string {
  let out = '';
  for (let i = 0; i + 1 < h.length; i += 2) out += String.fromCharCode(parseInt(h.slice(i, i + 2), 16));
  return out;
}

function latin1ToText(s: string): string {
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i) & 255;
  return WIN1252.decode(bytes);
}

async function inflate(bytes: Uint8Array): Promise<string | null> {
  // DecompressionStream rechaza bytes sobrantes tras el stream; se reintenta recortando el final.
  for (let trim = 0; trim <= 3; trim++) {
    const r = await inflateOnce(trim ? bytes.subarray(0, bytes.length - trim) : bytes);
    if (r !== null) return r;
  }
  return null;
}

async function inflateOnce(bytes: Uint8Array): Promise<string | null> {
  try {
    const ds = new DecompressionStream('deflate');
    const readPromise = new Response(ds.readable).arrayBuffer();
    const writer = ds.writable.getWriter();
    writer.write(bytes as unknown as BufferSource).catch(() => {});
    writer.close().catch(() => {});
    const buf = await readPromise;
    const u8 = new Uint8Array(buf);
    let out = '';
    const CH = 0x8000;
    for (let i = 0; i < u8.length; i += CH) out += String.fromCharCode(...u8.subarray(i, i + CH));
    return out;
  } catch {
    return null;
  }
}

/**
 * Extrae bloques de texto BT..ET de un stream PDF respetando cadenas (...) y <hex>.
 * Evita que palabras como "CHEVROLET", "JETTA", "COMPLET" o " ET " cierren el bloque antes de tiempo.
 */
function extractBtBlocks(txt: string, out: string[]): void {
  const n = txt.length;
  let i = 0;
  let inBT = false;
  let buf = '';

  const isDelim = (c: string) =>
    c === '' || c === ' ' || c === '\t' || c === '\r' || c === '\n' || c === '\f' ||
    c === '(' || c === ')' || c === '<' || c === '>' || c === '[' || c === ']' || c === '/' || c === '%';

  while (i < n) {
    const ch = txt[i];
    if (ch === '%') {
      // Comentario PDF hasta fin de línea
      while (i < n && txt[i] !== '\n' && txt[i] !== '\r') i++;
      continue;
    }
    if (ch === '(') {
      let depth = 1;
      const start = ++i;
      while (i < n && depth > 0) {
        const c = txt[i];
        if (c === '\\') { i += 2; continue; }
        if (c === '(') depth++;
        else if (c === ')') depth--;
        if (depth > 0) i++;
      }
      if (inBT) buf += unescapePdf(txt.slice(start, i));
      if (i < n && txt[i] === ')') i++;
      continue;
    }
    if (ch === '<') {
      if (txt[i + 1] === '<') { i += 2; continue; } // diccionario PDF <<...>>
      const start = ++i;
      while (i < n && txt[i] !== '>') i++;
      const hex = txt.slice(start, i).replace(/\s+/g, '');
      if (inBT && /^[0-9a-fA-F]+$/.test(hex)) buf += hexToBytes(hex);
      if (i < n && txt[i] === '>') i++;
      continue;
    }
    if ((ch === 'B' || ch === 'E') && txt[i + 1] === 'T') {
      const prev = i > 0 ? txt[i - 1] : '';
      const next = i + 2 < n ? txt[i + 2] : '';
      if (isDelim(prev) && isDelim(next)) {
        if (ch === 'B') {
          inBT = true;
          buf = '';
        } else if (inBT) {
          inBT = false;
          if (buf.includes('[PRG-') || /\[\d{4,7}\]/.test(buf)) out.push(latin1ToText(buf));
          buf = '';
        }
        i += 2;
        continue;
      }
    }
    i++;
  }
  if (inBT && (buf.includes('[PRG-') || /\[\d{4,7}\]/.test(buf))) {
    out.push(latin1ToText(buf));
  }
}

/** Extrae los bloques de texto que contienen piezas ([PRG-xxxxx]) en el orden del PDF. */
export async function extractProgipacTextFromPdf(
  pdf: Uint8Array,
  onProgress?: (done: number, total: number) => void
): Promise<string> {
  // Pasar a cadena "latin1" para localizar streams rápidamente
  let str = '';
  const CH = 0x8000;
  for (let i = 0; i < pdf.length; i += CH) str += String.fromCharCode(...pdf.subarray(i, i + CH));

  const ranges: Array<[number, number]> = [];
  const re = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(str)) !== null) {
    const s = m.index + m[0].length;
    const e = str.indexOf('endstream', s);
    if (e < 0) break;
    let et = e;
    if (str[et - 1] === '\n') et--;
    if (str[et - 1] === '\r') et--;
    ranges.push([s, et]);
    re.lastIndex = e + 9;
  }

  const parts: string[] = [];
  for (let i = 0; i < ranges.length; i++) {
    const [s, e] = ranges[i];
    if (onProgress && i % 100 === 0) onProgress(i, ranges.length);
    if (e - s < 20 || e - s > 10_000_000) continue;
    const txt = await inflate(pdf.subarray(s, e));
    if (!txt || !txt.includes('BT') || !/T[jJ]/.test(txt)) continue;
    extractBtBlocks(txt, parts);
  }
  onProgress?.(ranges.length, ranges.length);
  return parts.join('');
}

const HEADER_RE = /(\d)\.\d\d(\d{3,4}-(?:\d{2,6}[A-Z]{0,3}?|SPEC\d*))\s*(Droit|Gauche)?\s*#(\d+)\s+/g;

/** Convierte el texto concatenado de la factura en registros crudos (sin precios ni datos de proveedor). */
export function parseProgipacText(text: string): { records: RawProgipacRecord[]; skipped: number } {
  const heads: Array<{ idx: number; end: number; qty: number; hollander: string; side: string; id: string }> = [];
  let m: RegExpExecArray | null;
  HEADER_RE.lastIndex = 0;
  while ((m = HEADER_RE.exec(text)) !== null) {
    heads.push({ idx: m.index, end: m.index + m[0].length, qty: parseInt(m[1], 10), hollander: m[2], side: m[3] ?? '', id: m[4] });
  }
  const records: RawProgipacRecord[] = [];
  const seenIdx = new Map<string, number>();
  let skipped = 0;
  for (let i = 0; i < heads.length; i++) {
    const h = heads[i];
    const chunk = text.slice(h.end, i + 1 < heads.length ? heads[i + 1].idx : text.length);
    const prgTag = `[PRG-${h.id}]`;
    const numTag = `[${h.id}]`;
    let prgPos = chunk.indexOf(prgTag);
    let tagLen = prgTag.length;
    if (prgPos < 0) {
      prgPos = chunk.indexOf(numTag);
      tagLen = numTag.length;
    }
    if (prgPos < 0) { skipped++; continue; }
    const pre = chunk.slice(0, prgPos);
    // El nombre de categoría es lo que sigue al último hueco de 2+ espacios (tras el stock del donante)
    const rawCatName = pre.split(/\s{2,}/).pop()!.trim();
    const after = chunk.slice(prgPos + tagLen);
    const cm = after.match(/^(\d{3,4}) - /);
    if (!cm || !rawCatName) { skipped++; continue; }
    let body = after.slice(cm[0].length);
    if (body.startsWith(rawCatName)) body = body.slice(rawCatName.length);
    const catName = rawCatName.replace(/\$+/g, '').trim();
    const dem = body.match(/Demande:\s*(.*)$/s);
    let demande = '';
    if (dem) {
      // Texto hasta el inicio del siguiente renglón (cantidad + ---/OLD CORE/código), quitando el código de bodega final
      const cut = dem[1].search(/\d\.\d\d(?:---|OLD CORE|\d{2,4}-)/);
      const upper = (cut >= 0 ? dem[1].slice(0, cut) : dem[1]).match(/^[A-Z0-9().\/ \-]*/)![0];
      const raw = upper.trim().split(/\s+/);
      raw.pop();
      demande = raw.join(' ');
    }
    const head = dem ? body.slice(0, dem.index) : body;
    const q = head.match(/^(.*?)\s*Q(?:ualit[eé])?:\s*([A-Z])(.*)$/s);
    let spec = '';
    let quality = '';
    let vehPart = head;
    if (q) {
      spec = q[1].trim();
      quality = q[2];
      vehPart = q[3];
    }
    // Cortar todo lo que no sea el vehículo: stock/VIN del donante, siguiente renglón, notas de core
    vehPart = vehPart
      .split(/\d{2}-\d{4}-\d{2}|\d\.\d\d(?:---|OLD CORE|\d{2,4}-)|OLD CORE|Demande/)[0]
      .replace(/[A-Z]\d{4}\s*$/, '')
      .trim();
    const ym = vehPart.match(/^(\d{4})\s+(.*)$/s);
    const rec: RawProgipacRecord = {
      qty: h.qty || 1,
      hollander: h.hollander,
      side: h.side as RawProgipacRecord['side'],
      prg: h.id,
      catCode: cm[1],
      catName,
      spec,
      quality,
      year: ym ? parseInt(ym[1], 10) : null,
      vehicle: ym ? ym[2].replace(/\s+/g, ' ').trim() : '',
      demande,
    };
    const existing = seenIdx.get(h.id);
    if (existing !== undefined) {
      // Si el PDF consolidado repite la misma pieza en otra capa/página, conservar la versión más completa sin duplicar.
      const prev = records[existing];
      if ((!prev.year && rec.year) || (!prev.vehicle && rec.vehicle)) {
        records[existing] = rec;
      }
      continue;
    }
    seenIdx.set(h.id, records.length);
    records.push(rec);
  }
  return { records, skipped };
}
