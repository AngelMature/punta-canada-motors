import { useState, useEffect, type FormEvent } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { useSearchParams } from 'react-router';
import {
  Phone,
  Mail,
  MessageCircle,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  Globe,
  ArrowUpRight,
} from 'lucide-react';
import { contacto } from 'virtual:content';
import {
  COMPANY_EMAIL,
  RD_PHONE_DISPLAY,
  RD_PHONE_SHORT,
  RD_PHONE_TEL,
  SITE_URL,
  WHATSAPP_SHORT,
  buildWhatsAppUrl,
} from '@/lib/site-config';
import { trackDemand } from '@/lib/track';

const siteUrl = SITE_URL;

type FormStatus = 'idle' | 'sending' | 'success' | 'error';

const TIPOS_PIEZA: string[] = [
  'Motor completo',
  'Transmisión automática',
  'Transmisión manual',
  'Computadora ECM',
  'Módulo ABS',
  'Motor de arranque',
  'Faro delantero',
  'Luz trasera (mica)',
  'Puerta',
  'Compuerta / baúl',
  'Punta de eje',
  'Cardán',
  'Cremallera de dirección',
  'Diferencial',
  'Cárter de aceite',
  'Muelles / ballestas',
  'Rodamiento de rueda',
  'Turbocompresor',
  'Compresor A/C',
  'Otra pieza',
];
const EXTRA_MARCAS = [
  'Acura',
  'Chrysler',
  'GMC',
  'Infiniti',
  'Kia',
  'Lexus',
  'Mazda',
  'Mini',
  'Mitsubishi',
  'Porsche',
  'Saturn',
  'Scion',
  'Subaru',
  'Suzuki',
];
const MARCAS: string[] = [
  ...new Set([...contacto.MARCAS.filter((m) => m !== 'Otra marca' && m !== 'Otra'), ...EXTRA_MARCAS]),
]
  .sort((a, b) => a.localeCompare(b))
  .concat('Otra marca');

interface DraftSummary {
  nombre: string;
  telefono: string;
  email: string;
  marca: string;
  modelo: string;
  anio: string;
  tipoPieza: string;
  mensaje: string;
}

export default function ContactoPage() {
  const [searchParams] = useSearchParams();
  const piezaParam = searchParams.get('pieza') || '';

  const [status, setStatus] = useState<FormStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [selectedMarca, setSelectedMarca] = useState('');
  const [selectedTipo, setSelectedTipo] = useState('');
  const [lastDraft, setLastDraft] = useState<DraftSummary | null>(null);

  useEffect(() => {
    if (!piezaParam) return;
    setMensaje(`Solicito disponibilidad y cotización para: ${piezaParam}`);

    const lower = piezaParam.toLowerCase();
    const matchedBrand = MARCAS.find((b) => lower.includes(b.toLowerCase()));
    if (matchedBrand) setSelectedMarca(matchedBrand);

    const rules: Array<[RegExp, string]> = [
      [/motor de arranque/, 'Motor de arranque'],
      [/motor/, 'Motor completo'],
      [/transmisi[oó]n.*(mec[aá]nica|manual)|manual/, 'Transmisión manual'],
      [/transmisi[oó]n|cvt/, 'Transmisión automática'],
      [/faro/, 'Faro delantero'],
      [/luz trasera|mica/, 'Luz trasera (mica)'],
      [/puerta|elevavidrios/, 'Puerta'],
      [/compuerta|ba[uú]l/, 'Compuerta / baúl'],
      [/computadora|ecm/, 'Computadora ECM'],
      [/abs/, 'Módulo ABS'],
      [/punta de eje/, 'Punta de eje'],
      [/card[aá]n/, 'Cardán'],
      [/cremallera|direcci[oó]n/, 'Cremallera de dirección'],
      [/diferencial/, 'Diferencial'],
      [/c[aá]rter/, 'Cárter de aceite'],
      [/muelle|ballesta/, 'Muelles / ballestas'],
      [/rodamiento|maza/, 'Rodamiento de rueda'],
      [/turbo/, 'Turbocompresor'],
      [/compresor/, 'Compresor A/C'],
    ];
    const hit = rules.find(([re]) => re.test(lower));
    if (hit) setSelectedTipo(hit[1]);
  }, [piezaParam]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const formData = new FormData(form);
    if (formData.get('_gotcha')) return;

    const draft: DraftSummary = {
      nombre: String(formData.get('nombre') ?? '').trim(),
      email: String(formData.get('email') ?? '').trim(),
      telefono: String(formData.get('telefono') ?? '').trim(),
      marca: String(formData.get('marca') ?? '').trim(),
      modelo: String(formData.get('modelo') ?? '').trim(),
      anio: String(formData.get('anio') ?? '').trim(),
      tipoPieza: String(formData.get('tipo_pieza') ?? '').trim(),
      mensaje: String(formData.get('mensaje') ?? '').trim(),
    };

    setLastDraft(draft);
    setStatus('sending');
    setErrorMsg('');
    setSubmittedRef('');

    // Registrar demanda anónima del componente y vehículo (sin datos personales)
    trackDemand({
      type: 'form',
      partType: draft.tipoPieza,
      marca: draft.marca,
      modelo: draft.modelo,
      anio: draft.anio,
    });

    try {
      const res = await fetch('/api/contact/solicitud-pieza', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _gotcha: String(formData.get('_gotcha') ?? ''),
          conversation: {
            messages_attributes: [{ body: draft.mensaje || 'Nueva solicitud de pieza' }],
            data: {
              __gd_contact_form_title: 'Solicitud de Pieza — Punta Canada Motors',
              'Marca del vehículo': draft.marca,
              Modelo: draft.modelo,
              Año: draft.anio,
              'Tipo de pieza': draft.tipoPieza,
              Teléfono: draft.telefono,
            },
          },
          user: { email: draft.email, name: draft.nombre },
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'El servicio de recepción de formularios no respondió correctamente en este servidor. Puede enviar su solicitud directamente por WhatsApp o correo con un clic abajo.'
        );
      }

      const json = (await res.json()) as { success?: boolean; reference?: string; error?: string };
      if (res.ok && json.success === true) {
        setSubmittedRef(json.reference || '');
        setStatus('success');
        form.reset();
        setMensaje('');
        setSelectedMarca('');
        setSelectedTipo('');
      } else {
        throw new Error(
          json.error || 'No se pudo procesar el envío en este momento. Intente nuevamente o use WhatsApp directo.'
        );
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servidor de contacto. Puede completar su solicitud vía WhatsApp.'
      );
    }
  }

  const fallbackWhatsappHref = lastDraft
    ? buildWhatsAppUrl(
        `Hola Punta Canada Motors, envío solicitud de pieza:\n` +
          `• Nombre: ${lastDraft.nombre}\n` +
          `• Teléfono: ${lastDraft.telefono}\n` +
          `• Pieza: ${lastDraft.tipoPieza}\n` +
          `• Vehículo: ${lastDraft.marca} ${lastDraft.modelo} (${lastDraft.anio})\n` +
          `• Detalles: ${lastDraft.mensaje}`
      )
    : buildWhatsAppUrl();

  const fallbackMailtoHref = lastDraft
    ? `mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent(
        `Solicitud de Pieza: ${lastDraft.marca} ${lastDraft.modelo} ${lastDraft.anio}`
      )}&body=${encodeURIComponent(
        `Nombre: ${lastDraft.nombre}\nTeléfono: ${lastDraft.telefono}\nCorreo: ${lastDraft.email}\nTipo de pieza: ${lastDraft.tipoPieza}\nVehículo: ${lastDraft.marca} ${lastDraft.modelo} (${lastDraft.anio})\n\nDetalles:\n${lastDraft.mensaje}`
      )}`
    : `mailto:${COMPANY_EMAIL}`;

  return (
    <>
      <Helmet>
        <title>Contacto y Cotización de Piezas | Punta Canada Motors</title>
        <meta
          name="description"
          content={`Solicite motores, transmisiones y piezas mecánicas importadas desde Canadá hacia República Dominicana. WhatsApp Canadá: ${WHATSAPP_SHORT} · Teléfono RD: ${RD_PHONE_SHORT}.`}
        />
        <link rel="canonical" href={`${siteUrl}/contacto`} />
        <meta property="og:title" content="Contacto y Cotizaciones — Punta Canada Motors" />
        <meta
          property="og:description"
          content="Envíe los datos de su vehículo para localizar y cotizar su pieza automotriz en Canadá."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${siteUrl}/contacto`} />
        <meta property="og:image" content={`${siteUrl}/images/hero-engine-studio.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <main className="pt-[82px] sm:pt-[90px] lg:pt-[130px] bg-secondary min-h-screen">
        {/* Cabecera */}
        <section className="bg-petroleum bg-tech-grid text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2.5">
                Solicitud de Cotización · Atención Personalizada
              </p>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-3">
                Solicite su motor, transmisión o pieza
              </h1>
              <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
                Indíquenos los datos de su vehículo para verificar disponibilidad y compatibilidad directamente con nuestros proveedores en Canadá.
              </p>
            </div>
          </div>
        </section>

        {/* Contenido Principal */}
        <section className="py-12 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
              {/* Columna Izquierda: Canales Directos */}
              <div className="lg:col-span-5 space-y-5">
                {/* Tarjeta Principal WhatsApp */}
                <div className="bg-[#081224] text-white rounded-md p-6 sm:p-7 border border-primary/30">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent block mb-2">
                    Canal Más Rápido
                  </span>
                  <h2 className="font-heading text-2xl font-bold text-white mb-2">
                    Atención directa por WhatsApp
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed mb-5">
                    Envíenos marca, modelo, año o foto de la matrícula/VIN de su vehículo para agilizar la localización en Canadá.
                  </p>
                  <a
                    href={buildWhatsAppUrl(
                      piezaParam
                        ? `Hola Punta Canada Motors, deseo cotizar: ${piezaParam}`
                        : 'Hola Punta Canada Motors, deseo cotizar una pieza automotriz.'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2.5 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider py-3.5 px-5 rounded transition-colors"
                  >
                    <MessageCircle size={17} aria-hidden="true" />
                    <span>WhatsApp Canadá: {WHATSAPP_SHORT}</span>
                  </a>
                </div>

                {/* Directorio de Contacto Real */}
                <div className="bg-white rounded-md border border-border divide-y divide-border">
                  <div className="p-5 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <Phone size={18} className="text-accent mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          Teléfono República Dominicana
                        </p>
                        <a
                          href={`tel:${RD_PHONE_TEL}`}
                          className="font-mono text-base font-semibold text-foreground hover:text-accent transition-colors mt-0.5 inline-block"
                        >
                          {RD_PHONE_DISPLAY}
                        </a>
                      </div>
                    </div>
                    <a
                      href={`tel:${RD_PHONE_TEL}`}
                      className="text-xs font-semibold uppercase tracking-wider text-primary hover:text-accent inline-flex items-center gap-1 shrink-0"
                    >
                      Llamar
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  </div>

                  <div className="p-5 flex items-start gap-3.5">
                    <Mail size={18} className="text-accent mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Correo Electrónico Corporativo
                      </p>
                      <a
                        href={`mailto:${COMPANY_EMAIL}`}
                        className="text-sm font-semibold text-foreground hover:text-accent transition-colors break-all mt-0.5 inline-block"
                      >
                        {COMPANY_EMAIL}
                      </a>
                    </div>
                  </div>

                  <div className="p-5 flex items-start gap-3.5">
                    <MapPin size={18} className="text-accent mt-0.5 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                        Base en República Dominicana
                      </p>
                      <p className="text-sm font-medium text-foreground mt-0.5">
                        Punta Cana, República Dominicana
                      </p>
                    </div>
                  </div>

                  <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex items-start gap-3">
                      <Globe size={17} className="text-accent mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          Idiomas
                        </p>
                        <p className="text-xs font-semibold text-foreground mt-0.5">
                          Español · English · Français
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Clock size={17} className="text-accent mt-0.5 shrink-0" aria-hidden="true" />
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          Seguimiento
                        </p>
                        <p className="text-xs font-semibold text-foreground mt-0.5">
                          Correo o WhatsApp
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Columna Derecha: Formulario Técnico */}
              <div className="lg:col-span-7">
                <div className="bg-white rounded-md border border-border p-6 sm:p-8 lg:p-10">
                  <div className="border-b border-border pb-5 mb-6">
                    <h2 className="font-heading text-2xl font-bold text-foreground">
                      Formulario de Solicitud Técnica
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Los campos marcados con asterisco (*) son obligatorios para validar la pieza exacta.
                    </p>
                  </div>

                  {status === 'success' && (
                    <div
                      role="status"
                      className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-950 rounded p-4 flex items-start gap-3"
                    >
                      <CheckCircle2
                        size={20}
                        className="text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="space-y-1.5">
                        <p className="font-heading font-bold text-sm">
                          Solicitud recibida correctamente
                        </p>
                        {submittedRef && (
                          <p className="text-xs font-mono bg-white border border-emerald-200 inline-block px-2.5 py-1 rounded text-emerald-950">
                            Referencia: <strong>{submittedRef}</strong>
                          </p>
                        )}
                        <p className="text-xs text-emerald-900 leading-relaxed">
                          Nuestro equipo revisará su solicitud y le responderá por correo o WhatsApp. También enviamos una copia del resumen a su correo electrónico.
                        </p>
                      </div>
                    </div>
                  )}

                  {status === 'error' && (
                    <div
                      role="alert"
                      className="mb-6 bg-red-50 border border-red-200 text-red-950 rounded p-4 space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <AlertCircle
                          size={20}
                          className="text-accent shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-heading font-bold text-sm">
                            No se pudo completar el envío automático
                          </p>
                          <p className="text-xs text-red-900 mt-1 leading-relaxed">{errorMsg}</p>
                        </div>
                      </div>
                      {lastDraft && (
                        <div className="pt-2 flex flex-wrap gap-2.5 pl-8">
                          <a
                            href={fallbackWhatsappHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 bg-accent text-white text-xs font-semibold uppercase tracking-wider px-3.5 py-2 rounded"
                          >
                            <MessageCircle size={14} aria-hidden="true" />
                            <span>Enviar estos datos por WhatsApp</span>
                          </a>
                          <a
                            href={fallbackMailtoHref}
                            className="inline-flex items-center gap-1.5 bg-white border border-red-300 text-red-950 text-xs font-semibold uppercase tracking-wider px-3.5 py-2 rounded"
                          >
                            <Mail size={14} aria-hidden="true" />
                            <span>Enviar por Correo</span>
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <input
                      type="text"
                      name="_gotcha"
                      className="hidden"
                      tabIndex={-1}
                      autoComplete="off"
                    />

                    {/* Datos del cliente */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="pcm-field">
                        <label
                          htmlFor="nombre"
                          className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                        >
                          Nombre del cliente *
                        </label>
                        <input
                          id="nombre"
                          name="nombre"
                          type="text"
                          required
                          minLength={2}
                          autoComplete="name"
                          placeholder="Nombre y apellido o taller"
                          className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground focus:outline-none focus:border-primary transition-colors"
                        />
                        <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                          <AlertCircle size={12} aria-hidden="true" />
                          <span>Ingrese su nombre o el de su empresa.</span>
                        </p>
                      </div>

                      <div className="pcm-field">
                        <label
                          htmlFor="telefono"
                          className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                        >
                          Teléfono / WhatsApp *
                        </label>
                        <input
                          id="telefono"
                          name="telefono"
                          type="tel"
                          required
                          minLength={7}
                          autoComplete="tel"
                          placeholder="Ej. 809-555-0123"
                          className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground focus:outline-none focus:border-primary transition-colors"
                        />
                        <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                          <AlertCircle size={12} aria-hidden="true" />
                          <span>Ingrese un número telefónico válido.</span>
                        </p>
                      </div>
                    </div>

                    <div className="pcm-field">
                      <label
                        htmlFor="email"
                        className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                      >
                        Correo electrónico *
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="cliente@ejemplo.com"
                        className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground focus:outline-none focus:border-primary transition-colors"
                      />
                      <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                        <AlertCircle size={12} aria-hidden="true" />
                        <span>Ingrese un correo con formato nombre@dominio.com.</span>
                      </p>
                    </div>

                    {/* Datos del vehículo y pieza */}
                    <div className="pt-2 border-t border-border">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground mb-4">
                        Datos del Vehículo y Componente
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                        <div className="pcm-field">
                          <label
                            htmlFor="tipo_pieza"
                            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                          >
                            Tipo de pieza solicitada *
                          </label>
                          <select
                            id="tipo_pieza"
                            name="tipo_pieza"
                            required
                            value={selectedTipo}
                            onChange={(e) => setSelectedTipo(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground focus:outline-none focus:border-primary transition-colors"
                          >
                            <option value="" disabled>
                              Seleccione el componente
                            </option>
                            {TIPOS_PIEZA.map((tipo) => (
                              <option key={tipo} value={tipo}>
                                {tipo}
                              </option>
                            ))}
                          </select>
                          <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                            <AlertCircle size={12} aria-hidden="true" />
                            <span>Seleccione el tipo de pieza requerida.</span>
                          </p>
                        </div>

                        <div className="pcm-field">
                          <label
                            htmlFor="marca"
                            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                          >
                            Marca del vehículo *
                          </label>
                          <select
                            id="marca"
                            name="marca"
                            required
                            value={selectedMarca}
                            onChange={(e) => setSelectedMarca(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground focus:outline-none focus:border-primary transition-colors"
                          >
                            <option value="" disabled>
                              Seleccione la marca
                            </option>
                            {MARCAS.map((marca) => (
                              <option key={marca} value={marca}>
                                {marca}
                              </option>
                            ))}
                          </select>
                          <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                            <AlertCircle size={12} aria-hidden="true" />
                            <span>Seleccione la marca del vehículo.</span>
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2 pcm-field">
                          <label
                            htmlFor="modelo"
                            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                          >
                            Modelo del vehículo *
                          </label>
                          <input
                            id="modelo"
                            name="modelo"
                            type="text"
                            required
                            placeholder="Ej. F-150, CR-V, Camry, Serie 3, Grand Cherokee"
                            className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground focus:outline-none focus:border-primary transition-colors"
                          />
                          <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                            <AlertCircle size={12} aria-hidden="true" />
                            <span>Indique el modelo del vehículo.</span>
                          </p>
                        </div>

                        <div className="pcm-field">
                          <label
                            htmlFor="anio"
                            className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                          >
                            Año *
                          </label>
                          <input
                            id="anio"
                            name="anio"
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]{4}"
                            maxLength={4}
                            required
                            placeholder="Ej. 2019"
                            className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground font-mono focus:outline-none focus:border-primary transition-colors"
                          />
                          <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                            <AlertCircle size={12} aria-hidden="true" />
                            <span>Año de 4 dígitos (ej. 2019).</span>
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pcm-field">
                      <label
                        htmlFor="mensaje"
                        className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground mb-1.5"
                      >
                        Descripción de la solicitud *
                      </label>
                      <span id="mensaje-hint" className="block text-xs text-muted-foreground mb-1.5">
                        Incluya cilindrada (ej. 2.4L, 3.5L V6), tracción (4x2 / 4x4), número de chasis/VIN o cualquier detalle relevante.
                      </span>
                      <textarea
                        id="mensaje"
                        name="mensaje"
                        rows={4}
                        required
                        minLength={5}
                        aria-describedby="mensaje-hint"
                        value={mensaje}
                        onChange={(e) => setMensaje(e.target.value)}
                        placeholder="Describa la pieza que necesita..."
                        className="w-full px-3.5 py-2.5 text-sm bg-secondary/60 border border-border rounded text-foreground focus:outline-none focus:border-primary transition-colors resize-y"
                      />
                      <p className="field-error items-center gap-1 text-xs text-accent mt-1">
                        <AlertCircle size={12} aria-hidden="true" />
                        <span>Describa brevemente la pieza requerida.</span>
                      </p>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <button
                        type="submit"
                        disabled={status === 'sending'}
                        className="inline-flex items-center justify-center gap-2.5 bg-accent hover:bg-accent/90 disabled:opacity-60 text-white text-xs font-semibold uppercase tracking-wider px-8 py-4 rounded transition-colors cursor-pointer"
                      >
                        <Send size={15} aria-hidden="true" />
                        <span>
                          {status === 'sending' ? 'Procesando solicitud...' : 'Enviar Solicitud'}
                        </span>
                      </button>
                      <span className="text-xs text-muted-foreground">
                        Atención directa desde Canadá y Punta Cana.
                      </span>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
