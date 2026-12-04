/**
 * Registro anónimo de demanda para Punta Canada Motors (/api/track).
 *
 * - NO crea ni usa cookies nuevas.
 * - NO envía IP, nombre, correo ni teléfono.
 * - Respeta estrictamente el banner de cookies actual (CookieBanner: c2_analytics_consent / window._allowCT).
 */

export type DemandEventPayload =
  | {
      type: 'search';
      q: string;
      cat: string;
      marca: string;
      modelo: string;
      anio: string;
      resultsCount: number;
    }
  | {
      type: 'view';
      id: string;
      partType: string;
      cat: string;
    }
  | {
      type: 'whatsapp';
      id: string;
      partType: string;
      cat?: string;
    }
  | {
      type: 'form';
      partType: string;
      marca: string;
      modelo: string;
      anio: string;
    };

export function hasAnalyticsConsent(): boolean {
  if (typeof window === 'undefined') return false;
  if (window._allowCT === true) return true;
  if (window._allowCT === false) return false;
  try {
    const raw = localStorage.getItem('c2_analytics_consent');
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { analytics?: boolean };
    return parsed.analytics === true;
  } catch {
    return false;
  }
}

const seenViews = new Set<string>();

export function trackDemand(event: DemandEventPayload): void {
  if (!hasAnalyticsConsent()) return;

  if (event.type === 'view') {
    if (!event.id || seenViews.has(event.id)) return;
    seenViews.add(event.id);
  }

  const body = JSON.stringify({ action: 'event', event });

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon('/api/track', blob)) return;
    }
  } catch {
    // Fallback fetch abajo
  }

  fetch('/api/track', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive: true,
  }).catch(() => {});
}
