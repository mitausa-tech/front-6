import { parseWpDate } from './format.js';

const HOUR = 3600000;
const DAY = 86400000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * Procjena cijene upita (samo prikaz; backend sprema cijenu usluge u trenutku upita, `price_cents_snapshot`).
 * `unit` je slug jedinice cijene: stunde, tag, nacht, besuch (termin je besplatan).
 * Pravila: sat = započeti sati; dan = kalendarski dani od početka do kraja; noć = broj noći (najmanje 1);
 * posjet = jedan po kalendarskom danu. Bez početka, bez cijene ili s krajem prije početka vraća null.
 */
export function estimatePriceCents({ priceCents, unit }, startAt, endAt) {
  const start = parseWpDate(startAt);
  const end = endAt ? parseWpDate(endAt) : null;
  if (!start || !(priceCents > 0) || (end && end < start)) return null;
  const days = end ? Math.round((startOfDay(end) - startOfDay(start)) / DAY) + 1 : 1;
  switch (unit) {
    case 'stunde':
      return (end ? Math.max(1, Math.ceil((end - start) / HOUR)) : 1) * priceCents;
    case 'tag':
    case 'besuch':
      return days * priceCents;
    case 'nacht':
      return Math.max(1, days - 1) * priceCents;
    default:
      return null;
  }
}
