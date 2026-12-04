import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { Menu, X, Phone, MessageCircle, Mail, ArrowUpRight, Globe } from 'lucide-react';
import {
  COMPANY_EMAIL,
  RD_PHONE_DISPLAY,
  RD_PHONE_SHORT,
  RD_PHONE_TEL,
  WHATSAPP_DISPLAY,
  WHATSAPP_SHORT,
  buildWhatsAppUrl,
} from '@/lib/site-config';

const navLinks = [
  { index: '01', label: 'Inicio', href: '/' },
  { index: '02', label: 'Catálogo', href: '/catalogo' },
  { index: '03', label: 'Nosotros', href: '/nosotros' },
  { index: '04', label: 'Contacto', href: '/contacto' },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (menuOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      document.body.style.overflow = 'hidden';
    } else {
      if (dialog.open) {
        dialog.close();
      }
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const isActive = (href: string) =>
    href === '/' ? location.pathname === '/' : location.pathname.startsWith(href);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrolled
            ? 'bg-[#060D1A]/95 backdrop-blur-md shadow-[0_8px_30px_rgba(0,0,0,0.35)] border-b border-white/10'
            : 'bg-[#070F1E] border-b border-white/[0.08]'
        }`}
      >
        {/* Franja técnica superior — Escritorio */}
        <div className="hidden lg:block bg-[#040913] border-b border-white/[0.06] text-[11px] text-slate-300">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 h-8 flex items-center justify-between">
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-2 font-mono uppercase tracking-wider text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                Corredor Comercial: Canadá → República Dominicana
              </span>
              <span className="text-white/15" aria-hidden="true">/</span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Globe size={12} className="text-slate-400" aria-hidden="true" />
                ES · EN · FR
              </span>
            </div>

            <div className="flex items-center gap-5 font-mono">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
              >
                <MessageCircle size={12} className="text-accent" aria-hidden="true" />
                <span>CA {WHATSAPP_DISPLAY}</span>
              </a>
              <span className="text-white/15" aria-hidden="true">|</span>
              <a
                href={`tel:${RD_PHONE_TEL}`}
                className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
              >
                <Phone size={12} className="text-slate-400" aria-hidden="true" />
                <span>RD {RD_PHONE_DISPLAY}</span>
              </a>
              <span className="text-white/15" aria-hidden="true">|</span>
              <a
                href={`mailto:${COMPANY_EMAIL}`}
                className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors"
              >
                <Mail size={12} aria-hidden="true" />
                <span>{COMPANY_EMAIL}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Barra principal */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-[82px] sm:h-[90px] lg:h-[98px]">
            {/* Emblema y Marca */}
            <Link
              to="/"
              className="flex items-center shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded py-1"
            >
              <img
                src="/images/logo-pcm.jpg"
                alt="Punta Canada Motors"
                width={220}
                height={150}
                className="h-[66px] sm:h-[74px] lg:h-[84px] w-auto object-contain mix-blend-lighten transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </Link>

            {/* Navegación principal — Escritorio */}
            <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-1 lg:gap-2">
              {navLinks.map((link) => {
                const active = isActive(link.href);
                return (
                  <Link
                    key={link.href}
                    to={link.href}
                    aria-current={active ? 'page' : undefined}
                    className={`relative px-4 py-2.5 text-[13px] font-semibold tracking-wider uppercase transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded ${
                      active
                        ? 'text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                      )}
                      <span>{link.label}</span>
                    </span>
                    {active && (
                      <span
                        className="absolute bottom-0 left-4 right-4 h-[2px] bg-accent"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Acciones — Escritorio */}
            <div className="hidden md:flex items-center gap-2.5">
              <a
                href={buildWhatsAppUrl('Hola, deseo consultar disponibilidad de una pieza automotriz.')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-200 hover:text-white border border-white/15 hover:border-white/35 bg-white/[0.04] px-3.5 py-2.5 rounded transition-all"
              >
                <MessageCircle size={15} className="text-accent" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <Link
                to="/contacto"
                className="inline-flex items-center gap-1.5 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider px-4 py-2.5 rounded transition-all shadow-sm"
              >
                <span>Solicitar Pieza</span>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>

            {/* Acciones compactas + Botón Menú — Móvil */}
            <div className="flex md:hidden items-center gap-2">
              <a
                href={buildWhatsAppUrl('Hola, deseo cotizar una pieza automotriz.')}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contactar por WhatsApp"
                className="inline-flex items-center gap-1.5 bg-white/[0.07] border border-white/15 text-white text-xs font-semibold px-3 py-2 rounded"
              >
                <MessageCircle size={15} className="text-accent" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Abrir menú de navegación"
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-drawer"
                className="inline-flex items-center justify-center w-10 h-10 rounded border border-white/15 bg-white/[0.04] text-white hover:bg-white/10 transition-colors"
              >
                <Menu size={20} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Panel de navegación móvil dedicado (<dialog> modal accesible) */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="Menú de navegación móvil"
        onClose={() => setMenuOpen(false)}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            setMenuOpen(false);
          }
        }}
        className="m-0 p-0 max-w-none max-h-none w-full h-[100svh] bg-transparent backdrop:bg-black/70 backdrop:backdrop-blur-xs open:flex justify-end"
      >
        <div className="w-[min(88vw,360px)] h-[100svh] bg-[#070F1E] text-white border-l border-white/10 flex flex-col justify-between overflow-y-auto">
          <div>
            {/* Cabecera del panel */}
            <div className="flex items-center justify-between px-5 h-[82px] border-b border-white/10">
              <div className="flex items-center gap-3">
                <img
                  src="/images/logo-pcm.jpg"
                  alt="Punta Canada Motors"
                  width={160}
                  height={110}
                  className="h-16 w-auto object-contain mix-blend-lighten"
                />
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-white/15 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {/* Enlaces principales */}
            <nav aria-label="Enlaces móviles" className="px-5 py-6">
              <ul className="divide-y divide-white/[0.08]">
                {navLinks.map((link) => {
                  const active = isActive(link.href);
                  return (
                    <li key={link.href}>
                      <Link
                        to={link.href}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center justify-between py-4 transition-colors ${
                          active ? 'text-white' : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-3.5">
                          <span className="font-mono text-xs text-accent">{link.index}</span>
                          <span className="font-heading text-lg font-semibold uppercase tracking-wide">
                            {link.label}
                          </span>
                        </span>
                        {active ? (
                          <span className="text-[10px] font-mono uppercase tracking-widest bg-accent/20 text-white border border-accent/50 px-2 py-0.5 rounded">
                            Actual
                          </span>
                        ) : (
                          <ArrowUpRight size={16} className="text-slate-500" aria-hidden="true" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Muelle inferior de contacto rápido */}
          <div className="p-5 bg-[#040913] border-t border-white/10 space-y-3">
            <Link
              to="/contacto"
              onClick={() => setMenuOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 bg-accent hover:bg-accent/90 text-white text-xs font-semibold uppercase tracking-wider py-3.5 px-4 rounded transition-colors"
            >
              <span>Solicitar Cotización</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>

            <div className="grid grid-cols-1 gap-2 pt-1">
              <a
                href={buildWhatsAppUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between px-3.5 py-2.5 rounded border border-white/10 bg-white/[0.03] text-xs text-slate-200 hover:border-white/25 transition-colors"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <MessageCircle size={14} className="text-accent" aria-hidden="true" />
                  WhatsApp Canadá
                </span>
                <span className="font-mono text-slate-300">{WHATSAPP_SHORT}</span>
              </a>

              <a
                href={`tel:${RD_PHONE_TEL}`}
                className="flex items-center justify-between px-3.5 py-2.5 rounded border border-white/10 bg-white/[0.03] text-xs text-slate-200 hover:border-white/25 transition-colors"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <Phone size={14} className="text-slate-400" aria-hidden="true" />
                  República Dominicana
                </span>
                <span className="font-mono text-slate-300">{RD_PHONE_SHORT}</span>
              </a>
            </div>

            <div className="pt-2 flex items-center justify-between text-[11px] text-slate-400">
              <a href={`mailto:${COMPANY_EMAIL}`} className="hover:text-white truncate">
                {COMPANY_EMAIL}
              </a>
              <span className="font-mono shrink-0">ES · EN · FR</span>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
