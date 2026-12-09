import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import {
  Upload,
  Lock,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  Search,
  FileText,
  LogOut,
  Rocket,
  BarChart3,
  Package,
  RefreshCw,
} from 'lucide-react';
import { CATEGORIES, buildItems, type CategoryId, type InventoryItem, type InventoryManifest } from '@/lib/inventory';
import { normalizeText } from '@/lib/use-inventory';

type Mode = 'replace' | 'add';
type AdminTab = 'inventario' | 'demanda';
type DaysFilter = 7 | 30 | 0;

interface DemandStats {
  ok: boolean;
  days: number;
  totals: {
    events: number;
    searches: number;
    zeroSearches: number;
    views: number;
    whatsapp: number;
    forms: number;
  };
  topSearches: Array<{ label: string; count: number; lastResults: number }>;
  zeroResultSearches: Array<{
    label: string;
    q: string;
    marca: string;
    modelo: string;
    anio: string;
    cat: string;
    count: number;
    lastSeen: string;
  }>;
  topViews: Array<{ id: string; partType: string; cat: string; count: number }>;
  topWhatsapp: Array<{ id: string; partType: string; cat: string; count: number }>;
  formRequests: {
    types: Array<{ label: string; count: number }>;
    brands: Array<{ label: string; count: number }>;
    vehicles: Array<{ label: string; count: number }>;
    years: Array<{ label: string; count: number }>;
  };
  categories: Array<{ cat: string; searches: number; views: number; whatsapp: number; total: number }>;
}

const input =
  'w-full px-3.5 py-2.5 text-sm bg-white border border-border rounded text-foreground focus:outline-none focus:border-primary';
const lbl = 'block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-wider px-6 py-3.5 rounded transition-colors cursor-pointer';
const btnGhost =
  'inline-flex items-center justify-center gap-2 border border-border hover:border-primary bg-white text-foreground text-xs font-semibold uppercase tracking-wider px-4 py-2.5 rounded transition-colors cursor-pointer';

function guessCategory(text: string): CategoryId {
  const t = normalizeText(text);
  if (/transmision|caja|cvt/.test(t)) return 'transmisiones';
  if (/motor de arranque|arranque|computadora|ecm|modulo|abs/.test(t)) return 'electronica-arranque';
  if (/faro|luz|mica|puerta|compuerta|baul|capot|bonete|guardalodo|parachoque/.test(t)) return 'carroceria-iluminacion';
  if (/carter/.test(t)) return 'componentes-motor';
  if (/cardan|eje|cremallera|direccion|diferencial|muelle|ballesta|rodamiento|maza|suspension/.test(t)) return 'tren-motriz';
  if (/motor/.test(t)) return 'motores';
  return 'componentes-motor';
}

function categoryTitle(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.titulo || id || 'General';
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  const delim =
    text.split('\n')[0].includes(';') && !text.split('\n')[0].includes(',')
      ? ';'
      : text.split('\n')[0].includes('\t')
        ? '\t'
        : ',';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === delim) {
      row.push(cur);
      cur = '';
    } else if (c === '\n') {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else if (c !== '\r') cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

function itemsFromCsv(text: string, contenedor: string): InventoryItem[] {
  const rows = parseCsv(text);
  if (rows.length < 2) return [];
  const head = rows[0].map((h) => normalizeText(h.trim()));
  const col = (...names: string[]) => head.findIndex((h) => names.some((n) => h === n || h.startsWith(n)));
  const iNombre = col('pieza', 'nombre', 'descripcion', 'producto');
  const iMarca = col('marca');
  const iModelo = col('modelo');
  const iAnio = col('anio', 'ano', 'year');
  const iDet = col('detalle', 'especificacion', 'notas');
  const iRef = col('ref', 'id', 'codigo', 'sku');
  const iCant = col('cantidad', 'qty');
  const iGrado = col('grado', 'calidad');
  const iCat = col('categoria');
  if (iNombre < 0) {
    throw new Error(
      'El CSV debe tener una columna "Pieza" (o "Nombre"). Columnas opcionales: Marca, Modelo, Año, Detalles, Referencia, Cantidad, Grado.'
    );
  }
  const stamp = Date.now().toString(36).toUpperCase();
  return rows
    .slice(1)
    .map((r, n) => {
      const nombre = (r[iNombre] ?? '').trim();
      const catText = iCat >= 0 ? r[iCat] ?? '' : '';
      const cat = (CATEGORIES.find((c) => normalizeText(c.titulo) === normalizeText(catText) || c.id === catText)?.id ??
        guessCategory(nombre)) as CategoryId;
      const anio = parseInt(r[iAnio] ?? '', 10);
      return {
        id: ((iRef >= 0 && r[iRef]?.trim()) || `MAN-${stamp}-${n + 1}`).replace(/[^A-Za-z0-9\-_]/g, ''),
        cat,
        tipo: nombre,
        nombre,
        marca: (r[iMarca] ?? '').trim(),
        modelo: (r[iModelo] ?? '').trim(),
        anio: Number.isFinite(anio) ? anio : null,
        detalles:
          iDet >= 0 && r[iDet]?.trim()
            ? r[iDet]
                .split(/[;|]/)
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        interchange: '',
        grado: (r[iGrado] ?? '').trim().slice(0, 1).toUpperCase(),
        estado: 'disponible' as const,
        cantidad: Math.max(1, parseInt(r[iCant] ?? '1', 10) || 1),
        contenedor,
      };
    })
    .filter((i) => i.nombre);
}

async function postInventory(
  body: unknown
): Promise<{ ok: boolean; error?: string; total?: number; syncedToGitHub?: boolean; syncNote?: string }> {
  let res: Response;
  try {
    res = await fetch('/api/inventory', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, error: 'No se pudo conectar con el servidor.' };
  }
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) {
    return {
      ok: false,
      error:
        'El servidor no tiene activo el guardado (falta api/inventory.php). Use "Descargar respaldo" y súbalo a data/inventario.json.',
    };
  }
  const json = (await res.json()) as {
    ok?: boolean;
    error?: string;
    total?: number;
    syncedToGitHub?: boolean;
    syncNote?: string;
  };
  return {
    ok: res.ok && json.ok === true,
    error: json.error,
    total: json.total,
    syncedToGitHub: json.syncedToGitHub,
    syncNote: json.syncNote,
  };
}

async function fetchDemandStats(password: string, days: DaysFilter): Promise<{ stats?: DemandStats; error?: string }> {
  try {
    const res = await fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'stats', password, days }),
    });
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('application/json')) {
      return { error: 'El endpoint api/track.php aún no está activo en este servidor.' };
    }
    const json = (await res.json()) as DemandStats & { error?: string };
    if (!res.ok || !json.ok) {
      return { error: json.error || 'No se pudieron cargar las estadísticas de demanda.' };
    }
    return { stats: json };
  } catch {
    return { error: 'No se pudo conectar con /api/track.' };
  }
}

function csvCell(val: string | number): string {
  const s = String(val ?? '');
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function SimpleBarList({
  rows,
  emptyText,
  accent = false,
}: {
  rows: Array<{ key: string; label: string; sub?: string; count: number }>;
  emptyText: string;
  accent?: boolean;
}) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">{emptyText}</p>;
  }
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const pct = Math.max(4, Math.round((r.count / max) * 100));
        return (
          <li key={r.key} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-xs sm:text-sm">
              <div className="min-w-0">
                <span className="font-medium text-foreground break-words">{r.label}</span>
                {r.sub && <span className="text-xs text-muted-foreground ml-2">{r.sub}</span>}
              </div>
              <span className="font-mono text-xs font-semibold text-foreground shrink-0">{r.count}</span>
            </div>
            <div className="h-2 bg-secondary rounded overflow-hidden">
              <div
                className={`h-full rounded ${accent ? 'bg-accent' : 'bg-primary'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminPage() {
  const [password, setPassword] = useState<string>(() =>
    typeof window !== 'undefined' ? sessionStorage.getItem('pcm-admin') ?? '' : ''
  );
  const [authed, setAuthed] = useState(false);
  const [pwInput, setPwInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('inventario');

  const [contenedor, setContenedor] = useState('');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [pending, setPending] = useState<InventoryItem[] | null>(null);
  const [pendingName, setPendingName] = useState('');
  const [mode, setMode] = useState<Mode>('replace');
  const [progress, setProgress] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(30);

  // Estado de la pestaña Demanda
  const [days, setDays] = useState<DaysFilter>(30);
  const [demand, setDemand] = useState<DemandStats | null>(null);
  const [demandLoading, setDemandLoading] = useState(false);
  const [demandError, setDemandError] = useState('');

  const loadCurrent = useCallback(async () => {
    try {
      const r = await fetch('/data/inventario.json', { cache: 'no-cache' });
      const m = (await r.json()) as InventoryManifest;
      setItems(m.items ?? []);
      setContenedor(m.contenedor ?? '');
    } catch {
      setItems([]);
    }
    setLoaded(true);
    setDirty(false);
  }, []);

  const loadDemand = useCallback(
    async (selectedDays: DaysFilter) => {
      if (!password) return;
      setDemandLoading(true);
      setDemandError('');
      const res = await fetchDemandStats(password, selectedDays);
      setDemandLoading(false);
      if (res.stats) setDemand(res.stats);
      else setDemandError(res.error ?? 'Error al consultar demanda.');
    },
    [password]
  );

  useEffect(() => {
    if (!password) return;
    postInventory({ action: 'login', password }).then((r) => {
      if (r.ok) {
        setAuthed(true);
        loadCurrent();
      } else {
        sessionStorage.removeItem('pcm-admin');
      }
    });
  }, [password, loadCurrent]);

  useEffect(() => {
    if (authed && activeTab === 'demanda') {
      loadDemand(days);
    }
  }, [authed, activeTab, days, loadDemand]);

  async function login(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setLoginError('');
    const r = await postInventory({ action: 'login', password: pwInput });
    setBusy(false);
    if (r.ok) {
      sessionStorage.setItem('pcm-admin', pwInput);
      setPassword(pwInput);
    } else setLoginError(r.error ?? 'No se pudo iniciar sesión.');
  }

  function logout() {
    sessionStorage.removeItem('pcm-admin');
    setPassword('');
    setAuthed(false);
    setPwInput('');
    setDemand(null);
  }

  async function onFile(file: File) {
    setMsg(null);
    setPending(null);
    setBusy(true);
    const baseName = file.name.replace(/\.[^.]+$/, '');
    try {
      let parsed: InventoryItem[] = [];
      const name =
        pendingName || `Contenedor ${new Date().toLocaleDateString('es-DO', { month: 'long', year: 'numeric' })}`;
      if (/\.pdf$/i.test(file.name)) {
        setProgress('Leyendo PDF…');
        const { extractProgipacTextFromPdf, parseProgipacText } = await import('@/lib/progipac');
        const buf = new Uint8Array(await file.arrayBuffer());
        const text = await extractProgipacTextFromPdf(buf, (d, t) =>
          setProgress(`Leyendo PDF… ${Math.round((d / Math.max(t, 1)) * 100)}%`)
        );
        const { records } = parseProgipacText(text);
        if (records.length === 0) {
          throw new Error(
            'No se detectó texto seleccionable de piezas en este PDF (puede ser una factura escaneada como imagen). Si tiene pocas piezas manuales, súbalas en un archivo CSV/Excel.'
          );
        }
        parsed = buildItems(records, name).items;
      } else if (/\.json$/i.test(file.name)) {
        const j = JSON.parse(await file.text()) as InventoryManifest;
        parsed = j.items ?? [];
      } else {
        parsed = itemsFromCsv(await file.text(), name);
      }
      if (parsed.length === 0) throw new Error('El archivo no contiene piezas reconocibles.');
      if (!pendingName) setPendingName(name);
      setPending(parsed);
      setMsg({
        type: 'ok',
        text: `Se detectaron ${parsed.length.toLocaleString('es-DO')} piezas en "${baseName}". Revise el resumen y publique.`,
      });
    } catch (err) {
      setMsg({ type: 'error', text: err instanceof Error ? err.message : 'No se pudo leer el archivo.' });
    } finally {
      setBusy(false);
      setProgress('');
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function applyPending() {
    if (!pending) return;
    const label = pendingName.trim() || 'Contenedor';
    const tagged = pending.map((i) => ({ ...i, contenedor: label }));
    if (mode === 'replace') {
      setItems(tagged);
      setContenedor(label);
    } else {
      const byId = new Map(items.map((i) => [i.id, i]));
      tagged.forEach((i) => byId.set(i.id, i));
      setItems([...byId.values()]);
      setContenedor((c) => (c && c !== label ? `${c} + ${label}` : label));
    }
    setPending(null);
    setDirty(true);
    setMsg({
      type: 'ok',
      text: 'Contenedor cargado en el panel. Pulse "Guardar y publicar" para que aparezca en la web.',
    });
  }

  async function publish() {
    setBusy(true);
    setMsg(null);
    const manifest: InventoryManifest = { version: 1, contenedor, updatedAt: new Date().toISOString(), items };
    const r = await postInventory({ action: 'publish', password, manifest });
    setBusy(false);
    if (r.ok) {
      setDirty(false);
      const syncSuffix = r.syncedToGitHub
        ? ' Guardado permanente en GitHub.'
        : r.syncNote
          ? ` (Aviso respaldo GitHub: ${r.syncNote})`
          : '';
      setMsg({
        type: 'ok',
        text: `Publicado: ${r.total?.toLocaleString('es-DO')} piezas ya están visibles en el catálogo.${syncSuffix}`,
      });
    } else setMsg({ type: 'error', text: r.error ?? 'No se pudo publicar.' });
  }

  function download() {
    const blob = new Blob([JSON.stringify({ version: 1, contenedor, updatedAt: new Date().toISOString(), items })], {
      type: 'application/json',
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'inventario.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportDemandCsv() {
    if (!demand) return;
    const lines: string[] = ['Seccion,Elemento,Detalle,Cantidad'];
    demand.zeroResultSearches.forEach((z) =>
      lines.push(['Busqueda sin resultados', z.label, categoryTitle(z.cat), z.count].map(csvCell).join(','))
    );
    demand.topSearches.forEach((s) =>
      lines.push(['Busqueda frecuente', s.label, `${s.lastResults} resultados`, s.count].map(csvCell).join(','))
    );
    demand.topWhatsapp.forEach((w) =>
      lines.push(['Clic WhatsApp en pieza', w.id, `${w.partType} (${categoryTitle(w.cat)})`, w.count].map(csvCell).join(','))
    );
    demand.topViews.forEach((v) =>
      lines.push(['Pieza vista', v.id, `${v.partType} (${categoryTitle(v.cat)})`, v.count].map(csvCell).join(','))
    );
    demand.formRequests.types.forEach((t) =>
      lines.push(['Formulario - Tipo de pieza', t.label, '', t.count].map(csvCell).join(','))
    );
    demand.formRequests.vehicles.forEach((v) =>
      lines.push(['Formulario - Marca y modelo', v.label, '', v.count].map(csvCell).join(','))
    );
    demand.formRequests.years.forEach((y) =>
      lines.push(['Formulario - Año', y.label, '', y.count].map(csvCell).join(','))
    );
    demand.categories.forEach((c) =>
      lines.push(
        [
          'Totales por categoria',
          categoryTitle(c.cat),
          `Busquedas: ${c.searches} | Vistas: ${c.views} | WhatsApp: ${c.whatsapp}`,
          c.total,
        ]
          .map(csvCell)
          .join(',')
      )
    );

    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `demanda-punta-canada-motors-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const toggle = (id: string) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, estado: i.estado === 'vendido' ? 'disponible' : 'vendido' } : i))
    );
    setDirty(true);
  };
  const remove = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    setDirty(true);
  };
  const removeSold = () => {
    setItems((prev) => prev.filter((i) => i.estado !== 'vendido'));
    setDirty(true);
  };

  const [manual, setManual] = useState({ nombre: '', marca: '', modelo: '', anio: '', detalles: '', cat: '' });
  function addManual(e: FormEvent) {
    e.preventDefault();
    const nombre = manual.nombre.trim();
    if (!nombre) return;
    const anio = parseInt(manual.anio, 10);
    const item: InventoryItem = {
      id: `MAN-${Date.now().toString(36).toUpperCase()}`,
      cat: (manual.cat as CategoryId) || guessCategory(nombre),
      tipo: nombre,
      nombre,
      marca: manual.marca.trim(),
      modelo: manual.modelo.trim(),
      anio: Number.isFinite(anio) ? anio : null,
      detalles: manual.detalles
        .split(/[;,]/)
        .map((s) => s.trim())
        .filter(Boolean),
      interchange: '',
      grado: '',
      estado: 'disponible',
      cantidad: 1,
      contenedor: contenedor || 'Manual',
    };
    setItems((p) => [item, ...p]);
    setManual({ nombre: '', marca: '', modelo: '', anio: '', detalles: '', cat: '' });
    setDirty(true);
  }

  const filtered = useMemo(() => {
    const terms = normalizeText(search).split(/\s+/).filter(Boolean);
    if (!terms.length) return items;
    return items.filter((i) => {
      const hay = normalizeText(
        `${i.id} ${i.nombre} ${i.marca} ${i.modelo} ${i.anio ?? ''} ${i.detalles.join(' ')} ${i.interchange}`
      );
      return terms.every((t) => hay.includes(t));
    });
  }, [items, search]);

  const summary = useMemo(() => {
    const src = pending ?? [];
    return CATEGORIES.map((c) => ({ ...c, n: src.filter((i) => i.cat === c.id).length })).filter((c) => c.n > 0);
  }, [pending]);

  const sold = items.filter((i) => i.estado === 'vendido').length;
  const itemById = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  return (
    <>
      <Helmet>
        <title>Administrador de inventario | Punta Canada Motors</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <main className="pt-[82px] sm:pt-[90px] lg:pt-[130px] bg-secondary min-h-screen">
        <section className="bg-petroleum bg-tech-grid text-white border-b border-white/10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2">Uso interno</p>
                <h1 className="font-heading text-3xl sm:text-4xl font-bold">Panel de Administración</h1>
                <p className="text-slate-300 text-sm mt-2 max-w-2xl">
                  Gestione los contenedores del catálogo y consulte qué piezas buscan sus clientes.
                </p>
              </div>
              {authed && (
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  <LogOut size={14} aria-hidden="true" /> Salir
                </button>
              )}
            </div>

            {authed && (
              <div role="tablist" aria-label="Secciones del panel" className="mt-7 pt-5 border-t border-white/10 flex gap-2">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'inventario'}
                  onClick={() => setActiveTab('inventario')}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                    activeTab === 'inventario'
                      ? 'bg-accent text-white'
                      : 'bg-white/[0.06] text-slate-300 hover:text-white border border-white/10'
                  }`}
                >
                  <Package size={15} aria-hidden="true" />
                  <span>Inventario</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'demanda'}
                  onClick={() => setActiveTab('demanda')}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                    activeTab === 'demanda'
                      ? 'bg-accent text-white'
                      : 'bg-white/[0.06] text-slate-300 hover:text-white border border-white/10'
                  }`}
                >
                  <BarChart3 size={15} aria-hidden="true" />
                  <span>Demanda</span>
                </button>
              </div>
            )}
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
          {!authed ? (
            <form onSubmit={login} className="max-w-md mx-auto bg-white border border-border rounded-md p-8 space-y-5">
              <div className="flex items-center gap-2 font-heading text-xl font-bold text-foreground">
                <Lock size={18} className="text-accent" aria-hidden="true" /> Acceso protegido
              </div>
              <div>
                <label htmlFor="pw" className={lbl}>
                  Contraseña
                </label>
                <input
                  id="pw"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={pwInput}
                  onChange={(e) => setPwInput(e.target.value)}
                  className={input}
                />
              </div>
              {loginError && (
                <p role="alert" className="text-sm text-accent flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" /> <span>{loginError}</span>
                </p>
              )}
              <button type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
                {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Lock size={15} aria-hidden="true" />}{' '}
                Entrar
              </button>
            </form>
          ) : activeTab === 'inventario' ? (
            <>
              {msg && (
                <div
                  role={msg.type === 'error' ? 'alert' : 'status'}
                  className={`rounded p-4 flex items-start gap-3 text-sm border ${
                    msg.type === 'ok'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-950'
                  }`}
                >
                  {msg.type === 'ok' ? (
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{msg.text}</span>
                </div>
              )}

              {/* 1. Subir contenedor */}
              <section className="bg-white border border-border rounded-md p-6 sm:p-8 space-y-5">
                <h2 className="font-heading text-xl font-bold text-foreground">1. Subir nuevo contenedor</h2>
                <p className="text-sm text-muted-foreground">
                  Factura Progipac en <strong>PDF</strong>, o una lista en <strong>CSV/Excel</strong> (columnas: Pieza, Marca,
                  Modelo, Año, Detalles, Referencia, Cantidad, Grado). Los precios y datos del proveedor nunca se guardan.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cname" className={lbl}>
                      Nombre del contenedor
                    </label>
                    <input
                      id="cname"
                      className={input}
                      placeholder="Ej. Contenedor #2 — Enero 2027"
                      value={pendingName}
                      onChange={(e) => setPendingName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="file" className={lbl}>
                      Archivo
                    </label>
                    <input
                      id="file"
                      ref={fileRef}
                      type="file"
                      accept=".pdf,.csv,.tsv,.txt,.json"
                      disabled={busy}
                      onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])}
                      className={`${input} file:mr-3 file:border-0 file:bg-primary file:text-white file:px-3 file:py-1.5 file:rounded file:text-xs`}
                    />
                  </div>
                </div>
                {busy && progress && (
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" /> {progress}
                  </p>
                )}

                {pending && (
                  <div className="border border-border rounded-md p-5 bg-secondary/50 space-y-4">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <FileText size={16} aria-hidden="true" /> {pending.length.toLocaleString('es-DO')} piezas detectadas
                    </div>
                    <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 text-sm">
                      {summary.map((c) => (
                        <li key={c.id} className="flex justify-between border-b border-border/60 py-1">
                          <span>{c.titulo}</span>
                          <span className="font-mono font-semibold">{c.n}</span>
                        </li>
                      ))}
                    </ul>
                    <fieldset className="space-y-2">
                      <legend className={lbl}>¿Qué hacer con el inventario actual?</legend>
                      <label className="flex items-start gap-2 text-sm cursor-pointer">
                        <input
                          type="radio"
                          name="mode"
                          checked={mode === 'replace'}
                          onChange={() => setMode('replace')}
                          className="mt-1 accent-[hsl(var(--accent))]"
                        />
                        <span>
                          <strong>Reemplazar</strong> por este contenedor (el anterior se guarda en respaldo automático).
                        </span>
                      </label>
                      <label className="flex items-start gap-2 text-sm cursor-pointer">
                        <input
                          type="radio"
                          name="mode"
                          checked={mode === 'add'}
                          onChange={() => setMode('add')}
                          className="mt-1 accent-[hsl(var(--accent))]"
                        />
                        <span>
                          <strong>Sumar</strong> al inventario actual.
                        </span>
                      </label>
                    </fieldset>
                    <div className="flex gap-3">
                      <button type="button" onClick={applyPending} className={btnPrimary}>
                        <Upload size={15} aria-hidden="true" /> Cargar en el panel
                      </button>
                      <button type="button" onClick={() => setPending(null)} className={btnGhost}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </section>

              {/* 2. Inventario actual */}
              <section className="bg-white border border-border rounded-md p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-foreground">2. Inventario actual</h2>
                    <p className="text-sm text-muted-foreground">
                      {loaded
                        ? `${items.length.toLocaleString('es-DO')} piezas · ${sold} vendidas${contenedor ? ` · ${contenedor}` : ''}`
                        : 'Cargando…'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={removeSold} disabled={!sold} className={btnGhost}>
                      <Trash2 size={14} aria-hidden="true" /> Quitar vendidas
                    </button>
                    <button type="button" onClick={download} className={btnGhost}>
                      <Download size={14} aria-hidden="true" /> Descargar respaldo
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <input
                    aria-label="Buscar en el inventario"
                    className={`${input} pl-10`}
                    placeholder="Buscar por PRG, marca, modelo, pieza…"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setLimit(30);
                    }}
                  />
                </div>

                <div className="overflow-x-auto border border-border rounded">
                  <table className="w-full text-sm">
                    <thead className="bg-secondary text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="p-3">Ref.</th>
                        <th className="p-3">Pieza</th>
                        <th className="p-3">Vehículo</th>
                        <th className="p-3">Estado</th>
                        <th className="p-3">
                          <span className="sr-only">Acciones</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.slice(0, limit).map((i) => (
                        <tr key={i.id} className="border-t border-border">
                          <td className="p-3 font-mono text-xs whitespace-nowrap">{i.id}</td>
                          <td className="p-3">{i.nombre}</td>
                          <td className="p-3 text-muted-foreground">
                            {[i.marca, i.modelo, i.anio].filter(Boolean).join(' ') || '—'}
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => toggle(i.id)}
                              className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded cursor-pointer ${
                                i.estado === 'vendido'
                                  ? 'bg-red-50 text-red-900 border border-red-200'
                                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              }`}
                            >
                              {i.estado === 'vendido' ? 'Vendido' : 'Disponible'}
                            </button>
                          </td>
                          <td className="p-3 text-right">
                            <button
                              type="button"
                              onClick={() => remove(i.id)}
                              aria-label={`Eliminar ${i.id}`}
                              className="text-muted-foreground hover:text-accent cursor-pointer"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-muted-foreground">
                            Sin resultados.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
                {limit < filtered.length && (
                  <button type="button" onClick={() => setLimit((l) => l + 50)} className={btnGhost}>
                    Ver más ({filtered.length - limit} restantes)
                  </button>
                )}

                <details className="border border-border rounded p-4">
                  <summary className="cursor-pointer text-sm font-semibold text-foreground flex items-center gap-2">
                    <Plus size={14} aria-hidden="true" /> Agregar una pieza manualmente
                  </summary>
                  <form onSubmit={addManual} className="grid sm:grid-cols-3 gap-3 mt-4">
                    <div className="sm:col-span-2">
                      <label className={lbl} htmlFor="m-n">
                        Pieza *
                      </label>
                      <input
                        id="m-n"
                        required
                        className={input}
                        value={manual.nombre}
                        onChange={(e) => setManual({ ...manual, nombre: e.target.value })}
                        placeholder="Ej. Motor completo 2.0L"
                      />
                    </div>
                    <div>
                      <label className={lbl} htmlFor="m-c">
                        Categoría
                      </label>
                      <select
                        id="m-c"
                        className={input}
                        value={manual.cat}
                        onChange={(e) => setManual({ ...manual, cat: e.target.value })}
                      >
                        <option value="">Automática</option>
                        {CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.titulo}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={lbl} htmlFor="m-ma">
                        Marca
                      </label>
                      <input
                        id="m-ma"
                        className={input}
                        value={manual.marca}
                        onChange={(e) => setManual({ ...manual, marca: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className={lbl} htmlFor="m-mo">
                        Modelo
                      </label>
                      <input
                        id="m-mo"
                        className={input}
                        value={manual.modelo}
                        onChange={(e) => setManual({ ...manual, modelo: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className={lbl} htmlFor="m-a">
                        Año
                      </label>
                      <input
                        id="m-a"
                        inputMode="numeric"
                        className={input}
                        value={manual.anio}
                        onChange={(e) => setManual({ ...manual, anio: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className={lbl} htmlFor="m-d">
                        Detalles (separados por coma)
                      </label>
                      <input
                        id="m-d"
                        className={input}
                        value={manual.detalles}
                        onChange={(e) => setManual({ ...manual, detalles: e.target.value })}
                        placeholder="2.0L, Automática, 4x4"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button type="submit" className={btnGhost}>
                        <Plus size={14} aria-hidden="true" /> Agregar
                      </button>
                    </div>
                  </form>
                </details>
              </section>

              {/* 3. Publicar */}
              <section className="bg-petroleum text-white rounded-md p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 sticky bottom-4 border border-white/15">
                <div>
                  <h2 className="font-heading text-lg font-bold">3. Guardar y publicar</h2>
                  <p className="text-sm text-slate-300">{dirty ? 'Hay cambios sin publicar.' : 'Todo está publicado.'}</p>
                </div>
                <button type="button" onClick={publish} disabled={busy || !dirty} className={btnPrimary}>
                  {busy ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Rocket size={15} aria-hidden="true" />}{' '}
                  Guardar y publicar
                </button>
              </section>
            </>
          ) : (
            /* Pestaña Demanda */
            <div className="space-y-6">
              <div className="bg-white border border-border rounded-md p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground mr-2">Periodo:</span>
                  {(
                    [
                      [7, 'Últimos 7 días'],
                      [30, 'Últimos 30 días'],
                      [0, 'Todo'],
                    ] as Array<[DaysFilter, string]>
                  ).map(([val, text]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDays(val)}
                      className={`px-3.5 py-2 rounded text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                        days === val
                          ? 'bg-primary text-white'
                          : 'bg-secondary text-foreground border border-border hover:border-primary'
                      }`}
                    >
                      {text}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" onClick={() => loadDemand(days)} disabled={demandLoading} className={btnGhost}>
                    <RefreshCw size={14} className={demandLoading ? 'animate-spin' : ''} aria-hidden="true" />
                    <span>Actualizar</span>
                  </button>
                  <button
                    type="button"
                    onClick={exportDemandCsv}
                    disabled={!demand || demand.totals.events === 0}
                    className={btnPrimary}
                  >
                    <Download size={14} aria-hidden="true" />
                    <span>Exportar a CSV</span>
                  </button>
                </div>
              </div>

              {demandError && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-950 rounded p-4 text-sm flex items-center gap-2">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{demandError}</span>
                </div>
              )}

              {demandLoading && !demand && (
                <div className="bg-white border border-border rounded-md p-12 text-center text-muted-foreground flex flex-col items-center gap-3">
                  <Loader2 size={24} className="animate-spin" aria-hidden="true" />
                  <span className="text-sm">Cargando métricas de demanda…</span>
                </div>
              )}

              {demand && (
                <>
                  {/* Tarjetas resumen */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      { label: 'Búsquedas', val: demand.totals.searches },
                      { label: 'Sin resultados', val: demand.totals.zeroSearches, highlight: true },
                      { label: 'Piezas vistas', val: demand.totals.views },
                      { label: 'Clics WhatsApp', val: demand.totals.whatsapp },
                      { label: 'Formularios', val: demand.totals.forms },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className={`bg-white rounded-md border p-4 ${
                          kpi.highlight ? 'border-accent/50' : 'border-border'
                        }`}
                      >
                        <span className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          {kpi.label}
                        </span>
                        <span
                          className={`block font-heading text-2xl font-bold mt-1 ${
                            kpi.highlight ? 'text-accent' : 'text-foreground'
                          }`}
                        >
                          {kpi.val.toLocaleString('es-DO')}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 1. Búsquedas SIN resultados */}
                  <section className="bg-white border border-border rounded-md p-6 space-y-4">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-widest text-accent block">
                        Oportunidad de compra para próximos contenedores
                      </span>
                      <h2 className="font-heading text-xl font-bold text-foreground">
                        Búsquedas sin resultados (lo que piden y no tenemos)
                      </h2>
                    </div>

                    {demand.zeroResultSearches.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-3">
                        Aún no se registran búsquedas sin resultados en este periodo.
                      </p>
                    ) : (
                      <div className="overflow-x-auto border border-border rounded">
                        <table className="w-full text-sm">
                          <thead className="bg-secondary text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                            <tr>
                              <th className="p-3">Búsqueda / Filtro</th>
                              <th className="p-3">Categoría</th>
                              <th className="p-3 text-right">Veces buscado</th>
                            </tr>
                          </thead>
                          <tbody>
                            {demand.zeroResultSearches.map((z) => (
                              <tr key={z.label} className="border-t border-border">
                                <td className="p-3 font-medium text-foreground">{z.label}</td>
                                <td className="p-3 text-muted-foreground">{z.cat ? categoryTitle(z.cat) : 'Todas'}</td>
                                <td className="p-3 text-right font-mono font-semibold text-accent">{z.count}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  {/* 2. Búsquedas más frecuentes + Consultas por WhatsApp */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="bg-white border border-border rounded-md p-6 space-y-4">
                      <h2 className="font-heading text-lg font-bold text-foreground">Búsquedas más frecuentes</h2>
                      <SimpleBarList
                        rows={demand.topSearches.map((s) => ({
                          key: s.label,
                          label: s.label,
                          sub: `${s.lastResults} res.`,
                          count: s.count,
                        }))}
                        emptyText="Sin búsquedas registradas todavía."
                      />
                    </section>

                    <section className="bg-white border border-border rounded-md p-6 space-y-4">
                      <h2 className="font-heading text-lg font-bold text-foreground">
                        Piezas con más consultas por WhatsApp
                      </h2>
                      <SimpleBarList
                        accent
                        rows={demand.topWhatsapp.map((w) => {
                          const found = itemById.get(w.id);
                          const veh = found ? [found.marca, found.modelo, found.anio].filter(Boolean).join(' ') : '';
                          return {
                            key: w.id,
                            label: `${w.id} · ${w.partType || found?.nombre || 'Pieza'}`,
                            sub: veh || categoryTitle(w.cat),
                            count: w.count,
                          };
                        })}
                        emptyText="Sin clics en WhatsApp registrados todavía."
                      />
                    </section>
                  </div>

                  {/* 3. Piezas más vistas + Totales por categoría */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <section className="bg-white border border-border rounded-md p-6 space-y-4">
                      <h2 className="font-heading text-lg font-bold text-foreground">Piezas más vistas en el catálogo</h2>
                      <SimpleBarList
                        rows={demand.topViews.map((v) => {
                          const found = itemById.get(v.id);
                          const veh = found ? [found.marca, found.modelo, found.anio].filter(Boolean).join(' ') : '';
                          return {
                            key: v.id,
                            label: `${v.id} · ${v.partType || found?.nombre || 'Pieza'}`,
                            sub: veh || categoryTitle(v.cat),
                            count: v.count,
                          };
                        })}
                        emptyText="Sin vistas individuales registradas todavía."
                      />
                    </section>

                    <section className="bg-white border border-border rounded-md p-6 space-y-4">
                      <h2 className="font-heading text-lg font-bold text-foreground">Totales por categoría</h2>
                      <SimpleBarList
                        rows={demand.categories.map((c) => ({
                          key: c.cat,
                          label: categoryTitle(c.cat),
                          sub: `${c.searches} búsq. · ${c.views} vistas · ${c.whatsapp} WA`,
                          count: c.total,
                        }))}
                        emptyText="Sin actividad por categoría en este periodo."
                      />
                    </section>
                  </div>

                  {/* 4. Formulario técnico: marcas, modelos y años más pedidos */}
                  <section className="bg-white border border-border rounded-md p-6 space-y-5">
                    <h2 className="font-heading text-lg font-bold text-foreground">
                      Solicitudes del formulario técnico (marcas, modelos, años y piezas)
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div>
                        <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-3">
                          Tipos de pieza más pedidos
                        </h3>
                        <SimpleBarList
                          accent
                          rows={demand.formRequests.types.map((x) => ({
                            key: x.label,
                            label: x.label,
                            count: x.count,
                          }))}
                          emptyText="Sin envíos aún."
                        />
                      </div>
                      <div>
                        <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-3">
                          Marcas y modelos más pedidos
                        </h3>
                        <SimpleBarList
                          rows={demand.formRequests.vehicles.map((x) => ({
                            key: x.label,
                            label: x.label,
                            count: x.count,
                          }))}
                          emptyText="Sin envíos aún."
                        />
                      </div>
                      <div>
                        <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-3">
                          Años más solicitados
                        </h3>
                        <SimpleBarList
                          rows={demand.formRequests.years.map((x) => ({
                            key: x.label,
                            label: x.label,
                            count: x.count,
                          }))}
                          emptyText="Sin envíos aún."
                        />
                      </div>
                    </div>
                  </section>
                </>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
