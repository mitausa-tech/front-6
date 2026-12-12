// Cijene i datumi za de-AT. Backend daje cijene u centima i datume kao "2026-11-30" / "2026-11-30 10:00:00".
const currency = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
const dateFormat = new Intl.DateTimeFormat('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit' });
const monthFormat = new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' });

/** 1800 -> "€ 18,00" (Intl daje "€ 18,00" s nerazdvojnim razmakom). */
export const formatPrice = (cents) => currency.format((Number(cents) || 0) / 100);

/**
 * Cijena kako je upisana u obrascu (de-AT) -> centi; neispravan unos daje null.
 * "1.800,00" i "1.800" -> 180000, "18,5" -> 1850, "18.50" -> 1850. Točka s točno tri znamenke iza je razdjelnik tisućica.
 * Gornja granica 10.000 € hvata tipfelere.
 */
export function parsePriceToCents(input) {
  const s = String(input ?? '').replace(/[\s€]/g, '');
  let normalized;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) normalized = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d+(,\d{1,2})?$/.test(s)) normalized = s.replace(',', '.');
  else if (/^\d+\.\d{1,2}$/.test(s)) normalized = s;
  else return null;
  const cents = Math.round(Number(normalized) * 100);
  return cents <= 1000000 ? cents : null;
}

/** Cijena u centima -> tekst za polje u obrascu: 180000 -> "1800,00". */
export const priceToInput = (cents) => (cents / 100).toFixed(2).replace('.', ',');

/**
 * "2026-11-30", "20261130" (tako ACF sprema datum iz wp-admina i tako ga REST vraća) ili "2026-11-30 10:00:00"
 * -> "2026-11-30"; nevaljano daje "".
 */
export function toIsoDate(value) {
  const m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(String(value ?? ''));
  return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}

/** "2026-11-30", "20261130" ili "2026-11-30 10:00:00" -> Date u lokalnoj zoni (bez pomaka zbog UTC-a). */
export function parseWpDate(value) {
  if (!value) return null;
  const m = /^(\d{4})-?(\d{2})-?(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(value);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
}

/** "2026-11-30" -> "30.11.2026" */
export function formatDate(value) {
  const d = value instanceof Date ? value : parseWpDate(value);
  return d ? dateFormat.format(d) : '';
}

/** "2026-11-30 10:00:00" -> "30.11.2026, 10:00" */
export function formatDateTime(value) {
  const d = value instanceof Date ? value : parseWpDate(value);
  return d ? `${dateFormat.format(d)}, ${timeFormat.format(d)}` : '';
}

/** Date -> "Jänner 2027" */
export const formatMonth = (date) => monthFormat.format(date);

/** Dob iz godine rođenja: tekuća godina − godina rođenja (uvijek točno bez ručnog ažuriranja). */
export const ageFromBirthYear = (birthYear, now = new Date()) => (birthYear ? now.getFullYear() - Number(birthYear) : null);
