import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from '../router';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Página no encontrada | Punta Canada Motors</title>
        <meta
          name="description"
          content="La página solicitada no existe. Regrese al inicio o explore nuestro catálogo de motores y transmisiones importados desde Canadá."
        />
        <meta name="robots" content="noindex" />
      </Helmet>

      <main className="min-h-[85vh] pt-[80px] bg-petroleum bg-tech-grid text-white flex items-center">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.25em] text-accent mb-3">
            Error 404 · Ruta no disponible
          </p>
          <h1 className="font-heading text-5xl sm:text-6xl font-bold text-white mb-4">
            Página no encontrada
          </h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-xl mx-auto mb-9 leading-relaxed">
            El enlace al que intenta acceder no existe o fue trasladado. Puede volver a la portada o consultar nuestro catálogo de piezas automotrices.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3.5">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider px-7 py-3.5 rounded transition-colors"
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Volver al Inicio</span>
            </Link>
            <Link
              to="/catalogo"
              className="inline-flex items-center justify-center gap-2 border border-white/25 hover:bg-white hover:text-primary text-white text-xs font-semibold uppercase tracking-wider px-7 py-3.5 rounded transition-colors"
            >
              <Compass size={15} aria-hidden="true" />
              <span>Ir al Catálogo</span>
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
