import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useSearchParams } from 'react-router';
import {
  Search,
  MessageCircle,
  ArrowUpRight,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  Layers,
  Cog,
  Cpu,
  Lightbulb,
  Wrench,
  Loader2,
  X,
  ArrowUpDown,
} from 'lucide-react';
import { CATEGORIES, type CategoryId, type InventoryItem } from '@/lib/inventory';
import { SITE_URL, buildWhatsAppUrl } from '@/lib/site-config';
import { trackDemand } from '@/lib/track';
import { normalizeText, useInventory, whatsappLinkForItem } from '@/lib/use-inventory';

const siteUrl = SITE_URL;
const PAGE_SIZE = 24;
const DEFAULT_PART_IMAGE = '/images/pieza-default.jpg';

const CATEGORY_IMAGE: Partial<Record<CategoryId, string>> = {
  motores: '/images/cat-motores-americanos.jpg',
  transmisiones: '/images/cat-transmisiones.jpg',
  'tren-motriz': '/images/cat-otras-piezas.jpg',
};

const CATEGORY_ICON: Record<CategoryId, typeof Cog> = {
  motores: Cog,
  transmisiones: Cog,
  'tren-motriz': Wrench,
  'electronica-arranque': Cpu,
  'carroceria-iluminacion': Lightbulb,
  'componentes-motor': Wrench,
};

const selectCls =
  'w-full px-2.5 py-2 text-xs sm:text-sm bg-secondary border border-border rounded text-foreground focus:outline-none focus:border-primary';
const labelCls =
  'block font-mono text-[10px] uppercase tracking-wider text-muted-foreground mb-1';

const SIDE_OPTIONS = [
  { id: 'derecho', label: 'Derecho (Pasajero)' },
  { id: 'izquierdo', label: 'Izquierdo (Conductor)' },
  { id: 'delantero', label: 'Delantero' },
  { id: 'trasero', label: 'Trasero' },
] as const;

type SideFilter = (typeof SIDE_OPTIONS)[number]['id'] | 'all';
type SortMode = 'marca' | 'anio-desc' | 'anio-asc' | 'tipo';

const DRIVETRAIN_TAGS = new Set([
  'Automática',
  'CVT',
  'Mecánica',
  'Tracción 4x4 / AWD',
  'Tracción delantera',
  'Tracción trasera',
]);

interface Indexed {
  item: InventoryItem;
  hay: string;
  completeVehicle: boolean;
  sides: Set<string>;
  displacement: string;
  drivetrains: string[];
}

function PartCard({ item }: { item: InventoryItem }) {
  const cardRef = useRef<HTMLElement>(null);
  const vehicle = [item.marca, item.modelo, item.anio ?? ''].filter(Boolean).join(' ');
  const sold = item.estado === 'vendido';
  const partImgSrc = `/images/piezas/${encodeURIComponent(item.id)}.jpg`;

  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting && entry.intersectionRatio >= 0.65) {
          timer = setTimeout(() => {
            trackDemand({ type: 'view', id: item.id, partType: item.tipo, cat: item.cat });
          }, 1800);
        } else if (timer) {
          clearTimeout(timer);
          timer = null;
        }
      },
      { threshold: [0.65] }
    );
    io.observe(el);
    return () => {
      if (timer) clearTimeout(timer);
      io.disconnect();
    };
  }, [item.id, item.tipo, item.cat]);

  return (
    <article
      ref={cardRef}
      onClick={() => trackDemand({ type: 'view', id: item.id, partType: item.tipo, cat: item.cat })}
      className={`h-full bg-white rounded-md border transition-colors overflow-hidden flex flex-col justify-between group ${
        sold ? 'border-slate-300 bg-slate-50/70' : 'border-border hover:border-primary/40'
      }`}
    >
      <div>
        {/* Fotografía de la pieza (/images/piezas/[ID].jpg con respaldo discreto automático) */}
        <div className="relative aspect-[16/9] bg-[#081122] overflow-hidden border-b border-border">
          <img
            src={partImgSrc}
            alt={`${item.nombre}${vehicle ? ` — ${vehicle}` : ''}`}
            loading="lazy"
            width={640}
            height={360}
            onError={(e) => {
              if (!e.currentTarget.src.endsWith(DEFAULT_PART_IMAGE)) {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_PART_IMAGE;
              }
            }}
            className={`w-full h-full object-cover transition-transform duration-300 ${
              sold ? 'grayscale opacity-65' : 'group-hover:scale-[1.02]'
            }`}
          />
          <span className="absolute top-2.5 left-2.5 font-mono text-[10px] uppercase tracking-wider bg-[#070F1E]/85 text-slate-200 border border-white/15 px-2 py-0.5 rounded">
            {item.id}
          </span>
          {sold && (
            <span className="absolute top-2.5 right-2.5 font-mono text-[10px] font-bold uppercase tracking-widest bg-red-900/95 text-white px-2.5 py-1 rounded shadow-sm">
              Vendido
            </span>
          )}
        </div>

        <div className="p-5 pb-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground bg-secondary px-2.5 py-1 rounded border border-border">
              {item.tipo}
            </span>
            <span
              className={`font-mono text-[10px] uppercase tracking-wider font-semibold px-2 py-1 rounded ${
                sold
                  ? 'bg-red-50 text-red-900 border border-red-200'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              }`}
            >
              {sold ? 'Vendido' : 'Disponible'}
            </span>
          </div>

          <h3 className={`font-heading text-lg font-bold leading-snug ${sold ? 'text-muted-foreground' : 'text-foreground'}`}>
            {item.nombre}
          </h3>
          <p className="text-sm font-semibold text-primary mt-0.5">
            {vehicle || (item.interchange ? `Código intercambio: ${item.interchange}` : 'Referencia técnica directa')}
          </p>

          {item.detalles.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 mt-3">
              {item.detalles.map((d) => (
                <li key={d} className="text-[11px] text-foreground/80 bg-secondary border border-border rounded px-2 py-0.5">
                  {d}
                </li>
              ))}
            </ul>
          )}

          <dl className="grid grid-cols-3 gap-2 py-3 mt-4 border-y border-border text-xs mb-5">
            <div>
              <dt className="font-mono text-[10px] uppercase text-muted-foreground">Referencia</dt>
              <dd className="font-mono font-semibold text-foreground mt-0.5 break-all">{item.id}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-muted-foreground">Condición</dt>
              <dd className="font-semibold text-foreground mt-0.5">
                Usado{item.grado ? ` · Grado ${item.grado}` : ''}
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase text-muted-foreground">Origen</dt>
              <dd className="font-semibold text-foreground mt-0.5">Canadá</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="px-5 pb-5 flex items-center gap-2.5">
        <a
          href={whatsappLinkForItem(item)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackDemand({ type: 'whatsapp', id: item.id, partType: item.tipo, cat: item.cat })}
          className={`flex-1 inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider py-2.5 px-3.5 rounded transition-colors ${
            sold
              ? 'bg-slate-700 hover:bg-slate-800 text-white'
              : 'bg-accent hover:bg-accent/90 text-white'
          }`}
        >
          <MessageCircle size={14} aria-hidden="true" />
          <span>{sold ? 'Vendido · Consultar similar' : 'Consultar WhatsApp'}</span>
        </a>
        <Link
          to={`/contacto?pieza=${encodeURIComponent(`${item.nombre} ${vehicle} (REF ${item.id})`.replace(/\s+/g, ' '))}`}
          className="inline-flex items-center justify-center gap-1 border border-border hover:border-primary text-foreground hover:text-primary text-xs font-semibold uppercase tracking-wider py-2.5 px-3.5 rounded transition-colors"
        >
          <span>Cotizar</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default function CatalogoPage() {
  const [params, setParams] = useSearchParams();
  const { status, manifest } = useInventory();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE_SIZE);

  const q = params.get('q') ?? '';
  const catParam = params.get('categoria') ?? 'all';
  const marcaParam = params.get('marca') ?? 'all';
  const modeloParam = params.get('modelo') ?? 'all';
  const anioParam = params.get('anio') ?? 'all';
  const tipoParam = params.get('tipo') ?? 'all';
  const ladoParam = params.get('lado') ?? 'all';
  const motorParam = params.get('motor') ?? 'all';
  const transmisionParam = params.get('transmision') ?? 'all';
  const gradoParam = params.get('grado') ?? 'all';
  const ordenParam = params.get('orden') ?? 'marca';
  const soloDisp = params.get('todas') !== '1';

  const [searchInput, setSearchInput] = useState(q);
  const deferredQ = useDeferredValue(searchInput);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === 'all') next.delete(k);
      else next.set(k, v);
    }
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const items = manifest?.items ?? [];

  const indexed: Indexed[] = useMemo(
    () =>
      items.map((item) => {
        const sides = new Set<string>();
        const nombreNorm = normalizeText(item.nombre);
        if (/\bderech[oa]\b/.test(nombreNorm)) sides.add('derecho');
        if (/\bizquierd[oa]\b/.test(nombreNorm)) sides.add('izquierdo');
        if (/\bdelanter[oa]\b/.test(nombreNorm) || item.detalles.includes('Delantera')) sides.add('delantero');
        if (/\btraser[oa]\b/.test(nombreNorm) || item.detalles.includes('Trasera')) sides.add('trasero');

        const displacement = item.detalles.find((d) => /^\d\.\dL$/.test(d)) ?? '';
        const drivetrains = item.detalles.filter((d) => DRIVETRAIN_TAGS.has(d));

        return {
          item,
          completeVehicle: Boolean(item.marca && item.modelo && item.anio),
          sides,
          displacement,
          drivetrains,
          hay: normalizeText(
            [item.id, item.nombre, item.tipo, item.marca, item.modelo, item.anio ?? '', item.detalles.join(' '), item.interchange]
              .join(' ')
              .replace(/-/g, ' ') +
              ' ' +
              item.id +
              ' ' +
              item.interchange
          ),
        };
      }),
    [items]
  );

  const brands = useMemo(() => {
    const m = new Map<string, number>();
    indexed.forEach(({ item, completeVehicle }) => {
      if (completeVehicle && item.marca) m.set(item.marca, (m.get(item.marca) ?? 0) + 1);
    });
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [indexed]);

  const marca = useMemo(() => {
    if (marcaParam === 'all') return 'all';
    const hit = brands.find(
      ([b]) => normalizeText(b) === normalizeText(marcaParam) || normalizeText(b).startsWith(normalizeText(marcaParam))
    );
    return hit ? hit[0] : 'all';
  }, [marcaParam, brands]);

  const modelos = useMemo(() => {
    const set = new Set<string>();
    indexed.forEach(({ item, completeVehicle }) => {
      if (completeVehicle && item.modelo && (marca === 'all' || item.marca === marca)) set.add(item.modelo);
    });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [indexed, marca]);
  const modelo = modeloParam !== 'all' && modelos.includes(modeloParam) ? modeloParam : 'all';

  const anios = useMemo(() => {
    const set = new Set<number>();
    indexed.forEach(({ item, completeVehicle }) => {
      if (completeVehicle && item.anio && (marca === 'all' || item.marca === marca) && (modelo === 'all' || item.modelo === modelo)) {
        set.add(item.anio);
      }
    });
    return [...set].sort((a, b) => b - a);
  }, [indexed, marca, modelo]);
  const anio = anioParam !== 'all' && anios.includes(Number(anioParam)) ? anioParam : 'all';

  const cat: CategoryId | 'all' = CATEGORIES.some((c) => c.id === catParam) ? (catParam as CategoryId) : 'all';
  const lado: SideFilter = SIDE_OPTIONS.some((s) => s.id === ladoParam) ? (ladoParam as SideFilter) : 'all';
  const grado = gradoParam === 'A' || gradoParam === 'B' || gradoParam === 'C' ? gradoParam : 'all';
  const orden: SortMode =
    ordenParam === 'anio-desc' || ordenParam === 'anio-asc' || ordenParam === 'tipo' ? ordenParam : 'marca';

  const terms = useMemo(() => normalizeText(deferredQ).split(/\s+/).filter(Boolean), [deferredQ]);
  const isCodeLookup = useMemo(() => /^(?:prg[\s-]?\d+|\d{3,4}-(?:\d{2,6}|spec))/i.test(deferredQ.trim()), [deferredQ]);

  const matchesVehicleAndQuery = (x: Indexed) => {
    const it = x.item;
    if (soloDisp && it.estado === 'vendido') return false;
    if (marca !== 'all' && it.marca !== marca) return false;
    if (modelo !== 'all' && it.modelo !== modelo) return false;
    if (anio !== 'all' && String(it.anio) !== anio) return false;
    for (const t of terms) if (!x.hay.includes(t)) return false;
    return true;
  };

  // Opciones dinámicas de filtros específicos de pieza según vehículo y categoría seleccionados
  const tipoOptions = useMemo(() => {
    const m = new Map<string, number>();
    indexed.forEach((x) => {
      if ((x.completeVehicle || isCodeLookup) && matchesVehicleAndQuery(x) && (cat === 'all' || x.item.cat === cat)) {
        m.set(x.item.tipo, (m.get(x.item.tipo) ?? 0) + 1);
      }
    });
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indexed, soloDisp, marca, modelo, anio, terms, cat, isCodeLookup]);
  const tipo = tipoParam !== 'all' && tipoOptions.some(([t]) => t === tipoParam) ? tipoParam : 'all';

  const motorOptions = useMemo(() => {
    const m = new Map<string, number>();
    indexed.forEach((x) => {
      if (
        (x.completeVehicle || isCodeLookup) &&
        matchesVehicleAndQuery(x) &&
        (cat === 'all' || x.item.cat === cat) &&
        (tipo === 'all' || x.item.tipo === tipo) &&
        x.displacement
      ) {
        m.set(x.displacement, (m.get(x.displacement) ?? 0) + 1);
      }
    });
    return [...m.entries()].sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indexed, soloDisp, marca, modelo, anio, terms, cat, tipo, isCodeLookup]);
  const motor = motorParam !== 'all' && motorOptions.some(([d]) => d === motorParam) ? motorParam : 'all';

  const transmisionOptions = useMemo(() => {
    const m = new Map<string, number>();
    indexed.forEach((x) => {
      if (
        (x.completeVehicle || isCodeLookup) &&
        matchesVehicleAndQuery(x) &&
        (cat === 'all' || x.item.cat === cat) &&
        (tipo === 'all' || x.item.tipo === tipo)
      ) {
        x.drivetrains.forEach((dt) => m.set(dt, (m.get(dt) ?? 0) + 1));
      }
    });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indexed, soloDisp, marca, modelo, anio, terms, cat, tipo, isCodeLookup]);
  const transmision =
    transmisionParam !== 'all' && transmisionOptions.some(([d]) => d === transmisionParam) ? transmisionParam : 'all';

  const sideCounts = useMemo(() => {
    const m = new Map<string, number>();
    indexed.forEach((x) => {
      if (
        (x.completeVehicle || isCodeLookup) &&
        matchesVehicleAndQuery(x) &&
        (cat === 'all' || x.item.cat === cat) &&
        (tipo === 'all' || x.item.tipo === tipo)
      ) {
        x.sides.forEach((s) => m.set(s, (m.get(s) ?? 0) + 1));
      }
    });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indexed, soloDisp, marca, modelo, anio, terms, cat, tipo, isCodeLookup]);

  const matchesBase = (x: Indexed) => {
    if (!matchesVehicleAndQuery(x)) return false;
    if (tipo !== 'all' && x.item.tipo !== tipo) return false;
    if (lado !== 'all' && !x.sides.has(lado)) return false;
    if (motor !== 'all' && x.displacement !== motor) return false;
    if (transmision !== 'all' && !x.drivetrains.includes(transmision)) return false;
    if (grado !== 'all' && x.item.grado !== grado) return false;
    return true;
  };

  // Las tarjetas principales solo muestran piezas con marca, modelo y año completos (salvo búsqueda exacta por código PRG/Hollander)
  const catCounts = useMemo(() => {
    const m = new Map<string, number>();
    indexed.forEach((x) => {
      if ((x.completeVehicle || isCodeLookup) && matchesBase(x)) {
        m.set(x.item.cat, (m.get(x.item.cat) ?? 0) + 1);
      }
    });
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indexed, soloDisp, marca, modelo, anio, tipo, lado, motor, transmision, grado, terms, isCodeLookup]);

  const results = useMemo(() => {
    const list = indexed
      .filter((x) => (x.completeVehicle || isCodeLookup) && matchesBase(x) && (cat === 'all' || x.item.cat === cat))
      .map((x) => x.item);

    if (orden === 'anio-desc') {
      return [...list].sort((a, b) => (b.anio ?? 0) - (a.anio ?? 0) || a.marca.localeCompare(b.marca));
    }
    if (orden === 'anio-asc') {
      return [...list].sort((a, b) => (a.anio ?? 9999) - (b.anio ?? 9999) || a.marca.localeCompare(b.marca));
    }
    if (orden === 'tipo') {
      return [...list].sort((a, b) => a.tipo.localeCompare(b.tipo) || a.marca.localeCompare(b.marca));
    }
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indexed, soloDisp, marca, modelo, anio, tipo, lado, motor, transmision, grado, orden, terms, cat, isCodeLookup]);

  // Piezas sin marca, modelo o año completo: se agrupan aparte al final para no mostrar tarjetas vacías
  const groupedUnlisted = useMemo(() => {
    if (isCodeLookup || marca !== 'all' || modelo !== 'all' || anio !== 'all') return [];
    const raw = indexed
      .filter((x) => !x.completeVehicle && matchesBase(x) && (cat === 'all' || x.item.cat === cat))
      .map((x) => x.item);
    const map = new Map<string, InventoryItem[]>();
    for (const it of raw) {
      const list = map.get(it.tipo) ?? [];
      list.push(it);
      map.set(it.tipo, list);
    }
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [indexed, soloDisp, marca, modelo, anio, tipo, lado, motor, transmision, grado, terms, cat, isCodeLookup]);

  const unlistedTotal = useMemo(() => groupedUnlisted.reduce((acc, [, arr]) => acc + arr.length, 0), [groupedUnlisted]);

  useEffect(() => {
    setVisible(PAGE_SIZE);
  }, [soloDisp, marca, modelo, anio, tipo, lado, motor, transmision, grado, orden, terms, cat]);

  // Registro anónimo de búsquedas en /api/track (con retardo para no registrar cada tecla)
  useEffect(() => {
    if (status !== 'ready') return;
    const cleanQ = deferredQ.trim();
    if (!cleanQ && cat === 'all' && marca === 'all' && modelo === 'all' && anio === 'all') return;

    const t = setTimeout(() => {
      trackDemand({
        type: 'search',
        q: cleanQ,
        cat: cat === 'all' ? '' : cat,
        marca: marca === 'all' ? '' : marca,
        modelo: modelo === 'all' ? '' : modelo,
        anio: anio === 'all' ? '' : anio,
        resultsCount: results.length,
      });
    }, 950);
    return () => clearTimeout(t);
  }, [status, deferredQ, cat, marca, modelo, anio, results.length]);

  const totalMatching = [...catCounts.values()].reduce((a, b) => a + b, 0);
  const activeFilterChips = useMemo(() => {
    const chips: Array<{ key: string; label: string; clear: () => void }> = [];
    if (cat !== 'all') {
      chips.push({
        key: 'cat',
        label: CATEGORIES.find((c) => c.id === cat)?.titulo ?? cat,
        clear: () => update({ categoria: null, tipo: null }),
      });
    }
    if (marca !== 'all') chips.push({ key: 'marca', label: `Marca: ${marca}`, clear: () => update({ marca: null, modelo: null, anio: null }) });
    if (modelo !== 'all') chips.push({ key: 'modelo', label: `Modelo: ${modelo}`, clear: () => update({ modelo: null, anio: null }) });
    if (anio !== 'all') chips.push({ key: 'anio', label: `Año: ${anio}`, clear: () => update({ anio: null }) });
    if (tipo !== 'all') chips.push({ key: 'tipo', label: tipo, clear: () => update({ tipo: null }) });
    if (lado !== 'all') {
      const lbl = SIDE_OPTIONS.find((s) => s.id === lado)?.label ?? lado;
      chips.push({ key: 'lado', label: `Posición: ${lbl}`, clear: () => update({ lado: null }) });
    }
    if (motor !== 'all') chips.push({ key: 'motor', label: `Motor: ${motor}`, clear: () => update({ motor: null }) });
    if (transmision !== 'all') chips.push({ key: 'transmision', label: transmision, clear: () => update({ transmision: null }) });
    if (grado !== 'all') chips.push({ key: 'grado', label: `Grado ${grado}`, clear: () => update({ grado: null }) });
    return chips;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, marca, modelo, anio, tipo, lado, motor, transmision, grado]);

  const hasFilters = q !== '' || activeFilterChips.length > 0 || !soloDisp;
  const reset = () => {
    setSearchInput('');
    setParams({}, { replace: true, preventScrollReset: true });
  };
  const shown = results.slice(0, visible);
  const containerName = manifest?.contenedor ?? '';
  const updated = manifest?.updatedAt
    ? new Date(manifest.updatedAt).toLocaleDateString('es-DO', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';
  const availableCompleteCount = useMemo(
    () => indexed.filter((x) => x.completeVehicle && x.item.estado !== 'vendido').length,
    [indexed]
  );
  const soldCount = useMemo(() => items.filter((i) => i.estado === 'vendido').length, [items]);

  return (
    <>
      <Helmet>
        <title>Catálogo de Motores, Transmisiones y Piezas | Punta Canada Motors</title>
        <meta
          name="description"
          content="Inventario real de motores, transmisiones, computadoras, arranques, faros, puertas y piezas importadas desde Canadá a República Dominicana. Busque por marca, modelo, año o referencia."
        />
        <link rel="canonical" href={`${siteUrl}/catalogo`} />
        <meta property="og:title" content="Catálogo de Piezas — Punta Canada Motors" />
        <meta
          property="og:description"
          content="Motores, transmisiones y piezas usadas seleccionadas importadas directamente desde Canadá hacia República Dominicana."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${siteUrl}/catalogo`} />
        <meta property="og:image" content={`${siteUrl}/images/cat-motores-americanos.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <main className="pt-[82px] sm:pt-[90px] lg:pt-[130px] bg-secondary min-h-screen">
        {/* Cabecera + buscador */}
        <section className="bg-petroleum bg-tech-grid text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-7">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2.5">
                  Inventario · Canadá → RD
                </p>
                <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-3">
                  Catálogo de piezas importadas
                </h1>
                <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
                  {status === 'ready'
                    ? `${availableCompleteCount.toLocaleString('es-DO')} piezas catalogadas disponibles${containerName ? ` · ${containerName}` : ''}${updated ? ` · actualizado ${updated}` : ''}.`
                    : 'Consulte el inventario actual de la importación desde Canadá.'}{' '}
                  Pregunte por WhatsApp con la referencia de la pieza.
                </p>
              </div>

              <div className="lg:col-span-5">
                <label htmlFor="catalog-search" className="block font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-2">
                  Buscar por marca, modelo, año, pieza o referencia PRG
                </label>
                <div className="relative">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                  <input
                    id="catalog-search"
                    type="search"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      update({ q: e.target.value.trim() ? e.target.value : null });
                    }}
                    placeholder="Ej. Honda Civic 2007, faro, PRG-306596, 2.0L..."
                    className="w-full pl-11 pr-4 py-3.5 rounded bg-[#040A14] border border-white/20 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Categorías */}
            <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
              <button
                type="button"
                onClick={() => update({ categoria: null })}
                aria-pressed={cat === 'all'}
                className={`text-left px-3.5 py-3 rounded border transition-colors ${
                  cat === 'all' ? 'bg-accent border-accent text-white' : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span className="block text-xs font-semibold uppercase tracking-wider">Todas</span>
                <span className="block font-mono text-[11px] opacity-80 mt-0.5">{totalMatching.toLocaleString('es-DO')}</span>
              </button>
              {CATEGORIES.map((c) => {
                const Icon = CATEGORY_ICON[c.id];
                const active = cat === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => update({ categoria: c.id })}
                    aria-pressed={active}
                    className={`text-left px-3.5 py-3 rounded border transition-colors ${
                      active ? 'bg-accent border-accent text-white' : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <Icon size={15} aria-hidden="true" className="mb-1.5 opacity-80" />
                    <span className="block text-xs font-semibold leading-tight">{c.titulo}</span>
                    <span className="block font-mono text-[11px] opacity-80 mt-0.5">{(catCounts.get(c.id) ?? 0).toLocaleString('es-DO')}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Filtros + resultados */}
        <section className="py-10 lg:py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="lg:hidden mb-6 flex items-center justify-between gap-3 bg-white p-3.5 rounded border border-border">
              <span className="font-mono text-xs text-muted-foreground">
                <strong className="text-foreground">{results.length.toLocaleString('es-DO')}</strong> piezas
              </span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
                aria-expanded={mobileFiltersOpen}
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary bg-secondary px-3.5 py-2 rounded border border-border"
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>Filtros{activeFilterChips.length > 0 ? ` (${activeFilterChips.length})` : ''}</span>
                <ChevronDown size={14} className={`transition-transform ${mobileFiltersOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <aside
                aria-label="Filtros del catálogo"
                className={`lg:col-span-3 space-y-4 lg:sticky lg:top-[142px] lg:max-h-[calc(100vh-154px)] lg:overflow-y-auto lg:pr-1 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}
              >
                <div className="bg-white rounded-md border border-border p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-border pb-2.5">
                    <span className="inline-flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wider text-foreground">
                      <SlidersHorizontal size={15} className="text-accent" aria-hidden="true" />
                      Filtrar Piezas
                    </span>
                    {hasFilters && (
                      <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-accent hover:underline">
                        <RotateCcw size={12} aria-hidden="true" />
                        Limpiar
                      </button>
                    )}
                  </div>

                  <div>
                    <label htmlFor="f-marca" className={labelCls}>Marca</label>
                    <select
                      id="f-marca"
                      value={marca}
                      onChange={(e) => update({ marca: e.target.value, modelo: null, anio: null })}
                      className={selectCls}
                    >
                      <option value="all">Todas las marcas</option>
                      {brands.map(([b, n]) => (
                        <option key={b} value={b}>{b} ({n})</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="f-modelo" className={labelCls}>Modelo</label>
                      <select
                        id="f-modelo"
                        value={modelo}
                        onChange={(e) => update({ marca: marca === 'all' ? null : marca, modelo: e.target.value, anio: null })}
                        className={selectCls}
                      >
                        <option value="all">Todos</option>
                        {modelos.map((m) => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="f-anio" className={labelCls}>Año</label>
                      <select id="f-anio" value={anio} onChange={(e) => update({ anio: e.target.value })} className={selectCls}>
                        <option value="all">Todos</option>
                        {anios.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-border space-y-2.5">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                      Pieza específica
                    </p>

                    <div>
                      <label htmlFor="f-tipo" className={labelCls}>Tipo de pieza</label>
                      <select
                        id="f-tipo"
                        value={tipo}
                        onChange={(e) => update({ tipo: e.target.value })}
                        className={selectCls}
                      >
                        <option value="all">Todas las piezas ({tipoOptions.length})</option>
                        {tipoOptions.map(([t, n]) => (
                          <option key={t} value={t}>{t} ({n})</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {sideCounts.size > 0 && (
                        <div>
                          <label htmlFor="f-lado" className={labelCls}>Posición</label>
                          <select
                            id="f-lado"
                            value={lado}
                            onChange={(e) => update({ lado: e.target.value })}
                            className={selectCls}
                          >
                            <option value="all">Todas</option>
                            {SIDE_OPTIONS.filter((s) => (sideCounts.get(s.id) ?? 0) > 0).map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label} ({sideCounts.get(s.id)})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className={sideCounts.size > 0 ? '' : 'col-span-2'}>
                        <label htmlFor="f-grado" className={labelCls}>Grado</label>
                        <select
                          id="f-grado"
                          value={grado}
                          onChange={(e) => update({ grado: e.target.value })}
                          className={selectCls}
                        >
                          <option value="all">Todos</option>
                          <option value="A">Grado A</option>
                          <option value="B">Grado B</option>
                          <option value="C">Grado C</option>
                        </select>
                      </div>
                    </div>

                    {(motorOptions.length > 0 || transmisionOptions.length > 0) && (
                      <div className="grid grid-cols-2 gap-2.5">
                        {motorOptions.length > 0 && (
                          <div className={transmisionOptions.length > 0 ? '' : 'col-span-2'}>
                            <label htmlFor="f-motor" className={labelCls}>Motor</label>
                            <select
                              id="f-motor"
                              value={motor}
                              onChange={(e) => update({ motor: e.target.value })}
                              className={selectCls}
                            >
                              <option value="all">Todos</option>
                              {motorOptions.map(([d, n]) => (
                                <option key={d} value={d}>{d} ({n})</option>
                              ))}
                            </select>
                          </div>
                        )}

                        {transmisionOptions.length > 0 && (
                          <div className={motorOptions.length > 0 ? '' : 'col-span-2'}>
                            <label htmlFor="f-transmision" className={labelCls}>Transmisión</label>
                            <select
                              id="f-transmision"
                              value={transmision}
                              onChange={(e) => update({ transmision: e.target.value })}
                              className={selectCls}
                            >
                              <option value="all">Todas</option>
                              {transmisionOptions.map(([dt, n]) => (
                                <option key={dt} value={dt}>{dt} ({n})</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <label className="flex items-center justify-between gap-2 text-xs sm:text-sm text-foreground cursor-pointer pt-1">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={soloDisp}
                        onChange={(e) => update({ todas: e.target.checked ? null : '1' })}
                        className="w-4 h-4 accent-[hsl(var(--accent))]"
                      />
                      <span>Solo disponibles</span>
                    </span>
                    {soldCount > 0 && (
                      <span className="font-mono text-[11px] text-muted-foreground">({soldCount} vend.)</span>
                    )}
                  </label>

                  <div className="pt-2.5 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                    <span>Resultados</span>
                    <span className="font-mono font-semibold text-foreground">{results.length.toLocaleString('es-DO')}</span>
                  </div>
                </div>

                <div className="bg-[#081224] text-white rounded-md p-5 border border-primary/30">
                  <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-2">Pedido Especial</p>
                  <h2 className="font-heading text-lg font-bold mb-2">¿No encuentra su pieza?</h2>
                  <p className="text-xs text-slate-300 leading-relaxed mb-4">
                    Este inventario corresponde a la importación actual. Localizamos piezas específicas en Canadá según su solicitud.
                  </p>
                  <Link
                    to="/contacto"
                    className="w-full inline-flex items-center justify-center gap-1.5 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider py-2.5 px-4 rounded transition-colors"
                  >
                    <span>Solicitar Búsqueda</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </aside>

              <div className="lg:col-span-9">
                {cat !== 'all' && (
                  <div className="mb-6 bg-[#091324] text-white rounded-md border border-primary/20 overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-center">
                    <div className="sm:col-span-8 p-6">
                      <h2 className="font-heading text-2xl font-bold">{CATEGORIES.find((c) => c.id === cat)?.titulo}</h2>
                      <p className="text-sm text-slate-300 mt-1">{CATEGORIES.find((c) => c.id === cat)?.descripcion}</p>
                    </div>
                    {CATEGORY_IMAGE[cat] && (
                      <div className="sm:col-span-4 h-28 sm:h-full relative bg-black">
                        <img src={CATEGORY_IMAGE[cat]} alt="" width={480} height={320} className="w-full h-full object-cover opacity-90" />
                      </div>
                    )}
                  </div>
                )}

                {status === 'loading' && (
                  <div className="bg-white rounded-md border border-border p-14 text-center text-muted-foreground flex flex-col items-center gap-3">
                    <Loader2 className="animate-spin" size={26} aria-hidden="true" />
                    <span className="text-sm">Cargando inventario…</span>
                  </div>
                )}

                {status === 'error' && (
                  <div role="alert" className="bg-white rounded-md border border-border p-10 text-center">
                    <h2 className="font-heading text-xl font-bold text-foreground mb-2">No pudimos cargar el inventario</h2>
                    <p className="text-sm text-muted-foreground mb-5">Escríbanos por WhatsApp y le confirmamos disponibilidad de la pieza que busca.</p>
                    <a
                      href={buildWhatsAppUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 rounded bg-accent text-white text-xs font-semibold uppercase tracking-wider"
                    >
                      <MessageCircle size={15} aria-hidden="true" /> WhatsApp
                    </a>
                  </div>
                )}

                {status === 'ready' && results.length === 0 && (
                  <div className="bg-white rounded-md border border-border p-10 sm:p-14 text-center">
                    <Layers size={32} className="mx-auto text-muted-foreground mb-3" aria-hidden="true" />
                    <h2 className="font-heading text-2xl font-bold text-foreground mb-2">Sin coincidencias</h2>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
                      Pruebe con menos filtros o envíenos la marca, modelo y año para localizar la pieza en Canadá.
                    </p>
                    <div className="flex flex-col sm:flex-row justify-center gap-3">
                      <button
                        type="button"
                        onClick={reset}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded border border-border text-xs font-semibold uppercase tracking-wider text-foreground hover:bg-secondary transition-colors"
                      >
                        <RotateCcw size={14} aria-hidden="true" />
                        <span>Restablecer filtros</span>
                      </button>
                      <a
                        href={buildWhatsAppUrl(`Hola, busco una pieza automotriz${q ? `: ${q}` : ''}.`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider transition-colors"
                      >
                        <MessageCircle size={15} aria-hidden="true" />
                        <span>Consultar por WhatsApp</span>
                      </a>
                    </div>
                  </div>
                )}

                {status === 'ready' && tipoOptions.length > 1 && (
                  <div className="mb-5 bg-white rounded-md border border-border p-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2.5">
                      {marca !== 'all'
                        ? `Piezas disponibles para ${[marca, modelo !== 'all' ? modelo : '', anio !== 'all' ? anio : ''].filter(Boolean).join(' ')}`
                        : 'Acceso rápido por tipo de pieza'}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => update({ tipo: null })}
                        aria-pressed={tipo === 'all'}
                        className={`text-xs font-medium px-3 py-1.5 rounded border transition-colors cursor-pointer ${
                          tipo === 'all'
                            ? 'bg-primary text-white border-primary'
                            : 'bg-secondary text-foreground border-border hover:border-primary/50'
                        }`}
                      >
                        Todas
                      </button>
                      {tipoOptions.slice(0, 12).map(([t, n]) => {
                        const active = tipo === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => update({ tipo: active ? null : t })}
                            aria-pressed={active}
                            className={`text-xs font-medium px-3 py-1.5 rounded border transition-colors cursor-pointer ${
                              active
                                ? 'bg-accent text-white border-accent'
                                : 'bg-secondary text-foreground border-border hover:border-primary/50'
                            }`}
                          >
                            {t} <span className={`font-mono text-[10px] ${active ? 'text-white/85' : 'text-muted-foreground'}`}>({n})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {status === 'ready' && activeFilterChips.length > 0 && (
                  <div className="mb-4 flex flex-wrap items-center gap-2">
                    {activeFilterChips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={chip.clear}
                        className="inline-flex items-center gap-1.5 bg-white border border-border hover:border-accent text-xs font-medium text-foreground px-2.5 py-1 rounded transition-colors cursor-pointer"
                      >
                        <span>{chip.label}</span>
                        <X size={12} className="text-muted-foreground" aria-hidden="true" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={reset}
                      className="text-xs font-mono font-semibold text-accent hover:underline ml-1 cursor-pointer"
                    >
                      Limpiar todo
                    </button>
                  </div>
                )}

                {status === 'ready' && results.length > 0 && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <p className="font-mono text-xs text-muted-foreground" aria-live="polite">
                        Mostrando <strong className="text-foreground">{shown.length.toLocaleString('es-DO')}</strong> de{' '}
                        <strong className="text-foreground">{results.length.toLocaleString('es-DO')}</strong> piezas
                      </p>
                      <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                        <ArrowUpDown size={13} aria-hidden="true" />
                        <span className="font-mono uppercase tracking-wider text-[10px]">Ordenar:</span>
                        <select
                          aria-label="Ordenar resultados"
                          value={orden}
                          onChange={(e) => update({ orden: e.target.value === 'marca' ? null : e.target.value })}
                          className="bg-white border border-border rounded px-2.5 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary"
                        >
                          <option value="marca">Marca A–Z</option>
                          <option value="anio-desc">Año: más reciente</option>
                          <option value="anio-asc">Año: más antiguo</option>
                          <option value="tipo">Tipo de pieza A–Z</option>
                        </select>
                      </label>
                    </div>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {shown.map((item) => (
                        <li key={item.id}>
                          <PartCard item={item} />
                        </li>
                      ))}
                    </ul>

                    {visible < results.length && (
                      <div className="mt-8 text-center">
                        <button
                          type="button"
                          onClick={() => setVisible((v) => v + PAGE_SIZE * 2)}
                          className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white text-xs font-semibold uppercase tracking-wider px-8 py-3.5 rounded transition-colors cursor-pointer"
                        >
                          Mostrar más piezas ({(results.length - visible).toLocaleString('es-DO')} restantes)
                        </button>
                      </div>
                    )}
                  </>
                )}

                {/* Agrupación discreta para lotes de inventario sin marca/modelo/año detallado */}
                {status === 'ready' && unlistedTotal > 0 && (
                  <details className="mt-10 bg-white rounded-md border border-border overflow-hidden group">
                    <summary className="px-5 py-4 cursor-pointer flex items-center justify-between gap-4 hover:bg-secondary/50 transition-colors list-none">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-widest text-accent block mb-0.5">
                          Lote por código técnico
                        </span>
                        <span className="font-heading text-sm sm:text-base font-bold text-foreground">
                          Referencias adicionales verificables por código de intercambio ({unlistedTotal})
                        </span>
                      </div>
                      <ChevronDown size={16} className="text-muted-foreground shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>

                    <div className="px-5 pb-5 pt-2 border-t border-border space-y-5">
                      <p className="text-xs text-muted-foreground">
                        Unidades del contenedor registradas únicamente por número de intercambio Hollander/PRG. Envíenos el código por WhatsApp o el chasis de su vehículo para confirmar compatibilidad.
                      </p>
                      {groupedUnlisted.map(([tipo, groupItems]) => (
                        <div key={tipo} className="border border-border rounded overflow-hidden">
                          <div className="bg-secondary px-4 py-2 flex items-center justify-between text-xs font-semibold text-foreground">
                            <span>{tipo}</span>
                            <span className="font-mono text-muted-foreground">{groupItems.length} uds.</span>
                          </div>
                          <div className="divide-y divide-border max-h-60 overflow-y-auto">
                            {groupItems.map((it) => {
                              const sold = it.estado === 'vendido';
                              return (
                                <div key={it.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono font-semibold text-foreground">{it.id}</span>
                                    <span className="text-foreground/90">{it.nombre}</span>
                                    {it.interchange && (
                                      <span className="font-mono text-[11px] text-muted-foreground">
                                        · Intercambio {it.interchange}
                                      </span>
                                    )}
                                    {it.marca && (
                                      <span className="text-primary font-medium">
                                        · {[it.marca, it.modelo].filter(Boolean).join(' ')}
                                      </span>
                                    )}
                                    {sold && (
                                      <span className="font-mono text-[10px] uppercase bg-red-50 text-red-900 border border-red-200 px-1.5 py-0.5 rounded">
                                        Vendido
                                      </span>
                                    )}
                                  </div>
                                  <a
                                    href={whatsappLinkForItem(it)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => trackDemand({ type: 'whatsapp', id: it.id, partType: it.tipo, cat: it.cat })}
                                    className="font-mono text-[11px] font-semibold text-accent hover:underline"
                                  >
                                    {sold ? 'Consultar similar' : 'Consultar →'}
                                  </a>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-petroleum text-white border-t border-white/10 py-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent mb-2.5">Búsqueda Directa en Canadá</p>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white mb-3">¿Necesita una pieza que no está en lista?</h2>
            <p className="text-slate-300 text-base max-w-xl mx-auto mb-8">
              Indíquenos marca, modelo y año. Verificamos disponibilidad y compatibilidad antes de la próxima importación.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3.5">
              <Link
                to="/contacto"
                className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider px-7 py-3.5 rounded transition-colors"
              >
                <span>Solicitar Pieza</span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <a
                href={buildWhatsAppUrl('Hola, busco una pieza específica para importar desde Canadá.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 border border-white/25 hover:bg-white hover:text-primary text-white text-xs font-semibold uppercase tracking-wider px-7 py-3.5 rounded transition-colors"
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>WhatsApp Directo</span>
              </a>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
