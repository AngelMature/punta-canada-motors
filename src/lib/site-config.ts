/**
 * Configuración centralizada de dominio, correo y teléfonos de Punta Canada Motors.
 * Todos los botones, enlaces canónicos, metadatos y WhatsApp leen desde este único archivo.
 */

export const SITE_NAME = 'Punta Canada Motors';
export const SITE_DOMAIN = 'puntacanadamotors.com';
export const SITE_URL = `https://${SITE_DOMAIN}`;
export const COMPANY_EMAIL = `info@${SITE_DOMAIN}`;

export const WHATSAPP_NUMBER = '18192121666';
export const WHATSAPP_DISPLAY = '+1 (819) 212-1666';
export const WHATSAPP_SHORT = '1-819-212-1666';

export const RD_PHONE_TEL = '+18098853685';
export const RD_PHONE_DISPLAY = '+1 (809) 885-3685';
export const RD_PHONE_SHORT = '1-809-885-3685';

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  if (!message || !message.trim()) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
