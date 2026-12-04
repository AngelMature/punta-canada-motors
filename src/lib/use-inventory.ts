import { useEffect, useState } from 'react';
import type { InventoryManifest } from './inventory';
import { buildWhatsAppUrl } from './site-config';

export interface InventoryState {
  status: 'loading' | 'ready' | 'error';
  manifest: InventoryManifest | null;
}

/** Carga /data/inventario.json (sin caché, para ver al instante lo publicado desde /admin). */
export function useInventory(): InventoryState {
  const [state, setState] = useState<InventoryState>({ status: 'loading', manifest: null });
  useEffect(() => {
    let alive = true;
    fetch('/data/inventario.json', { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<InventoryManifest>;
      })
      .then((manifest) => {
        if (alive) setState({ status: 'ready', manifest });
      })
      .catch(() => {
        if (alive) setState({ status: 'error', manifest: null });
      });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export function normalizeText(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function whatsappLinkForItem(it: {
  id: string;
  nombre: string;
  marca: string;
  modelo: string;
  anio: number | null;
  interchange: string;
}): string {
  const veh = [it.marca, it.modelo, it.anio ?? ''].filter(Boolean).join(' ');
  const msg =
    `Hola Punta Canada Motors, me interesa: ${it.nombre}` +
    (veh ? ` para ${veh}` : '') +
    `. REF: ${it.id}` +
    (it.interchange ? ` (Interchange ${it.interchange})` : '') +
    `. ¿Está disponible?`;
  return buildWhatsAppUrl(msg);
}
