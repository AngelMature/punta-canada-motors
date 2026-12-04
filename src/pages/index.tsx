import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  MessageCircle,
  Phone,
  ShieldCheck,
  Search,
  Compass,
  Headphones,
  Check,
  Ship,
  MapPin,
  Wrench,
  Cpu,
  Lightbulb,
} from 'lucide-react';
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

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const processSteps = [
  {
    num: '01',
    title: 'Solicitud técnica',
    detail:
      'Recibimos los datos de marca, modelo, año y componente requerido por formulario o WhatsApp.',
  },
  {
    num: '02',
    title: 'Búsqueda y selección en Canadá',
    detail:
      'Localizamos la unidad adecuada directamente en nuestra red de proveedores y desarmaderos establecidos en Canadá.',
  },
  {
    num: '03',
    title: 'Verificación de estado y compatibilidad',
    detail:
      'Inspeccionamos físicamente la pieza y validamos su correspondencia con las especificaciones de su vehículo.',
  },
  {
    num: '04',
    title: 'Importación marítima y entrega',
    detail:
      'Coordinamos el embarque por contenedor, trámites aduanales y entrega en Punta Cana o envío en República Dominicana.',
  },
];

const trustPillars = [
  {
    icon: Ship,
    code: 'CA → DO',
    title: 'Importación directa desde Canadá',
    description:
      'Compramos en origen a proveedores canadienses establecidos, evitando cadenas de intermediarios y cuidando la procedencia de cada unidad.',
  },
  {
    icon: Search,
    code: 'BÚSQUEDA',
    title: 'Localización de piezas específicas',
    description:
      'Si el motor, transmisión o diferencial no figura en nuestro listado referencial, gestionamos su búsqueda puntual en el mercado canadiense.',
  },
  {
    icon: Compass,
    code: 'TÉCNICO',
    title: 'Asesoramiento de compatibilidad',
    description:
      'Orientamos a talleres, mecánicos y propietarios para confirmar cilindrada, generación y aplicación antes de despachar la pieza.',
  },
  {
    icon: Headphones,
    code: 'TRILINGÜE',
    title: 'Atención personalizada sin barreras',
    description:
      'Comunicación directa con nuestro equipo en Español, English y Français, con presencia operativa en Canadá y Punta Cana.',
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
          content="Especialistas en localización, inspección e importación de motores, transmisiones y piezas mecánicas desde Canadá hacia República Dominicana."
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
        {/* ── 1. HERO EDITORIAL AUTOMOTRIZ ── */}
        <section className="relative bg-petroleum bg-tech-grid text-white overflow-hidden border-b border-white/10">
          <div
            className="absolute -top-40 right-0 w-[520px] h-[520px] rounded-full bg-accent/10 blur-[130px] pointer-events-none"
            aria-hidden="true"
          />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Columna Editorial Izquierda */}
              <motion.div
                initial="hidden"
                animate="visible"
                variants={stagger}
                className="lg:col-span-7"
              >
                <motion.div
                  variants={fadeUp}
                  className="inline-flex flex-wrap items-center gap-2.5 border border-white/15 bg-white/[0.04] px-3.5 py-1.5 rounded mb-7"
                >
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-white">
                    CA · Canadá
                  </span>
                  <span className="w-5 h-[1px] bg-accent" aria-hidden="true" />
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-slate-300">
                    DO · República Dominicana
                  </span>
                </motion.div>

                <motion.h1
                  variants={fadeUp}
                  className="font-heading text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white leading-[1.05] tracking-tight mb-6"
                >
                  Motores y transmisiones importados directamente desde{' '}
                  <span className="text-white underline decoration-accent decoration-2 underline-offset-8">
                    Canadá
                  </span>
                  .
                </motion.h1>

                <motion.p
                  variants={fadeUp}
                  className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl mb-9"
                >
                  Abastecemos talleres, flotillas y propietarios en Punta Cana y toda la República Dominicana con unidades mecánicas seleccionadas e inspeccionadas en origen canadiense y despachadas por vía marítima.
                </motion.p>

                <motion.div
                  variants={fadeUp}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 mb-12"
                >
                  <Link
                    to="/catalogo"
                    className="inline-flex items-center justify-center gap-2.5 bg-accent hover:bg-accent/90 text-white text-xs sm:text-sm font-semibold uppercase tracking-wider px-7 py-4 rounded transition-all"
                  >
                    <span>Explorar Catálogo</span>
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                  <Link
                    to="/contacto"
                    className="inline-flex items-center justify-center gap-2.5 bg-white/[0.06] hover:bg-white hover:text-primary border border-white/20 text-white text-xs sm:text-sm font-semibold uppercase tracking-wider px-7 py-4 rounded transition-all"
                  >
                    <span>Solicitar Cotización</span>
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </Link>
                </motion.div>

                {/* Ficha técnica resumida */}
                <motion.dl
                  variants={fadeUp}
                  className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-7 border-t border-white/10"
                >
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                      Procedencia
                    </dt>
                    <dd className="font-heading text-sm sm:text-base font-semibold text-white mt-1">
                      Proveedores en Canadá
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                      Operación Local
                    </dt>
                    <dd className="font-heading text-sm sm:text-base font-semibold text-white mt-1">
                      Punta Cana, Rep. Dom.
                    </dd>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-400">
                      Atención Directa
                    </dt>
                    <dd className="font-heading text-sm sm:text-base font-semibold text-white mt-1">
                      Español · English · Français
                    </dd>
                  </div>
                </motion.dl>
              </motion.div>

              {/* Columna Derecha — Escaparate de Estudio */}
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className="lg:col-span-5"
              >
                <div className="relative rounded-md overflow-hidden border border-white/15 bg-[#0B1526] shadow-2xl">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-[#050B14] border-b border-white/10 font-mono text-[11px] text-slate-400">
                    <span>UNIDAD MECÁNICA · INSPECCIÓN EN ORIGEN</span>
                    <span className="text-accent font-semibold">PCM // CA</span>
                  </div>

                  <div className="relative aspect-[4/4] sm:aspect-[5/4] lg:aspect-[4/4] overflow-hidden">
                    <img
                      src="/images/hero-engine-studio.jpg"
                      alt="Motor automotriz V6 inspeccionado sobre soporte de taller en Canadá"
                      fetchPriority="high"
                      width={900}
                      height={900}
                      className="w-full h-full object-cover object-center"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#050B14] via-transparent to-transparent"
                      aria-hidden="true"
                    />

                    <div className="absolute bottom-0 inset-x-0 p-5 flex items-end justify-between gap-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent mb-1">
                          Especialidad Principal
                        </p>
                        <p className="font-heading text-lg font-bold text-white leading-snug">
                          Motores completos, cajas automáticas y tren motriz
                        </p>
                      </div>
                      <a
                        href={buildWhatsAppUrl('Hola, quisiera cotizar un motor o transmisión importado desde Canadá.')}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Consultar disponibilidad por WhatsApp"
                        className="shrink-0 inline-flex items-center gap-1.5 bg-accent hover:bg-accent/90 text-white text-xs font-semibold px-3.5 py-2.5 rounded transition-colors"
                      >
                        <MessageCircle size={15} aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          {/* Cinta arquitectónica de marcas trabajadas */}
          <div className="border-t border-white/[0.08] bg-[#040913]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row md:items-center gap-3 md:gap-8">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400 shrink-0">
                Marcas frecuentes:
              </span>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-medium text-slate-300">
                {home.brands.items.map((brand, idx) => (
                  <span key={brand.id} className="inline-flex items-center gap-5">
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

        {/* ── 2. PRESENTACIÓN CORPORATIVA (COMPOSICIÓN EDITORIAL 2 COLUMNAS) ── */}
        <section className="py-20 lg:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              {/* Composición fotográfica asimétrica */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-60px' }}
                variants={fadeUp}
                className="lg:col-span-6 relative"
              >
                <div className="rounded overflow-hidden border border-border bg-primary">
                  <img
                    src="/images/warehouse-canada.jpg"
                    alt="Almacén en Canadá con motores y transmisiones organizados sobre paletas para exportación"
                    loading="lazy"
                    width={960}
                    height={720}
                    className="w-full h-72 sm:h-96 object-cover"
                  />
                </div>

                {/* Fotografía secundaria superpuesta en escritorio, integrada en móvil */}
                <div className="mt-4 sm:mt-0 sm:w-64 sm:absolute sm:-bottom-8 sm:-right-6 rounded overflow-hidden border-4 border-white shadow-lg bg-primary">
                  <img
                    src="/images/engine-bay-honda.jpg"
                    alt="Compartimento de motor Honda i-VTEC en óptimo estado de conservación"
                    loading="lazy"
                    width={480}
                    height={360}
                    className="w-full h-40 object-cover"
                  />
                  <div className="bg-primary text-white px-3.5 py-2 font-mono text-[10px] uppercase tracking-wider">
                    Selección verificada en origen
                  </div>
                </div>
              </motion.div>

              {/* Texto y pilares editoriales */}
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-60px' }}
                variants={stagger}
                className="lg:col-span-6 lg:pl-4"
              >
                <motion.p
                  variants={fadeUp}
                  className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-3"
                >
                  01 // Quiénes Somos
                </motion.p>
                <motion.h2
                  variants={fadeUp}
                  className="font-heading text-3xl sm:text-4xl font-bold text-foreground leading-tight mb-5"
                >
                  Un puente directo entre el inventario automotriz de Canadá y su taller en República Dominicana
                </motion.h2>
                <motion.p
                  variants={fadeUp}
                  className="text-muted-foreground text-base leading-relaxed mb-8"
                >
                  Punta Canada Motors conecta el mercado de autopartes canadiense con conductores y centros de servicio en Punta Cana y todo el país. Seleccionamos motores, transmisiones y conjuntos mecánicos en buen estado para marcas americanas, japonesas, europeas y coreanas.
                </motion.p>

                <motion.div variants={fadeUp} className="divide-y divide-border border-y border-border mb-8">
                  {[
                    'Compra directa a desarmaderos y proveedores establecidos en Canadá.',
                    'Verificación física de cada motor o transmisión antes de consolidar el envío.',
                    'Asesoría trilingüe (Español, English, Français) y coordinación hasta República Dominicana.',
                  ].map((point) => (
                    <div key={point} className="py-3.5 flex items-start gap-3">
                      <Check size={17} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="text-sm font-medium text-foreground/90">{point}</span>
                    </div>
                  ))}
                </motion.div>

                <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-5">
                  <Link
                    to="/nosotros"
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary hover:text-accent transition-colors"
                  >
                    <span>Conocer nuestra historia</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <span className="text-border" aria-hidden="true">|</span>
                  <a
                    href={`tel:${RD_PHONE_TEL}`}
                    className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Phone size={14} className="text-accent" aria-hidden="true" />
                    <span>RD: {RD_PHONE_SHORT}</span>
                  </a>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── 3. ESPECIALIDADES AUTOMOTRICES (COMPOSICIÓN ASIMÉTRICA BENTO / EDITORIAL) ── */}
        <section className="py-20 lg:py-28 bg-secondary bg-light-grid border-y border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2.5">
                  02 // Líneas de Especialidad
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground">
                  Motores, transmisiones y conjuntos mecánicos
                </h2>
              </div>
              <Link
                to="/catalogo"
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-white text-xs font-semibold uppercase tracking-wider px-5 py-3 rounded transition-colors self-start md:self-auto"
              >
                <span>Abrir catálogo completo</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {/* Fila Superior Asimétrica: 7 columnas + 5 columnas */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
              {/* Bloque Destacado: Motores Americanos */}
              <Link
                to="/catalogo?categoria=motores"
                className="group lg:col-span-7 bg-[#091324] text-white rounded-md overflow-hidden border border-primary/20 grid grid-cols-1 sm:grid-cols-12 items-stretch hover:border-accent/60 transition-all"
              >
                <div className="sm:col-span-6 relative min-h-[240px] overflow-hidden bg-black">
                  <img
                    src="/images/cat-motores-americanos.jpg"
                    alt="Motor americano V8 sobre soporte de taller"
                    loading="lazy"
                    width={720}
                    height={720}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="sm:col-span-6 p-7 flex flex-col justify-between">
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent block mb-2">
                      Americanos · Asiáticos · Europeos
                    </span>
                    <h3 className="font-heading text-2xl font-bold text-white mb-3">
                      Motores Completos
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed mb-5">
                      Motores ensamblados importados de Canadá para Honda, Toyota, Hyundai, Kia, Ford, Nissan y más marcas.
                    </p>
                    <ul className="space-y-1.5 text-xs font-mono text-slate-400">
                      <li>· Referencia PRG en cada unidad</li>
                      <li>· Cilindrada y especificaciones</li>
                      <li>· Consulta directa por WhatsApp</li>
                    </ul>
                  </div>
                  <span className="mt-6 pt-4 border-t border-white/10 inline-flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-white group-hover:text-accent transition-colors">
                    <span>Ver motores</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </Link>

              {/* Bloque Destacado Lateral: Transmisiones */}
              <Link
                to="/catalogo?categoria=transmisiones"
                className="group lg:col-span-5 bg-graphite text-white rounded-md overflow-hidden border border-primary/20 flex flex-col justify-between hover:border-accent/60 transition-all"
              >
                <div className="relative h-56 overflow-hidden bg-black">
                  <img
                    src="/images/cat-transmisiones.jpg"
                    alt="Transmisión automática automotriz en banco de inspección"
                    loading="lazy"
                    width={720}
                    height={480}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3.5 left-3.5 bg-black/75 backdrop-blur-xs border border-white/15 font-mono text-[10px] uppercase tracking-widest text-slate-200 px-2.5 py-1 rounded">
                    Automáticas · Manuales · CVT
                  </span>
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading text-2xl font-bold text-white mb-2">
                      Transmisiones Completas
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Cajas automáticas, CVT y mecánicas importadas de Canadá, con referencia y datos del vehículo de origen.
                    </p>
                  </div>
                  <span className="mt-6 pt-4 border-t border-white/10 inline-flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-white group-hover:text-accent transition-colors">
                    <span>Explorar transmisiones</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </div>

            {/* Fila Inferior Editorial: 3 Columnas Especializadas */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  href: '/catalogo?categoria=tren-motriz',
                  tag: 'Tren Motriz & Dirección',
                  title: 'Puntas de Eje, Cardanes y Cremalleras',
                  desc: 'Puntas de eje, cardanes, cremalleras de dirección, diferenciales y muelles importados de Canadá.',
                  img: '/images/cat-otras-piezas.jpg',
                  alt: 'Conjunto de piezas de suspensión, frenos y dirección automotriz',
                  Icon: Wrench,
                },
                {
                  href: '/catalogo?categoria=electronica-arranque',
                  tag: 'Electrónica & Arranque',
                  title: 'Computadoras, ABS y Arranques',
                  desc: 'Computadoras ECM, módulos de freno ABS y motores de arranque con referencia y vehículo de origen.',
                  img: '',
                  alt: '',
                  Icon: Cpu,
                },
                {
                  href: '/catalogo?categoria=carroceria-iluminacion',
                  tag: 'Carrocería & Iluminación',
                  title: 'Faros, Micas, Puertas y Compuertas',
                  desc: 'Faros delanteros, luces traseras, puertas y compuertas para sedanes, SUVs y camionetas.',
                  img: '',
                  alt: '',
                  Icon: Lightbulb,
                },
              ].map((spec) => (
                <Link
                  key={spec.href}
                  to={spec.href}
                  className="group bg-white rounded-md overflow-hidden border border-border hover:border-primary/40 transition-all flex flex-col"
                >
                  <div className="relative h-52 overflow-hidden bg-[#101622]">
                    {spec.img ? (
                      <img
                        src={spec.img}
                        alt={spec.alt}
                        loading="lazy"
                        width={640}
                        height={480}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-petroleum bg-tech-grid flex items-center justify-center">
                        <spec.Icon size={64} strokeWidth={1.25} className="text-white/70 group-hover:text-accent transition-colors" aria-hidden="true" />
                      </div>
                    )}
                    <span className="absolute top-3 left-3 bg-[#070F1E]/90 text-white font-mono text-[10px] uppercase tracking-widest px-2.5 py-1 rounded">
                      {spec.tag}
                    </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-heading text-xl font-bold text-foreground mb-2 group-hover:text-accent transition-colors">
                        {spec.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{spec.desc}</p>
                    </div>
                    <span className="mt-5 pt-4 border-t border-border inline-flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-primary group-hover:text-accent transition-colors">
                      <span>Ver disponibilidad</span>
                      <ArrowUpRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── 4. SECCIÓN DE IMPORTACIÓN: CONEXIÓN CANADÁ → REPÚBLICA DOMINICANA ── */}
        <section className="py-20 lg:py-28 bg-petroleum bg-tech-grid text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-16">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-3">
                  03 // Logística Bilateral
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white leading-tight mb-5">
                  De los centros de acopio en Canadá hasta República Dominicana
                </h2>
                <p className="text-slate-300 text-base leading-relaxed mb-7">
                  Gestionamos todo el ciclo de exportación por contenedor marítimo: desde la ubicación e inspección técnica en Canadá hasta la nacionalización y entrega en Punta Cana o envío al resto del país.
                </p>

                {/* Diagrama gráfico de conexión CA -> DO */}
                <div className="rounded border border-white/15 bg-[#040A14] p-5 space-y-4">
                  <div className="flex items-start gap-3.5">
                    <span className="font-mono text-xs font-bold bg-accent text-white px-2 py-1 rounded shrink-0">
                      CA
                    </span>
                    <div>
                      <p className="font-heading text-sm font-bold text-white">
                        Origen: Canadá
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Búsqueda en proveedores establecidos, revisión física y embalaje en contenedor.
                      </p>
                    </div>
                  </div>

                  <div className="pl-3.5" aria-hidden="true">
                    <div className="h-5 border-l border-dashed border-accent/70" />
                  </div>

                  <div className="flex items-start gap-3.5">
                    <span className="font-mono text-xs font-bold bg-white/15 text-white px-2 py-1 rounded shrink-0">
                      DO
                    </span>
                    <div>
                      <p className="font-heading text-sm font-bold text-white">
                        Destino: Punta Cana y toda República Dominicana
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Gestión aduanal y entrega directa para talleres mecánicos y clientes particulares.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="rounded-md overflow-hidden border border-white/15 bg-black">
                  <img
                    src="/images/port-export.jpg"
                    alt="Patio portuario de exportación marítima con contenedores de motores y transmisiones"
                    loading="lazy"
                    width={1100}
                    height={750}
                    className="w-full h-72 sm:h-[400px] object-cover"
                  />
                  <div className="px-5 py-3.5 bg-[#040913] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-2">
                      <Ship size={14} className="text-accent" aria-hidden="true" />
                      Exportación consolidada por contenedor marítimo
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-300">
                      <MapPin size={13} className="text-accent" aria-hidden="true" />
                      Base local: Punta Cana, RD
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Pasos Estructurales con divisores finos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-white/15 lg:divide-x lg:divide-white/15">
              {processSteps.map((step) => (
                <div key={step.num} className="pt-8 pb-4 lg:px-6 first:lg:pl-0 last:lg:pr-0">
                  <span className="font-mono text-xs font-semibold text-accent block mb-3">
                    PASO {step.num}
                  </span>
                  <h3 className="font-heading text-lg font-bold text-white mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-400 leading-relaxed">{step.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── 5. SECCIÓN DE CONFIANZA (MATRIZ EDITORIAL SIN TARJETAS GENÉRICAS) ── */}
        <section className="py-20 lg:py-28 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-4 lg:sticky lg:top-32">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-3">
                  04 // Por Qué Elegirnos
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground leading-tight mb-4">
                  Ventajas reales en cada importación
                </h2>
                <p className="text-muted-foreground text-base leading-relaxed mb-6">
                  Trabajamos con criterios técnicos claros: procedencia transparente, atención directa y acompañamiento para adquirir el componente adecuado.
                </p>
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-primary bg-secondary px-3.5 py-2 rounded border border-border">
                  <ShieldCheck size={15} className="text-accent" aria-hidden="true" />
                  <span>Piezas verificadas antes del envío</span>
                </div>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 border-t border-l border-border">
                {trustPillars.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.title}
                      className="p-7 sm:p-9 border-r border-b border-border hover:bg-secondary/50 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-10 h-10 rounded bg-primary text-white flex items-center justify-center">
                          <Icon size={19} aria-hidden="true" />
                        </div>
                        <span className="font-mono text-[11px] font-semibold tracking-widest text-muted-foreground">
                          {pillar.code}
                        </span>
                      </div>
                      <h3 className="font-heading text-xl font-bold text-foreground mb-2.5">
                        {pillar.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {pillar.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ── 6. LLAMADA A LA ACCIÓN COMERCIAL ── */}
        <section className="bg-secondary border-t border-border py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-[#081224] text-white rounded-md border border-primary/30 overflow-hidden relative">
              <div className="h-1 w-full bg-accent" aria-hidden="true" />
              <div className="p-8 sm:p-12 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-7">
                  <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2.5">
                    Cotización Directa
                  </p>
                  <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white mb-3">
                    ¿Busca un motor, transmisión o pieza específica?
                  </h2>
                  <p className="text-slate-300 text-base leading-relaxed max-w-2xl">
                    Indíquenos la marca, modelo y año de su vehículo. Nuestro equipo verificará disponibilidad en Canadá y le responderá por correo o WhatsApp.
                  </p>
                </div>

                <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-3.5 lg:justify-end">
                  <Link
                    to="/contacto"
                    className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider px-6 py-4 rounded transition-colors"
                  >
                    <span>Solicitar Pieza</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <a
                    href={buildWhatsAppUrl('Hola, necesito cotizar una pieza importada desde Canadá.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 border border-white/25 hover:bg-white hover:text-primary text-white text-xs font-semibold uppercase tracking-wider px-6 py-4 rounded transition-colors"
                  >
                    <MessageCircle size={16} aria-hidden="true" />
                    <span>WhatsApp {WHATSAPP_SHORT}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
