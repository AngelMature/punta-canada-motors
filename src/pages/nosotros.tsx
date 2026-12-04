import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { motion } from 'motion/react';
import {
  Shield,
  Truck,
  Headphones,
  MapPin,
  ArrowRight,
  MessageCircle,
  Globe,
  Ship,
} from 'lucide-react';
import { nosotros } from 'virtual:content';
import { SITE_URL, WHATSAPP_SHORT, buildWhatsAppUrl } from '@/lib/site-config';

const siteUrl = SITE_URL;

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const iconMap: Record<string, React.ReactNode> = {
  shield: <Shield size={20} aria-hidden="true" />,
  truck: <Truck size={20} aria-hidden="true" />,
  headphones: <Headphones size={20} aria-hidden="true" />,
  'map-pin': <MapPin size={20} aria-hidden="true" />,
};

export default function NosotrosPage() {
  return (
    <>
      <Helmet>
        <title>Nosotros | Punta Canada Motors — Importadores desde Canadá a RD</title>
        <meta
          name="description"
          content="Conozca Punta Canada Motors: empresa fundada por un dominicano radicado en Canadá, dedicada a la importación directa de motores, transmisiones y piezas mecánicas hacia Punta Cana y toda República Dominicana."
        />
        <link rel="canonical" href={`${siteUrl}/nosotros`} />
        <meta property="og:title" content="Quiénes Somos — Punta Canada Motors" />
        <meta
          property="og:description"
          content="Importación directa de piezas automotrices desde Canadá hacia República Dominicana. Atención en español, inglés y francés."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${siteUrl}/nosotros`} />
        <meta property="og:image" content={`${siteUrl}/images/warehouse-canada.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>

      <main className="pt-[82px] sm:pt-[90px] lg:pt-[130px]">
        {/* 1. Cabecera Corporativa Editorial */}
        <section className="bg-petroleum bg-tech-grid text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-3">
                  Perfil Corporativo · Canadá &amp; República Dominicana
                </p>
                <h1 className="font-heading text-4xl sm:text-5xl font-bold text-white leading-tight mb-4">
                  {nosotros.hero.title}
                </h1>
                <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl mb-7">
                  {nosotros.hero.subtitle}. Conectamos directamente proveedores establecidos en Canadá con talleres y propietarios en República Dominicana.
                </p>
                <div className="flex flex-wrap gap-3 text-xs font-mono text-slate-300">
                  <span className="inline-flex items-center gap-2 bg-white/[0.05] border border-white/10 px-3.5 py-2 rounded">
                    <Ship size={14} className="text-accent" aria-hidden="true" />
                    Origen: Mercado Canadiense
                  </span>
                  <span className="inline-flex items-center gap-2 bg-white/[0.05] border border-white/10 px-3.5 py-2 rounded">
                    <MapPin size={14} className="text-accent" aria-hidden="true" />
                    Base local: Punta Cana, RD
                  </span>
                  <span className="inline-flex items-center gap-2 bg-white/[0.05] border border-white/10 px-3.5 py-2 rounded">
                    <Globe size={14} className="text-accent" aria-hidden="true" />
                    Español · English · Français
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="rounded-md overflow-hidden border border-white/15 bg-black">
                  <img
                    src="/images/warehouse-canada.jpg"
                    alt="Centro de almacenamiento de motores y transmisiones en Canadá"
                    fetchPriority="high"
                    width={900}
                    height={650}
                    className="w-full h-64 sm:h-80 object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Historia Editorial (Sin bloques largos monótonos) */}
        <section className="py-20 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2.5">
                  01 // Origen y Propósito
                </p>
                <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground leading-tight mb-6">
                  {nosotros.story.title}
                </h2>
                <blockquote className="border-l-2 border-accent pl-5 py-1 text-base sm:text-lg font-heading font-semibold text-primary leading-snug">
                  “Fundada por un dominicano radicado en Canadá para acercar piezas mecánicas verificadas a precios justos a los talleres y conductores de la isla.”
                </blockquote>
              </div>

              <div className="lg:col-span-7 space-y-6">
                {nosotros.story.paragraphs.map((p, index) => (
                  <div
                    key={p.id}
                    className="pb-6 border-b border-border last:border-b-0 last:pb-0 flex gap-5"
                  >
                    <span className="font-mono text-xs font-semibold text-accent pt-1 shrink-0">
                      0{index + 1}
                    </span>
                    <p className="text-muted-foreground text-base leading-relaxed">{p.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Especialización en Importaciones (Sección Visual Dividida) */}
        <section className="py-20 bg-secondary border-y border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-7 rounded-md overflow-hidden border border-border bg-black relative min-h-[280px]">
                <img
                  src="/images/port-export.jpg"
                  alt="Operación portuaria de exportación de contenedores con motores automotrices"
                  loading="lazy"
                  width={1000}
                  height={680}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-5 bg-[#081224] text-white rounded-md p-8 sm:p-10 flex flex-col justify-between border border-primary/20">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent mb-3">
                    02 // Especialización
                  </p>
                  <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white mb-4">
                    Por qué importar directamente desde Canadá
                  </h2>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
                    El mercado canadiense cuenta con estrictos controles de mantenimiento vehicular y una amplia disponibilidad de motorizaciones americanas, japonesas, europeas y coreanas. Al operar directamente en origen, seleccionamos unidades limpias y verificamos su estado físico antes de embarcar.
                  </p>
                </div>

                <div className="pt-5 border-t border-white/10 grid grid-cols-2 gap-4 font-mono text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Compra</span>
                    <span className="text-white font-semibold">Sin intermediarios</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase">Cobertura</span>
                    <span className="text-white font-semibold">Punta Cana y todo RD</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Misión y Valores (Matriz Arquitectónica) */}
        <section className="py-20 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2.5">
                03 // Pilares de Servicio
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground">
                {nosotros.values.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-border">
              {nosotros.values.items.map((item) => (
                <motion.div
                  key={item.id}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true }}
                  variants={fadeUp}
                  className="p-7 border-r border-b border-border hover:bg-secondary/50 transition-colors"
                >
                  <div className="w-10 h-10 rounded bg-primary text-white flex items-center justify-center mb-5">
                    {iconMap[item.icon] ?? <Shield size={20} aria-hidden="true" />}
                  </div>
                  <h3 className="font-heading text-lg font-bold text-foreground mb-2">
                    {item.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Proceso de Importación */}
        <section className="py-20 lg:py-24 bg-petroleum bg-tech-grid text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-14">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent mb-2.5">
                04 // Metodología de Trabajo
              </p>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold text-white">
                {nosotros.process.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {nosotros.process.steps.map((step) => (
                <div key={step.id} className="border-t-2 border-accent/80 pt-5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-widest text-accent block mb-2">
                    Paso {step.number}
                  </span>
                  <h3 className="font-heading text-xl font-bold text-white mb-2.5">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Cierre de Contacto */}
        <section className="py-16 lg:py-20 bg-secondary border-t border-border">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold text-foreground mb-3">
              {nosotros.contact.title}
            </h2>
            <p className="text-muted-foreground text-base sm:text-lg max-w-xl mx-auto mb-8">
              {nosotros.contact.description}
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3.5">
              <Link
                to="/contacto"
                className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider px-7 py-4 rounded transition-colors"
              >
                <span>{nosotros.contact.button}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white text-xs font-semibold uppercase tracking-wider px-7 py-4 rounded transition-colors"
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>WhatsApp: {WHATSAPP_SHORT}</span>
              </a>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
