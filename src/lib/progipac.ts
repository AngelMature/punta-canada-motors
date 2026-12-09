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
    const writer = ds.writable.getWriter();
    writer.write(bytes as unknown as BufferSource).catch(() => {});
    writer.close().catch(() => {});
    const buf = await new Response(ds.readable).arrayBuffer();
    const u8 = new Uint8Array(buf);
    let out = '';
    const CH = 0x8000;
    for (let i = 0; i < u8.length; i += CH) out += String.fromCharCode(...u8.subarray(i, i + CH));
    return out;
  } catch {
    return null;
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
    if (e - s < 20 || e - s > 400000) continue;
    const txt = await inflate(pdf.subarray(s, e));
    if (!txt || !txt.includes('BT') || !/T[jJ]/.test(txt)) continue;
    const bt = /BT([\s\S]*?)ET/g;
    let b: RegExpExecArray | null;
    while ((b = bt.exec(txt)) !== null) {
      let t = '';
      const strs = b[1].matchAll(/<([0-9a-fA-F]+)>|\(((?:\\.|[^\\)])*)\)/g);
      for (const p of strs) t += p[1] !== undefined ? hexToBytes(p[1]) : unescapePdf(p[2]);
      if (t.includes('[PRG-') || /\[\d{4,7}\]/.test(t)) parts.push(latin1ToText(t));
    }
  }
  onProgress?.(ranges.length, ranges.length);
  return parts.join('');
}

const HEADER_RE = /(\d)\.\d\d(\d{3}-\d{2,6}[A-Z]{0,3}?)\s*(Droit|Gauche)?\s*#(\d+)\s+/g;

/** Convierte el texto concatenado de la factura en registros crudos (sin precios ni datos de proveedor). */
export function parseProgipacText(text: string): { records: RawProgipacRecord[]; skipped: number } {
  const heads: Array<{ idx: number; end: number; qty: number; hollander: string; side: string; id: string }> = [];
  let m: RegExpExecArray | null;
  HEADER_RE.lastIndex = 0;
  while ((m = HEADER_RE.exec(text)) !== null) {
    heads.push({ idx: m.index, end: m.index + m[0].length, qty: parseInt(m[1], 10), hollander: m[2], side: m[3] ?? '', id: m[4] });
  }
  const records: RawProgipacRecord[] = [];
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
    const catName = pre.split(/\s{2,}/).pop()!.trim();
    const after = chunk.slice(prgPos + tagLen);
    const cm = after.match(/^(\d{3}) - /);
    if (!cm || !catName) { skipped++; continue; }
    let body = after.slice(cm[0].length);
    if (body.startsWith(catName)) body = body.slice(catName.length);
    const dem = body.match(/Demande:\s*(.*)$/s);
    let demande = '';
    if (dem) {
      // Texto hasta el inicio del siguiente renglón (cantidad + ---/OLD CORE/código), quitando el código de bodega final
      const cut = dem[1].search(/\d\.\d\d(?:---|OLD CORE|\d{2,3}-\d)/);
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
      .split(/\d{2}-\d{4}-\d{2}|\d\.\d\d(?:---|OLD CORE|\d{2,3}-)|OLD CORE|Demande/)[0]
      .replace(/[A-Z]\d{4}\s*$/, '')
      .trim();
    const ym = vehPart.match(/^(\d{4})\s+(.*)$/s);
    records.push({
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
    });
  }
  return { records, skipped };
}
