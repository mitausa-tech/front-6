// Cijene i datumi za de-AT. Backend daje cijene u centima i datume kao "2026-11-30" / "2026-11-30 10:00:00".
const currency = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
const dateFormat = new Intl.DateTimeFormat('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit' });
const monthFormat = new Intl.DateTimeFormat('de-AT', { month: 'long', year: 'numeric' });

/** 1800 -> "€ 18,00" (Intl daje "€ 18,00" s nerazdvojnim razmakom). */
export const formatPrice = (cents) => currency.format((Number(cents) || 0) / 100);

/** "2026-11-30" ili "2026-11-30 10:00:00" -> Date u lokalnoj zoni (bez pomaka zbog UTC-a). */
export function parseWpDate(value) {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(value);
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
