import { Link } from 'react-router';
import { Mail, MapPin, Phone, MessageCircle, Globe, ArrowUpRight } from 'lucide-react';
import {
  COMPANY_EMAIL,
  RD_PHONE_DISPLAY,
  RD_PHONE_TEL,
  WHATSAPP_DISPLAY,
  buildWhatsAppUrl,
} from '@/lib/site-config';

const navLinks = [
  { label: 'Inicio', href: '/' },
  { label: 'Catálogo de Piezas', href: '/catalogo' },
  { label: 'Nosotros', href: '/nosotros' },
  { label: 'Solicitar Cotización', href: '/contacto' },
];

const specialtyLinks = [
  { label: 'Motores Completos', href: '/catalogo?categoria=motores' },
  { label: 'Transmisiones', href: '/catalogo?categoria=transmisiones' },
  { label: 'Tren Motriz y Dirección', href: '/catalogo?categoria=tren-motriz' },
  { label: 'Electrónica y Arranque', href: '/catalogo?categoria=electronica-arranque' },
  { label: 'Carrocería e Iluminación', href: '/catalogo?categoria=carroceria-iluminacion' },
];

export default function Footer() {
  return (
    <footer className="bg-[#050B16] text-white border-t border-white/10">
      {/* Franja superior editorial */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* Columna 1: Identidad */}
          <div className="lg:col-span-4 space-y-5">
            <Link to="/" className="inline-block group">
              <img
                src="/images/logo-pcm.jpg"
                alt="Punta Canada Motors"
                loading="lazy"
                width={260}
                height={180}
                className="h-24 sm:h-28 w-auto object-contain mix-blend-lighten transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </Link>

            <p className="text-sm text-slate-400 leading-relaxed max-w-sm">
              Especialistas en localización, inspección e importación directa de motores, transmisiones y componentes mecánicos desde Canadá hacia Punta Cana y toda la República Dominicana.
            </p>

            <div className="inline-flex items-center gap-2 text-xs text-slate-300 bg-white/[0.04] border border-white/10 px-3.5 py-2 rounded">
              <Globe size={14} className="text-accent shrink-0" aria-hidden="true" />
              <span>Atención en Español · English · Français</span>
            </div>
          </div>

          {/* Columna 2: Navegación */}
          <div className="lg:col-span-2">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 mb-5">
              Empresa
            </h2>
            <ul className="space-y-3">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-slate-300 hover:text-white transition-colors inline-flex items-center gap-1 group"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight
                      size={13}
                      className="opacity-0 -translate-y-0.5 group-hover:opacity-100 transition-all text-accent"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Columna 3: Líneas de importación */}
          <div className="lg:col-span-3">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 mb-5">
              Líneas de Catálogo
            </h2>
            <ul className="space-y-3">
              {specialtyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-slate-300 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Columna 4: Contacto directo */}
          <div className="lg:col-span-3">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 mb-5">
              Contacto Directo
            </h2>
            <ul className="space-y-4">
              <li>
                <a
                  href={buildWhatsAppUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block p-3 rounded bg-white/[0.03] border border-white/10 hover:border-accent/60 transition-colors"
                >
                  <span className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-1">
                    <MessageCircle size={13} className="text-accent" aria-hidden="true" />
                    WhatsApp Canadá
                  </span>
                  <span className="font-mono text-sm font-semibold text-white group-hover:text-accent transition-colors">
                    {WHATSAPP_DISPLAY}
                  </span>
                </a>
              </li>

              <li className="flex items-start gap-3">
                <Phone size={15} className="text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    República Dominicana
                  </span>
                  <a
                    href={`tel:${RD_PHONE_TEL}`}
                    className="font-mono text-sm text-slate-200 hover:text-white transition-colors"
                  >
                    {RD_PHONE_DISPLAY}
                  </a>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <Mail size={15} className="text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Correo Electrónico
                  </span>
                  <a
                    href={`mailto:${COMPANY_EMAIL}`}
                    className="text-sm text-slate-200 hover:text-white transition-colors break-all"
                  >
                    {COMPANY_EMAIL}
                  </a>
                </div>
              </li>

              <li className="flex items-start gap-3">
                <MapPin size={15} className="text-slate-400 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Operaciones en RD
                  </span>
                  <span className="text-sm text-slate-300">
                    Punta Cana, República Dominicana
                  </span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Franja legal inferior */}
      <div className="border-t border-white/[0.08] bg-[#030710]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Punta Canada Motors. Todos los derechos reservados.</p>
          <p className="font-mono text-[11px] uppercase tracking-wider text-slate-500">
            Importación Automotriz · Canadá &amp; República Dominicana
            <span aria-hidden="true"> · </span>
            <Link to="/admin" rel="nofollow" className="text-slate-600 hover:text-white transition-colors">
              Admin
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
