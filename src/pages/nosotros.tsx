import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from 'react-router';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { nosotros } from 'virtual:content';
import { SITE_URL, WHATSAPP_SHORT, buildWhatsAppUrl } from '@/lib/site-config';

const siteUrl = SITE_URL;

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
        {/* 1. Cabecera */}
        <section className="bg-petroleum text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7">
                <p className="text-sm font-medium text-accent mb-2.5">
                  Canadá y República Dominicana
                </p>
                <h1 className="font-heading text-4xl sm:text-5xl font-bold text-white leading-tight mb-4">
                  {nosotros.hero.title}
                </h1>
                <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl mb-6">
                  {nosotros.hero.subtitle}
                </p>
                <p className="text-sm text-slate-400">
                  Compramos en Canadá · Base en Punta Cana, RD · Atendemos en español, inglés y francés
                </p>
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

        {/* 2. Historia */}
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
              <div className="lg:col-span-5">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground leading-snug mb-5">
                  {nosotros.story.title}
                </h2>
                <blockquote className="border-l-2 border-accent pl-5 py-1 text-base sm:text-lg font-heading font-semibold text-primary leading-snug">
                  “Empezamos este negocio para que aquí en República Dominicana se puedan conseguir motores y transmisiones buenos de Canadá, a precio justo y sabiendo lo que se compra.”
                </blockquote>
              </div>

              <div className="lg:col-span-7 space-y-5">
                {nosotros.story.paragraphs.map((p) => (
                  <p key={p.id} className="text-muted-foreground text-base leading-relaxed">
                    {p.text}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3. Por qué Canadá (bloque foto + texto oscuro) */}
        <section className="py-16 bg-secondary border-y border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 rounded-md overflow-hidden border border-border bg-black min-h-[260px]">
                <img
                  src="/images/port-export.jpg"
                  alt="Operación portuaria de exportación de contenedores con motores automotrices"
                  loading="lazy"
                  width={1000}
                  height={680}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-5 bg-[#081224] text-white rounded-md p-7 sm:p-9 flex flex-col justify-between border border-primary/20">
                <div>
                  <h2 className="font-heading text-2xl font-bold text-white mb-3.5">
                    Por qué traemos las piezas desde Canadá
                  </h2>
                  <p className="text-sm sm:text-base text-slate-300 leading-relaxed mb-6">
                    En Canadá hay mucho inventario de carros americanos, japoneses, europeos y coreanos con buen mantenimiento. Como compramos directo allá, podemos revisar cada motor y transmisión en persona antes de montarlo en el contenedor.
                  </p>
                </div>

                <div className="pt-4 border-t border-white/10 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-400 block text-xs">Compra</span>
                    <span className="text-white font-semibold">Directo en origen</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-xs">Entregas</span>
                    <span className="text-white font-semibold">Punta Cana y todo RD</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Cómo trabajamos (lista limpia sin íconos ni cajas) */}
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-4">
                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-3">
                  {nosotros.values.title}
                </h2>
                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  Lo básico hecho bien: revisar antes de mandar, hablar claro y responder cuando nos escribes.
                </p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-8 border-t lg:border-t-0 lg:border-l border-border pt-6 lg:pt-0 lg:pl-10">
                {nosotros.values.items.map((item) => (
                  <div key={item.id}>
                    <h3 className="font-heading text-lg font-bold text-foreground mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 5. Paso a paso de la importación (lista vertical simple) */}
        <section className="py-16 lg:py-20 bg-petroleum text-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-white mb-8">
              {nosotros.process.title}
            </h2>

            <ol className="divide-y divide-white/15 border-y border-white/15">
              {nosotros.process.steps.map((step, idx) => (
                <li key={step.id} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline">
                  <div className="sm:col-span-4 flex items-baseline gap-3">
                    <span className="font-heading text-base font-bold text-accent">{idx + 1}.</span>
                    <h3 className="font-heading text-lg font-semibold text-white">{step.title}</h3>
                  </div>
                  <p className="sm:col-span-8 text-sm text-slate-300 leading-relaxed">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. Cierre de Contacto */}
        <section className="py-14 lg:py-16 bg-secondary border-t border-border">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-foreground mb-3">
              {nosotros.contact.title}
            </h2>
            <p className="text-muted-foreground text-base max-w-xl mx-auto mb-7">
              {nosotros.contact.description}
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3.5">
              <Link
                to="/contacto"
                className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-sm font-semibold px-6 py-3.5 rounded transition-colors"
              >
                <span>{nosotros.contact.button}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white text-sm font-semibold px-6 py-3.5 rounded transition-colors"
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
