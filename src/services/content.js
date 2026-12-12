import { htmlToBlocks, htmlToText } from '../utils/text';
import { WP_CUSTOM_URL, WP_V2_URL } from './wordpress';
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
      description: htmlToBlocks(s.content?.rendered),
      requiresMeetAndGreet: Boolean(s.acf.requiresMeetAndGreet),
      sortOrder: s.acf.sortOrder,
      isActive: s.acf.isActive !== false,
      unitId: (s.priceUnit || [])[0],
    }))
    .filter((s) => s.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Jedinice cijene (Stunde, Tag …) kao mapa id -> { name, slug }. */
export async function fetchPriceUnits() {
  const items = await wpRequest(`${WP_V2_URL}/price_unit?per_page=50`, { auth: false });
  return Object.fromEntries(items.map((u) => [u.id, { name: htmlToText(u.name), slug: u.slug }]));
}

/** Stranica po slugu: { title, blocks, acf } ili null. Sadržaj ide kao blokovi običnog teksta (vidi `htmlToBlocks`). */
export async function fetchPage(slug) {
  const items = await wpRequest(`${WP_V2_URL}/pages?slug=${encodeURIComponent(slug)}`, { auth: false });
  const p = items[0];
  return p ? { title: htmlToText(p.title.rendered), blocks: htmlToBlocks(p.content.rendered), acf: p.acf || {} } : null;
}

/** Slobodni i zauzeti dani u rasponu ('YYYY-MM-DD'): { daysOff: [...], booked: [...] }. Javno, bez osobnih podataka. */
export async function fetchAvailability(from, to) {
  const data = await wpRequest(`${WP_CUSTOM_URL}/availability?from=${from}&to=${to}`, { auth: false });
  return { daysOff: data.daysOff || [], booked: data.booked || [] };
}
