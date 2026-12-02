import { htmlToText } from '../utils/text';
import { WP_V2_URL } from './wordpress';
import { wpRequest } from './api';
import { FALLBACK_SERVICES, FALLBACK_UNITS } from './servicesFallback';

/** Aktivne usluge, poredane po `sortOrder`. Javni endpoint, bez tokena. */
export async function fetchServices() {
  const items = await wpRequest(`${WP_V2_URL}/service?per_page=50`, { auth: false });
  return items
    .map((s) => ({
      id: s.id,
      key: s.acf.serviceKey,
      title: htmlToText(s.title.rendered),
      priceCents: s.acf.priceCents,
      unitNote: s.acf.unitNote || '',
      requiresMeetAndGreet: Boolean(s.acf.requiresMeetAndGreet),
      sortOrder: s.acf.sortOrder,
      isActive: s.acf.isActive !== false,
      unitId: (s.priceUnit || [])[0],
    }))
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

const CACHE_KEY = 'dogsitter.publicServices';

/**
 * Usluge za javnu stranicu: { services, units, stale }.
 * Uspjeh se sprema u localStorage; ako WordPress nije dostupan, vraća se zadnja spremljena kopija,
 * a ako je nema, ugrađeni rezervni popis. `stale: true` znači da podaci mogu biti zastarjeli.
 */
export async function fetchPublicServices() {
  try {
    const [services, units] = await Promise.all([fetchServices(), fetchPriceUnits()]);
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ services, units }));
    } catch {
      /* localStorage pun ili nedostupan: nije kritično */
    }
    return { services, units, stale: false };
  } catch {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
      if (Array.isArray(cached?.services) && cached.services.length && cached.units) return { ...cached, stale: true };
    } catch {
      /* oštećena kopija: koristi se rezervni popis */
    }
    return { services: FALLBACK_SERVICES, units: FALLBACK_UNITS, stale: true };
  }
}

/** Jedinice cijene (Stunde, Tag …) kao mapa id -> naziv. */
export async function fetchPriceUnits() {
  const items = await wpRequest(`${WP_V2_URL}/price_unit?per_page=50`, { auth: false });
  return Object.fromEntries(items.map((u) => [u.id, htmlToText(u.name)]));
}

/** Stranica po slugu: { title, text, acf } ili null. Sadržaj ide kao običan tekst. */
export async function fetchPage(slug) {
  const items = await wpRequest(`${WP_V2_URL}/pages?slug=${encodeURIComponent(slug)}`, { auth: false });
  const p = items[0];
  return p ? { title: htmlToText(p.title.rendered), text: htmlToText(p.content.rendered), acf: p.acf || {} } : null;
}
