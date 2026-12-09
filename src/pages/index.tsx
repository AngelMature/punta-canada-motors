import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, ChevronDown, MessageCircle, Phone } from 'lucide-react';
import { home } from 'virtual:content';
import {
  COMPANY_EMAIL,
  RD_PHONE_SHORT,
  RD_PHONE_TEL,
  SITE_URL,
  WHATSAPP_SHORT,
  buildWhatsAppUrl,
} from '@/lib/site-config';

const siteUrl = SITE_URL;

const processSteps = [
  {
    num: '1',
    title: 'Nos dices qué carro tienes y qué necesitas',
    detail:
      'Mándanos marca, modelo, año y la pieza por WhatsApp o por el formulario. Si tienes foto de la matrícula o el chasis, mejor.',
  },
  {
    num: '2',
    title: 'La buscamos directo en Canadá',
    detail:
      'Revisamos en nuestra red de suplidores y desarmaderos en Canadá hasta dar con la pieza exacta que le cae a tu vehículo.',
  },
  {
    num: '3',
    title: 'La chequeamos antes de montarla al contenedor',
    detail:
      'Se revisa físicamente su estado y se confirma que coincida con el motor o la versión de tu carro antes de empacarla.',
  },
  {
    num: '4',
    title: 'La traemos por barco hasta Punta Cana',
    detail:
      'Nos encargamos del embarque marítimo y aduana. La recoges en Punta Cana o coordinamos el envío a donde estés en el país.',
  },
];

const trustPoints = [
  {
    title: 'Compramos directo en Canadá',
    description:
      'No pasamos por tres manos antes de llegar a ti. Tratamos directo con suplidores establecidos en Canadá y sabemos de qué vehículo sale cada pieza.',
  },
  {
    title: 'Si no está en el catálogo, te la buscamos',
    description:
      'El catálogo muestra lo que tenemos en inventario ahora mismo, pero si necesitas un motor, transmisión o diferencial específico, lo localizamos por encargo.',
  },
  {
    title: 'Te ayudamos a confirmar que sí le cae',
    description:
      'Trabajamos con mecánicos, talleres y dueños de vehículos para revisar cilindraje, año y versión antes de traer nada.',
  },
  {
    title: 'Hablamos claro y en tu idioma',
    description:
      'Atención directa por WhatsApp o teléfono en español, inglés o francés, con gente nuestra tanto en Canadá como en Punta Cana.',
  },
];

const faqs = [
  {
    q: '¿Cuánto tarda en llegar una pieza por encargo desde Canadá?',
    a: 'Los envíos salen en contenedor marítimo desde Canadá hacia República Dominicana. El tiempo estimado es de [COMPLETAR: tiempo de entrega]. Si la pieza ya está en el catálogo local, la entrega es inmediata.',
  },
  {
    q: '¿Qué datos necesito enviar para cotizar un motor o transmisión?',
    a: 'Con marca, modelo, año y cilindraje del motor (por ejemplo, 2.4L o 3.5L V6) ya podemos empezar. Si nos pasas el número de chasis (VIN) o una foto de la matrícula, confirmamos la compatibilidad exacta más rápido.',
  },
  {
    q: '¿Hacen envíos fuera de Punta Cana?',
    a: 'Sí. Tenemos base en Punta Cana, pero coordinamos envíos hacia Santo Domingo, Santiago, La Romana, Higüey y el resto del país. [COMPLETAR: condiciones de envío nacional].',
  },
  {
    q: '¿Las piezas tienen garantía?',
    a: 'Cada pieza se revisa físicamente en Canadá antes de enviarla. [COMPLETAR: política de garantía y condiciones].',
  },
  {
    q: '¿Cómo se reserva o se paga una pieza?',
    a: '[COMPLETAR: forma de pago y porcentaje de reserva]. Escríbenos por WhatsApp con el código de la pieza y te damos el detalle completo.',
  },
];

export default function HomePage() {
  return (
    <>
      <Helmet>
        <title>Punta Canada Motors | Importación de Motores y Transmisiones desde Canadá a RD</title>
        <meta
          name="description"
          content="Importación directa de motores, transmisiones y piezas automotrices desde Canadá hacia Punta Cana y toda República Dominicana. Atención personalizada para talleres y conductores."
        />
        <link rel="canonical" href={`${siteUrl}/`} />
        <meta
          property="og:title"
          content="Punta Canada Motors | Motores y Transmisiones Importados desde Canadá"
        />
        <meta
          property="og:description"
          content="Te conseguimos el motor, la transmisión o la pieza en Canadá, la revisamos y te la traemos a Punta Cana y toda República Dominicana."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${siteUrl}/`} />
        <meta property="og:image" content={`${siteUrl}/images/hero-engine-studio.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">
          {JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'AutoPartsStore',
            '@id': `${siteUrl}/#organization`,
            name: 'Punta Canada Motors',
            url: `${siteUrl}/`,
            logo: `${siteUrl}/images/logo-pcm.jpg`,
            image: `${siteUrl}/images/hero-engine-studio.jpg`,
            email: COMPANY_EMAIL,
            telephone: '+1-809-885-3685',
            address: {
              '@type': 'PostalAddress',
              addressLocality: 'Punta Cana',
              addressCountry: 'DO',
            },
            areaServed: 'DO',
            availableLanguage: ['es', 'en', 'fr'],
            description:
              'Importación directa de motores, transmisiones y piezas mecánicas automotrices desde Canadá hacia República Dominicana.',
          }).replace(/</g, '\\u003c')}
        </script>
      </Helmet>

      <main className="pt-[82px] sm:pt-[90px] lg:pt-[130px]">
        {/* ── 1. HERO PRINCIPAL ── */}
        <section className="bg-petroleum text-white border-b border-white/10">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Columna Izquierda */}
              <div className="lg:col-span-7">
                <p className="text-sm font-medium text-slate-300 mb-5">
                  Canadá · Punta Cana, República Dominicana
                </p>

                <h1 className="font-heading text-4xl sm:text-5xl lg:text-[3.35rem] font-bold text-white leading-[1.06] tracking-tight mb-6">
                  Te conseguimos el motor o la transmisión en{' '}
                  <span className="text-white underline decoration-accent decoration-2 underline-offset-8">
                    Canadá
                  </span>{' '}
                  y te lo traemos a Punta Cana.
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl mb-8">
                  Compramos piezas usadas directo en Canadá, las revisamos antes de embarcar y las traemos por contenedor para talleres, mecánicos y dueños de vehículos en todo el país.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-10">
                  <Link
                    to="/catalogo"
                    className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-sm font-semibold px-6 py-3.5 rounded transition-colors"
                  >
                    <span>Ver piezas disponibles</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/contacto"
                    className="inline-flex items-center justify-center gap-2 bg-white/[0.06] hover:bg-white hover:text-primary border border-white/20 text-white text-sm font-semibold px-6 py-3.5 rounded transition-colors"
                  >
                    <span>Pedir una cotización</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </div>

                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-6 border-t border-white/10 text-sm">
                  <div>
                    <dt className="text-xs text-slate-400">Origen</dt>
                    <dd className="font-medium text-white mt-0.5">Suplidores en Canadá</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Base en RD</dt>
                    <dd className="font-medium text-white mt-0.5">Punta Cana</dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-xs text-slate-400">Idiomas</dt>
                    <dd className="font-medium text-white mt-0.5">Español, inglés y francés</dd>
                  </div>
                </dl>
              </div>

              {/* Columna Derecha — Foto limpia sin degradado ni capas decorativas */}
              <div className="lg:col-span-5">
                <div className="rounded-md overflow-hidden border border-white/15 bg-[#0B1526]">
                  <div className="aspect-[4/4] sm:aspect-[5/4] lg:aspect-[4/4] overflow-hidden">
                    <img
                      src="/images/hero-engine-studio.jpg"
                      alt="Motor automotriz V6 inspeccionado sobre soporte de taller en Canadá"
                      fetchPriority="high"
                      width={900}
                      height={900}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                  <div className="px-4 py-3.5 bg-[#050B14] border-t border-white/10 flex items-center justify-between gap-4">
                    <p className="text-sm text-slate-200 leading-snug">
                      Motores completos, transmisiones y piezas mecánicas
                    </p>
                    <a
                      href={buildWhatsAppUrl('Hola, quisiera cotizar un motor o transmisión importado desde Canadá.')}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Consultar disponibilidad por WhatsApp"
                      className="shrink-0 inline-flex items-center gap-1.5 bg-accent hover:bg-accent/90 text-white text-xs font-semibold px-3.5 py-2 rounded transition-colors"
                    >
                      <MessageCircle size={14} aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Marcas frecuentes */}
          <div className="border-t border-white/[0.08] bg-[#040913]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center gap-2.5 md:gap-6">
              <span className="text-xs font-medium text-slate-400 shrink-0">
                Marcas que más traemos:
              </span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-300">
                {home.brands.items.map((brand, idx) => (
                  <span key={brand.id} className="inline-flex items-center gap-4">
                    <Link
                      to={`/catalogo?marca=${encodeURIComponent(brand.name)}`}
                      className="hover:text-white transition-colors"
                    >
                      {brand.name}
                    </Link>
                    {idx < home.brands.items.length - 1 && (
                      <span className="text-white/15" aria-hidden="true">·</span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. QUIÉNES SOMOS (TEXTO A UN LADO Y BLOQUE GRANDE AL OTRO) ── */}
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-5">
                <p className="text-sm font-semibold text-accent mb-2">Quiénes somos</p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground leading-snug mb-4">
                  Piezas traídas directo de Canadá, sin darle tantas vueltas
                </h2>
                <p className="text-muted-foreground text-base leading-relaxed mb-6">
                  Punta Canada Motors nació para resolver un problema común aquí: conseguir un motor o una transmisión buena sin tener que adivinar de dónde salió. Compramos allá, chequeamos cada pieza y la mandamos directo para República Dominicana.
                </p>

                <ul className="space-y-3 text-sm text-foreground/90 border-t border-border pt-5 mb-7">
                  <li>— Compra directa a desarmaderos y suplidores establecidos en Canadá.</li>
                  <li>— Revisión física de cada motor o transmisión antes de montar al contenedor.</li>
                  <li>— Atención directa en español, inglés y francés desde Canadá y Punta Cana.</li>
                </ul>

                <div className="flex flex-wrap items-center gap-5 text-sm">
                  <Link
                    to="/nosotros"
                    className="inline-flex items-center gap-1.5 font-semibold text-primary hover:text-accent transition-colors"
                  >
                    <span>Conocer más sobre nosotros</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <span className="text-border" aria-hidden="true">|</span>
                  <a
                    href={`tel:${RD_PHONE_TEL}`}
                    className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Phone size={14} className="text-accent" aria-hidden="true" />
                    <span>RD: {RD_PHONE_SHORT}</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-4">
                <div className="sm:col-span-8 rounded-md overflow-hidden border border-border bg-primary">
                  <img
                    src="/images/warehouse-canada.jpg"
                    alt="Almacén en Canadá con motores y transmisiones organizados sobre paletas para exportación"
                    loading="lazy"
                    width={960}
                    height={720}
                    className="w-full h-72 sm:h-[360px] object-cover"
                  />
                </div>
                <div className="sm:col-span-4 rounded-md overflow-hidden border border-border bg-primary flex flex-col">
                  <img
                    src="/images/engine-bay-honda.jpg"
                    alt="Compartimento de motor Honda i-VTEC en buen estado de conservación"
                    loading="lazy"
                    width={480}
                    height={360}
                    className="w-full h-48 sm:flex-1 object-cover"
                  />
                  <div className="bg-primary text-slate-200 px-3.5 py-2.5 text-xs">
                    Revisados en origen antes del embarque
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. QUÉ TRAEMOS (LÍNEAS DE CATÁLOGO) ── */}
        <section className="py-16 lg:py-24 bg-secondary border-y border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="max-w-xl">
                <h2 className="font-heading text-3xl sm:text-[2.25rem] font-bold text-foreground leading-tight">
                  Qué tipo de piezas traemos
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base mt-2">
                  Desde motores completos y cajas hasta faros, computadoras y tren delantero.
                </p>
              </div>
              <Link
                to="/catalogo"
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white text-sm font-semibold px-5 py-2.5 rounded transition-colors self-start md:self-auto"
              >
                <span>Ver catálogo completo</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {/* Fila superior asimétrica */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-5">
              <Link
                to="/catalogo?categoria=motores"
                className="group lg:col-span-7 bg-[#091324] text-white rounded-md overflow-hidden border border-primary/20 grid grid-cols-1 sm:grid-cols-12 items-stretch hover:border-accent/60 transition-colors"
              >
                <div className="sm:col-span-6 relative min-h-[230px] overflow-hidden bg-black">
                  <img
                    src="/images/cat-motores-americanos.jpg"
                    alt="Motor americano V8 sobre soporte de taller"
                    loading="lazy"
                    width={720}
                    height={720}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:col-span-6 p-6 sm:p-7 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-medium text-accent block mb-1.5">
                      Americanos, japoneses, europeos y coreanos
                    </span>
                    <h3 className="font-heading text-2xl font-bold text-white mb-2.5">
                      Motores completos
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed mb-4">
                      Motores usados traídos de Canadá para Honda, Toyota, Hyundai, Kia, Ford, Nissan y más.
                    </p>
                    <ul className="space-y-1 text-xs text-slate-400">
                      <li>· Código de referencia en cada unidad</li>
                      <li>· Cilindraje y año del vehículo donante</li>
                      <li>· Consulta rápida por WhatsApp</li>
                    </ul>
                  </div>
                  <span className="mt-5 pt-3.5 border-t border-white/10 inline-flex items-center justify-between text-xs font-semibold text-white group-hover:text-accent transition-colors">
                    <span>Ver motores</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </Link>

              <Link
                to="/catalogo?categoria=transmisiones"
                className="group lg:col-span-5 bg-graphite text-white rounded-md overflow-hidden border border-primary/20 flex flex-col justify-between hover:border-accent/60 transition-colors"
              >
                <div className="relative h-52 overflow-hidden bg-black">
                  <img
                    src="/images/cat-transmisiones.jpg"
                    alt="Transmisión automática automotriz en banco de inspección"
                    loading="lazy"
                    width={720}
                    height={480}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-medium text-slate-400 block mb-1">
                      Automáticas, CVT y mecánicas
                    </span>
                    <h3 className="font-heading text-xl font-bold text-white mb-2">
                      Transmisiones completas
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Cajas automáticas, CVT y manuales con los datos del carro de donde salieron.
                    </p>
                  </div>
                  <span className="mt-5 pt-3.5 border-t border-white/10 inline-flex items-center justify-between text-xs font-semibold text-white group-hover:text-accent transition-colors">
                    <span>Ver transmisiones</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </div>

            {/* Fila inferior */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <Link
                to="/catalogo?categoria=tren-motriz"
                className="group bg-white rounded-md overflow-hidden border border-border hover:border-primary/40 transition-colors flex flex-col"
              >
                <div className="h-44 overflow-hidden bg-[#101622]">
                  <img
                    src="/images/cat-otras-piezas.jpg"
                    alt="Conjunto de piezas de suspensión, frenos y dirección automotriz"
                    loading="lazy"
                    width={640}
                    height={480}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading text-lg font-bold text-foreground mb-1.5 group-hover:text-accent transition-colors">
                      Tren motriz y dirección
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Puntas de eje, cardanes, cremalleras, amortiguadores, diferenciales y muelles.
                    </p>
                  </div>
                  <span className="mt-4 pt-3 border-t border-border inline-flex items-center justify-between text-xs font-semibold text-primary group-hover:text-accent transition-colors">
                    <span>Ver piezas</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </span>
                </div>
              </Link>

              <Link
                to="/catalogo?categoria=electronica-arranque"
                className="group bg-white rounded-md border border-border hover:border-primary/40 transition-colors p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-medium text-accent block mb-2">Electrónica y arranque</span>
                  <h3 className="font-heading text-lg font-bold text-foreground mb-2 group-hover:text-accent transition-colors">
                    Computadoras, ABS, alternadores y arranques
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    ECM, módulos ABS, bobinas de encendido, motores de arranque, alternadores y radios de fábrica con su referencia exacta.
                  </p>
                </div>
                <span className="mt-5 pt-3 border-t border-border inline-flex items-center justify-between text-xs font-semibold text-primary group-hover:text-accent transition-colors">
                  <span>Ver electrónica</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </Link>

              <Link
                to="/catalogo?categoria=carroceria-iluminacion"
                className="group bg-white rounded-md border border-border hover:border-primary/40 transition-colors p-6 flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-medium text-accent block mb-2">Carrocería e iluminación</span>
                  <h3 className="font-heading text-lg font-bold text-foreground mb-2 group-hover:text-accent transition-colors">
                    Faros, micas, espejos y puertas
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Faros delanteros, luces traseras, retrovisores, puertas y compuertas para sedanes, SUVs y camionetas.
                  </p>
                </div>
                <span className="mt-5 pt-3 border-t border-border inline-flex items-center justify-between text-xs font-semibold text-primary group-hover:text-accent transition-colors">
                  <span>Ver carrocería</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* ── 4. CÓMO TRABAJAMOS (FOTO + LISTA SIMPLE SIN ÍCONOS) ── */}
        <section className="py-16 lg:py-24 bg-petroleum text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-6">
                <p className="text-sm font-medium text-accent mb-2">Cómo funciona el proceso</p>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white leading-snug mb-4">
                  De Canadá al contenedor y de ahí a tu taller
                </h2>
                <p className="text-slate-300 text-base leading-relaxed mb-6">
                  Manejamos el proceso completo: conseguimos la pieza allá, la revisamos, la montamos en el contenedor y nos encargamos de la aduana hasta Punta Cana.
                </p>
                <div className="rounded-md overflow-hidden border border-white/15 bg-black">
                  <img
                    src="/images/port-export.jpg"
                    alt="Patio portuario de exportación marítima con contenedores de motores y transmisiones"
                    loading="lazy"
                    width={1100}
                    height={750}
                    className="w-full h-64 sm:h-80 object-cover"
                  />
                  <div className="px-4 py-3 bg-[#040913] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span>Envío por contenedor marítimo desde Canadá</span>
                    <span className="text-slate-300">Entrega en Punta Cana y envíos a todo RD</span>
                  </div>
                </div>
              </div>

              <ol className="lg:col-span-6 divide-y divide-white/15 border-t border-white/15 lg:mt-4">
                {processSteps.map((step) => (
                  <li key={step.num} className="py-6 first:pt-6 flex gap-5">
                    <span className="font-heading text-lg font-bold text-accent shrink-0 w-6">
                      {step.num}.
                    </span>
                    <div>
                      <h3 className="font-heading text-lg font-semibold text-white mb-1.5">
                        {step.title}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ── 5. POR QUÉ COMPRAR CON NOSOTROS (LISTA LIMPIA SIN CAJAS NI ÍCONOS) ── */}
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-2">
                Por qué nos eligen mecánicos y dueños de carros
              </h2>
              <p className="text-muted-foreground text-base">
                Sin rodeos: piezas revisadas, trato directo y confirmación antes de enviar.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 border-t border-border pt-8">
              {trustPoints.map((point) => (
                <div key={point.title}>
                  <h3 className="font-heading text-lg font-bold text-foreground mb-1.5">
                    {point.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {point.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 6. PREGUNTAS FRECUENTES (ACORDEÓN) ── */}
        <section className="py-16 lg:py-20 bg-secondary border-t border-border">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-8">
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-2">
                Preguntas frecuentes
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Lo que más nos preguntan antes de pedir un motor, transmisión o repuesto.
              </p>
            </div>

            <div className="bg-white rounded-md border border-border divide-y divide-border">
              {faqs.map((item) => (
                <details key={item.q} className="group">
                  <summary className="px-5 py-4 cursor-pointer list-none flex items-center justify-between gap-4 text-left hover:bg-secondary/50 transition-colors">
                    <span className="font-heading text-sm sm:text-base font-semibold text-foreground">
                      {item.q}
                    </span>
                    <ChevronDown
                      size={17}
                      className="text-muted-foreground shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed">
                    {item.a}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── 7. CIERRE / CONTACTO DIRECTO ── */}
        <section className="bg-white border-t border-border py-14 lg:py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-[#081224] text-white rounded-md border border-primary/30 p-8 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-xl">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white mb-2">
                  ¿Buscas un motor, transmisión o pieza específica?
                </h2>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                  Mándanos marca, modelo y año de tu vehículo. Revisamos disponibilidad en Canadá y te respondemos por WhatsApp o correo.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <Link
                  to="/contacto"
                  className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-sm font-semibold px-6 py-3.5 rounded transition-colors"
                >
                  <span>Solicitar pieza</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a
                  href={buildWhatsAppUrl('Hola, necesito cotizar una pieza importada desde Canadá.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 border border-white/25 hover:bg-white hover:text-primary text-white text-sm font-semibold px-6 py-3.5 rounded transition-colors"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>WhatsApp {WHATSAPP_SHORT}</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
