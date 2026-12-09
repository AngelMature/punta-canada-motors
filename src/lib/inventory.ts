/**
 * Modelo de inventario de Punta Canada Motors + traducción Progipac (francés/inglés técnico) → español dominicano.
 * Nunca incluye precios, proveedor, VIN del donante ni códigos de bodega.
 */
import type { RawProgipacRecord } from './progipac';

export type CategoryId =
  | 'motores'
  | 'transmisiones'
  | 'tren-motriz'
  | 'electronica-arranque'
  | 'carroceria-iluminacion'
  | 'componentes-motor';

export interface InventoryItem {
  id: string; // PRG-306596
  cat: CategoryId;
  tipo: string; // "Faro Delantero"
  nombre: string; // "Faro Delantero Derecho"
  marca: string;
  modelo: string;
  anio: number | null;
  detalles: string[]; // especificaciones técnicas en español
  interchange: string; // código de intercambio Hollander (dato técnico)
  grado: string; // A | B | C | ''
  estado: 'disponible' | 'vendido';
  cantidad: number;
  contenedor: string;
}

export interface InventoryManifest {
  version: 1;
  contenedor: string;
  updatedAt: string;
  items: InventoryItem[];
}

export const CATEGORIES: Array<{ id: CategoryId; titulo: string; descripcion: string }> = [
  { id: 'motores', titulo: 'Motores Completos', descripcion: 'Motores ensamblados importados de Canadá.' },
  { id: 'transmisiones', titulo: 'Transmisiones', descripcion: 'Cajas automáticas, CVT y mecánicas.' },
  { id: 'tren-motriz', titulo: 'Tren Motriz y Dirección', descripcion: 'Puntas de eje, cardanes, cremalleras, diferenciales y muelles.' },
  { id: 'electronica-arranque', titulo: 'Electrónica y Arranque', descripcion: 'Computadoras ECM, módulos ABS y motores de arranque.' },
  { id: 'carroceria-iluminacion', titulo: 'Carrocería e Iluminación', descripcion: 'Faros, luces traseras, puertas y compuertas.' },
  { id: 'componentes-motor', titulo: 'Componentes de Motor', descripcion: 'Cárteres de aceite y otros componentes.' },
];

interface TypeDef {
  cat: CategoryId;
  tipo: string;
  fem: boolean;
  sided: boolean;
}

const TYPES: Record<string, TypeDef> = {
  // Motores y componentes de motor (100-199)
  '100': { cat: 'motores', tipo: 'Motor Completo', fem: false, sided: false },
  '101': { cat: 'componentes-motor', tipo: 'Bloque de Motor', fem: false, sided: false },
  '105': { cat: 'componentes-motor', tipo: 'Culata / Cabezote de Motor', fem: true, sided: false },
  '111': { cat: 'componentes-motor', tipo: 'Cárter de Aceite', fem: false, sided: false },
  '115': { cat: 'componentes-motor', tipo: 'Múltiple de Admisión', fem: false, sided: false },
  '118': { cat: 'componentes-motor', tipo: 'Múltiple de Escape', fem: false, sided: false },
  '125': { cat: 'componentes-motor', tipo: 'Turbocompresor', fem: false, sided: false },
  '130': { cat: 'componentes-motor', tipo: 'Cuerpo de Aceleración', fem: false, sided: false },
  '145': { cat: 'componentes-motor', tipo: 'Bomba de Combustible', fem: true, sided: false },
  '155': { cat: 'componentes-motor', tipo: 'Radiador', fem: false, sided: false },
  '160': { cat: 'componentes-motor', tipo: 'Abanico / Ventilador de Radiador', fem: false, sided: false },
  '175': { cat: 'componentes-motor', tipo: 'Compresor de Aire Acondicionado', fem: false, sided: false },
  '180': { cat: 'componentes-motor', tipo: 'Condensador de Aire Acondicionado', fem: false, sided: false },

  // Transmisiones y cajas de transferencia (200-239)
  '200': { cat: 'transmisiones', tipo: 'Transmisión', fem: true, sided: false },
  '230': { cat: 'transmisiones', tipo: 'Caja de Transferencia (Transfer Case)', fem: true, sided: false },

  // Tren motriz, suspensión, dirección y frenos (240-449)
  '242': { cat: 'tren-motriz', tipo: 'Puente / Subchasis de Suspensión (K-Frame)', fem: false, sided: false },
  '250': { cat: 'tren-motriz', tipo: 'Diferencial Delantero', fem: false, sided: false },
  '255': { cat: 'tren-motriz', tipo: 'Diferencial Trasero (Puente)', fem: false, sided: false },
  '280': { cat: 'tren-motriz', tipo: 'Punta de Eje', fem: true, sided: true },
  '290': { cat: 'tren-motriz', tipo: 'Cardán Delantero', fem: false, sided: false },
  '295': { cat: 'tren-motriz', tipo: 'Cardán Trasero', fem: false, sided: false },
  '310': { cat: 'tren-motriz', tipo: 'Mangueta / Portamaza (Spindle)', fem: true, sided: true },
  '315': { cat: 'tren-motriz', tipo: 'Rodamiento de Rueda (Maza)', fem: false, sided: true },
  '317': { cat: 'tren-motriz', tipo: 'Caliper de Freno', fem: false, sided: true },
  '320': { cat: 'electronica-arranque', tipo: 'Módulo ABS', fem: false, sided: false },
  '330': { cat: 'tren-motriz', tipo: 'Bomba de Freno / Booster', fem: true, sided: false },
  '400': { cat: 'tren-motriz', tipo: 'Cremallera de Dirección', fem: true, sided: false },
  '401': { cat: 'tren-motriz', tipo: 'Columna de Dirección Completa', fem: true, sided: false },
  '405': { cat: 'tren-motriz', tipo: 'Bomba de Dirección', fem: true, sided: false },
  '410': { cat: 'tren-motriz', tipo: 'Columna de Dirección', fem: true, sided: false },
  '416': { cat: 'tren-motriz', tipo: 'Mangueta / Pivote de Suspensión Delantera', fem: true, sided: true },
  '417': { cat: 'tren-motriz', tipo: 'Brazo Superior de Suspensión Delantera', fem: false, sided: true },
  '420': { cat: 'tren-motriz', tipo: 'Brazo de Control / Catre', fem: false, sided: true },
  '430': { cat: 'tren-motriz', tipo: 'Amortiguador / Strut de Suspensión', fem: false, sided: true },
  '432': { cat: 'tren-motriz', tipo: 'Amortiguador / Strut de Suspensión', fem: false, sided: true },
  '435': { cat: 'tren-motriz', tipo: 'Suspensión Trasera Completa', fem: true, sided: false },
  '441': { cat: 'tren-motriz', tipo: 'Muelles Traseros (Ballestas)', fem: true, sided: false },
  '444': { cat: 'tren-motriz', tipo: 'Mangueta / Portamaza Trasera', fem: true, sided: true },

  // Electrónica, encendido, arranque y audio (450-599, 870)
  '450': { cat: 'electronica-arranque', tipo: 'Alternador', fem: false, sided: false },
  '455': { cat: 'electronica-arranque', tipo: 'Motor de Arranque', fem: false, sided: false },
  '460': { cat: 'electronica-arranque', tipo: 'Distribuidor de Encendido', fem: false, sided: false },
  '475': { cat: 'electronica-arranque', tipo: 'Bobina de Encendido', fem: true, sided: false },
  '480': { cat: 'electronica-arranque', tipo: 'Interruptor Eléctrico de Columna de Dirección', fem: false, sided: false },
  '500': { cat: 'electronica-arranque', tipo: 'Motor de Limpiaparabrisas', fem: false, sided: false },
  '550': { cat: 'electronica-arranque', tipo: 'Computadora ECM', fem: true, sided: false },
  '552': { cat: 'electronica-arranque', tipo: 'Piezas de Inyección Electrónica', fem: true, sided: false },
  '557': { cat: 'componentes-motor', tipo: 'Cuerpo de Aceleración / Inyector Principal', fem: false, sided: false },
  '560': { cat: 'electronica-arranque', tipo: 'Tablero / Clúster de Instrumentos', fem: false, sided: false },
  '869': { cat: 'electronica-arranque', tipo: 'Pantalla GPS / Infoentretenimiento', fem: true, sided: false },
  '870': { cat: 'electronica-arranque', tipo: 'Radio / Equipo de Audio y Video', fem: false, sided: false },
  '871': { cat: 'electronica-arranque', tipo: 'Altavoz / Bocina de Audio', fem: false, sided: false },

  // Carrocería e iluminación (600-999)
  '600': { cat: 'carroceria-iluminacion', tipo: 'Parachoques Delantero (Bumper)', fem: false, sided: false },
  '610': { cat: 'carroceria-iluminacion', tipo: 'Parrilla Frontal', fem: true, sided: false },
  '630': { cat: 'carroceria-iluminacion', tipo: 'Faro Delantero', fem: false, sided: true },
  '635': { cat: 'carroceria-iluminacion', tipo: 'Luz Antiniebla', fem: true, sided: true },
  '640': { cat: 'carroceria-iluminacion', tipo: 'Bonete / Capó', fem: false, sided: false },
  '641': { cat: 'carroceria-iluminacion', tipo: 'Bisagras de Bonete', fem: true, sided: true },
  '650': { cat: 'carroceria-iluminacion', tipo: 'Guardalodo Delantero', fem: false, sided: true },
  '700': { cat: 'carroceria-iluminacion', tipo: 'Puerta Delantera', fem: true, sided: true },
  '705': { cat: 'carroceria-iluminacion', tipo: 'Elevavidrios de Puerta Delantera', fem: false, sided: true },
  '715': { cat: 'carroceria-iluminacion', tipo: 'Espejo Retrovisor Lateral', fem: false, sided: true },
  '720': { cat: 'carroceria-iluminacion', tipo: 'Espejo Retrovisor Exterior', fem: false, sided: true },
  '730': { cat: 'carroceria-iluminacion', tipo: 'Puerta Trasera', fem: true, sided: true },
  '735': { cat: 'carroceria-iluminacion', tipo: 'Elevavidrios de Puerta Trasera', fem: false, sided: true },
  '760': { cat: 'carroceria-iluminacion', tipo: 'Puerta Trasera / Compuerta', fem: true, sided: true },
  '900': { cat: 'carroceria-iluminacion', tipo: 'Parachoques Trasero (Bumper)', fem: false, sided: false },
  '905': { cat: 'carroceria-iluminacion', tipo: 'Techo / Capota', fem: false, sided: false },
  '930': { cat: 'carroceria-iluminacion', tipo: 'Luz Trasera (Mica)', fem: true, sided: true },
  '940': { cat: 'carroceria-iluminacion', tipo: 'Compuerta / Baúl Trasero', fem: true, sided: false },
  '9401': { cat: 'tren-motriz', tipo: 'Junta de Columna de Dirección', fem: true, sided: false },
};

function fallbackTypeDef(catCode: string, catName: string): TypeDef {
  const num = parseInt(catCode, 10) || 0;
  const cleanName = catName.replace(/[\$*]+/g, '').trim();
  const lower = cleanName.toLowerCase();
  let cat: CategoryId = 'componentes-motor';
  if (num === 100) cat = 'motores';
  else if (num >= 200 && num < 240) cat = 'transmisiones';
  else if (num >= 240 && num < 450) cat = 'tren-motriz';
  else if ((num >= 450 && num < 600) || (num >= 850 && num < 900)) cat = 'electronica-arranque';
  else if (/direction|suspension|frein|essieu|differentiel|cremaillere|colonne/.test(lower)) cat = 'tren-motriz';
  else if (/electri|module|interrupt|capteur|senseur|demarr|alternat|bobine/.test(lower)) cat = 'electronica-arranque';
  else if (/transmission|transfert/.test(lower)) cat = 'transmisiones';
  else if (num >= 600 && num < 1000) cat = 'carroceria-iluminacion';

  const translated = lower
    .replace(/\bmoteur\b/g, 'motor')
    .replace(/\btransmission\b/g, 'transmisión')
    .replace(/\bboitier de transfert\b/g, 'caja de transferencia')
    .replace(/\bcolonne de direction\b/g, 'columna de dirección')
    .replace(/\bsuspension\b/g, 'suspensión')
    .replace(/\bdirection\b/g, 'dirección')
    .replace(/\bfrein\b/g, 'freno')
    .replace(/\balternateur\b/g, 'alternador')
    .replace(/\bdemarreur\b/g, 'motor de arranque')
    .replace(/\bbobine d'allumage\b/g, 'bobina de encendido')
    .replace(/\bdistributeur\b/g, 'distribuidor')
    .replace(/\bmodule electronique\b/g, 'módulo electrónico')
    .replace(/\binjection electronique\b/g, 'inyección electrónica')
    .replace(/\bphare\b/g, 'faro')
    .replace(/\bfeu rouge\b/g, 'luz trasera')
    .replace(/\bporte\b/g, 'puerta')
    .replace(/\bpare-?chocs?\b/g, 'parachoques')
    .replace(/\bcapot\b/g, 'bonete')
    .replace(/\baile\b/g, 'guardalodo')
    .replace(/\bmiroir\b|\bretroviseur\b/g, 'espejo')
    .replace(/\bavant\b|\bav\.\b/g, 'delantero')
    .replace(/\barriere\b|\barr\.?\b/g, 'trasero')
    .replace(/\bassemblee?s?\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const tipo = translated
    ? translated.charAt(0).toUpperCase() + translated.slice(1)
    : `Pieza automotriz (${catCode})`;

  return { cat, tipo, fem: false, sided: true };
}

const MAKE_MAP: Record<string, string> = {
  'MERCEDES': 'Mercedes-Benz',
  'MINI': 'Mini',
  'BMW': 'BMW',
  'GMC': 'GMC',
  'KIA': 'Kia',
};

const ACRONYMS = new Set(['ILX', 'MDX', 'TSX', 'LHS', 'MPV', 'ZT', 'CT', 'GS', 'RX', 'EX', 'FX', 'XB', 'XD', 'TC', 'XV', 'TL', 'GLA', 'SX4', 'CR-V', 'CX-5', 'CX-7', 'CX-9', 'NV200', 'RAV4', 'X5', 'X3', 'SLE', 'HD']);
const MODEL_FIX: Record<string, string> = {
  'F150': 'F-150', 'F250': 'F-250', 'F350': 'F-350', 'E150': 'E-150', 'E350': 'E-350', 'E450': 'E-450',
  'X-TRAIL': 'X-Trail', 'XTERRA': 'Xterra', '4 RUNNER': '4Runner', 'SANTA FE': 'Santa Fe',
  'TC': 'tC', 'XB': 'xB', 'XD': 'xD',
};

function titleCase(s: string): string {
  return s
    .split(' ')
    .filter(Boolean)
    .map((w) => {
      if (MODEL_FIX[w]) return MODEL_FIX[w];
      if (ACRONYMS.has(w)) return w;
      if (/^MAZDA\d/.test(w)) return 'Mazda' + w.slice(5);
      if (/\d/.test(w)) return w.toUpperCase();
      return w.charAt(0) + w.slice(1).toLowerCase();
    })
    .join(' ');
}

const MARKERS = /\((?:FORD|DODGE|GMC|CHEV\.?|MAZDA|KIA|CHRYSLER|MITS\.|TOUS|JEEP)\)/g;

function stripColor(v: string): string {
  return v.replace(MARKERS, ' ').replace(/\s*\([^)]*\)\s*$/g, '').replace(/\s+/g, ' ').trim();
}

/** Marca y modelo en español comercial a partir de "Demande" o de la línea del vehículo. */
export function normalizeVehicle(raw: RawProgipacRecord): { marca: string; modelo: string } {
  const src = stripColor(raw.vehicle);
  const dem = raw.demande.replace(MARKERS, ' ').replace(/\s+/g, ' ').trim();
  const base = (dem || src).split(' ');
  if (!base[0]) return { marca: '', modelo: '' };
  let make = base[0];
  let rest = base.slice(1);
  if (rest[0] === make) rest = rest.slice(1);
  const vtoks = src.split(' ');
  const vrest = vtoks[1] === vtoks[0] ? vtoks.slice(2) : vtoks.slice(1);

  // Camionetas y vans cuyo modelo real está en la línea del vehículo
  if (rest[0] === 'PICKUP' || rest[0] === 'VAN' || rest.length === 0) {
    const toks = (rest[0] === 'PICKUP' || rest[0] === 'VAN' ? vrest.filter((t) => t !== 'PICKUP' && t !== 'VAN' && t !== make) : vrest);
    const first = toks[0] ?? '';
    const second = toks[1] ?? '';
    if (make === 'DODGE' && /^\d{3,4}$/.test(first)) rest = ['Ram', first];
    else if (make === 'DODGE' && rest[0] === 'PICKUP') rest = ['Ram'];
    else if (make === 'GMC' && /^\d{4}(HD)?$/.test(first)) rest = ['Sierra', first];
    else if (make === 'GMC' && first === 'SIERRA') rest = ['Sierra', /^\d/.test(second) ? second : ''].filter(Boolean);
    else if (make === 'GMC' && rest[0] === 'VAN') rest = [first || 'Van'];
    else if (make === 'CHEVROLET' && first === 'SILVERADO') rest = ['Silverado', /^\d/.test(second) ? second : ''].filter(Boolean);
    else if (make === 'CHEVROLET' && /^\d{4}(HD)?$/.test(first)) rest = [rest[0] === 'VAN' ? 'Express' : 'Silverado', first];
    else if (make === 'CHEVROLET' && rest[0] === 'VAN') rest = [first || 'Van'];
    else if (make === 'FORD' && rest[0] === 'PICKUP') rest = [first && /^F\d/.test(first) ? first : 'F-Series'];
    else if (make === 'MAZDA' && /^B-?\d+/.test(first)) rest = [first.replace('-', '')];
    else if (rest[0] === 'PICKUP') rest = ['Pickup'];
    else if (first) rest = [first];
  }
  // Años pegados al modelo ("KIA RIO 2019")
  rest = rest.filter((t) => !/^(19|20)\d\d$/.test(t));

  let modelo = rest.join(' ').trim();
  if (make === 'BMW') modelo = modelo.replace(/^BMW\s+/, '').replace(/^(\d) SERIES$/, 'Serie $1');
  if (make === 'VOLVO') modelo = modelo.replace(/^(\d{2}) SERIES$/, 'Serie $1');
  if (make === 'MERCEDES') modelo = modelo.replace(/^([A-Z]+)-CLASS$/, 'Clase $1');
  if (make === 'MINI' && modelo === 'MINI COOPER') modelo = 'Cooper';
  if (make === 'SCION') modelo = modelo.replace(/^SCION\s+/, '');
  if (modelo === 'RAM' || /^Ram/.test(modelo)) modelo = modelo; // ya viene formateado
  const marca = MAKE_MAP[make] ?? titleCase(make);
  const final = titleCase(modelo)
    .replace(/^4 Runner$/, '4Runner')
    .replace(/^Serie (\d)$/i, 'Serie $1')
    .replace(/^Clase /i, 'Clase ')
    .replace(/^F-series$/i, 'F-Series');
  return { marca, modelo: final };
}

/** Traduce el texto técnico de Progipac a una lista corta de detalles en español. */
export function translateSpec(spec: string, catCode: string): string[] {
  const out: string[] = [];
  const add = (t: string) => { if (t && !out.includes(t)) out.push(t); };
  const s = spec.replace(/\s+/g, ' ');

  const disp = s.match(/(\d\.\d)\s*L\b/);
  if (disp) add(`${disp[1]}L`);
  const cyl = s.match(/\b(\d)\s*cylinder/i);
  if (cyl) add(`${cyl[1]} cilindros`);
  const vcode = s.match(/\(([A-Z]{2}\d{2}[A-Z]{2,3})\)|\((\d[A-Z]{2,3}FE)\b/);
  if (vcode) add(`Código motor ${vcode[1] ?? vcode[2]}`);
  const ecode = s.match(/\b(\d[A-Z]{2,3}FE)\b|\b([A-Z]{2}\d{2}DE)\b/);
  if (ecode) add(`Código motor ${ecode[1] ?? ecode[2]}`);

  if (/\bCVT\b/.test(s)) add('CVT');
  else if (/\bAT\b/.test(s) || /automatic(?!\s+engine|\s+up)/i.test(s) && catCode === '200') add('Automática');
  if (/\bMT\b/.test(s) || /\bmanual\b/i.test(s)) add('Mecánica');
  const speed = s.match(/(\d)\s*speed/i);
  if (speed) add(`${speed[1]} velocidades`);

  if (/\bAWD\b|\b4WD\b|\b4x4\b/i.test(s)) add('Tracción 4x4 / AWD');
  else if (/\bFWD\b/.test(s)) add('Tracción delantera');
  else if (/\bRWD\b/.test(s)) add('Tracción trasera');
  else if (/\b4x2\b/i.test(s)) add('4x2');

  if (/\bfront\b/i.test(s) && catCode === '280') add('Delantera');
  if (/\brear\b/i.test(s) && catCode === '280') add('Trasera');
  if (/outer assembly/i.test(s)) add('Lado exterior');
  if (/\bupper\b/i.test(s)) add('Parte superior');
  if (/\blower\b/i.test(s) && catCode === '111') add('Parte inferior');

  if (/\bSdn\b|\bNtbk\b|4 Dr, Sdn/i.test(s)) add('Sedán');
  if (/\bHtbk\b/i.test(s)) add('Hatchback');
  if (/\bCpe\b/i.test(s)) add('Coupé');
  if (/\bWagon\b/i.test(s)) add('Station Wagon');
  if (/Extended Cab/i.test(s)) add('Cabina extendida');
  if (/Crew Cab/i.test(s)) add('Cabina doble');
  if (/Quad Cab/i.test(s)) add('Cabina Quad');
  if (/Cutaway/i.test(s)) add('Chasis cabina (Cutaway)');
  if (/Passenger Van/i.test(s)) add('Van de pasajeros');

  if (/diesel/i.test(s)) add('Diésel');
  else if (/gasoline/i.test(s)) add('Gasolina');
  if (/w\/o turbo/i.test(s)) add('Sin turbo');
  else if (/turbo/i.test(s)) add('Turbo');
  if (/xenon|HID/i.test(s)) add('Xenón (HID)');
  if (/halogen/i.test(s)) add('Halógeno');
  if (/\bLED\b/.test(s) && !/w\/o LED/i.test(s)) add('LED');
  if (/w\/o ABS/i.test(s)) add('Sin ABS');
  else if (/\(ABS\)|\bABS\b/.test(s) && catCode !== '320') add('Con ABS');
  if (/electric window regulator|\(electric\)|, electric/i.test(s)) add('Eléctrica');
  if (/heated/i.test(s)) add('Con desempañador');
  if (/privacy tint/i.test(s)) add('Vidrio oscuro (privacidad)');
  if (/w\/o camera|w\/o rear view camera/i.test(s)) add('Sin cámara');
  else if (/\bcamera\b/i.test(s)) add('Con cámara');
  if (/keyless entry/i.test(s) && !/w\/o keyless/i.test(s)) add('Entrada sin llave');
  if (/w\/o spoiler/i.test(s)) add('Sin alerón');
  else if (/spoiler/i.test(s)) add('Con alerón');
  if (/power liftgate|power lift/i.test(s) && !/w\/o power lift/i.test(s)) add('Compuerta eléctrica');
  if (/Power Rack and Pinion/i.test(s)) add('Hidráulica / asistida');
  if (/Manual Rack and Pinion/i.test(s)) add('Manual');
  if (/electric assist|electric power|, electric\b/i.test(s) && catCode === '400') add('Asistencia eléctrica');
  const ID = s.match(/\bID\s*([A-Z0-9][A-Z0-9\-]{3,})/);
  if (ID) add(`ID ${ID[1]}`);
  const ratio = s.match(/(\d\.\d\d)\s*ratio/i);
  if (ratio) add(`Relación ${ratio[1]}`);
  return out;
}

function gradeOf(q: string): string {
  return q === 'A' || q === 'B' || q === 'C' ? q : '';
}

function sideWord(side: string, fem: boolean): string {
  if (side === 'Droit') return fem ? 'Derecha' : 'Derecho';
  if (side === 'Gauche') return fem ? 'Izquierda' : 'Izquierdo';
  return '';
}

export function buildItems(records: RawProgipacRecord[], contenedor: string): { items: InventoryItem[]; unknownTypes: string[] } {
  const unknown = new Set<string>();
  const items: InventoryItem[] = [];
  for (const r of records) {
    const def = TYPES[r.catCode] ?? fallbackTypeDef(r.catCode, r.catName);
    if (!TYPES[r.catCode]) unknown.add(`${r.catCode} ${r.catName}`);
    const { marca, modelo } = normalizeVehicle(r);
    const detalles = translateSpec(r.spec, r.catCode);
    let tipo = def.tipo;
    if (r.catCode === '280') {
      const pos = /\brear\b/i.test(r.spec) ? 'Trasera' : /\bfront\b/i.test(r.spec) ? 'Delantera' : '';
      tipo = pos ? `Punta de Eje ${pos}` : 'Punta de Eje';
      const i = detalles.indexOf('Delantera'); if (i >= 0) detalles.splice(i, 1);
      const j = detalles.indexOf('Trasera'); if (j >= 0) detalles.splice(j, 1);
    }
    let nombre = tipo;
    if (r.catCode === '200') {
      nombre = detalles.includes('CVT') ? 'Transmisión CVT' : detalles.includes('Mecánica') ? 'Transmisión Mecánica' : detalles.includes('Automática') ? 'Transmisión Automática' : 'Transmisión';
    }
    if (r.catCode === '100') {
      const d = detalles.find((x) => /^\d\.\dL$/.test(x));
      nombre = d ? `Motor Completo ${d}` : 'Motor Completo';
    }
    if (def.sided) { const sw = sideWord(r.side, def.fem); if (sw) nombre = `${nombre} ${sw}`; }
    items.push({
      id: `PRG-${r.prg}`,
      cat: def.cat,
      tipo,
      nombre,
      marca,
      modelo,
      anio: r.year,
      detalles,
      interchange: r.hollander,
      grado: gradeOf(r.quality),
      estado: 'disponible',
      cantidad: r.qty || 1,
      contenedor,
    });
  }
  items.sort((a, b) => a.cat.localeCompare(b.cat) || a.marca.localeCompare(b.marca) || a.modelo.localeCompare(b.modelo) || (b.anio ?? 0) - (a.anio ?? 0));
  return { items, unknownTypes: [...unknown] };
}

export function makeManifest(items: InventoryItem[], contenedor: string): InventoryManifest {
  return { version: 1, contenedor, updatedAt: new Date().toISOString(), items };
}
