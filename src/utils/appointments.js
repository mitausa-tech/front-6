import { parseWpDate } from './format.js';

/** Potvrđeni termini koji još nisu završili, poredani po početku (najraniji prvi). */
export function upcomingAppointments(inquiries, now = new Date()) {
  return inquiries
    .filter((q) => q.status === 'bestaetigt' && (parseWpDate(q.endAt || q.startAt) ?? 0) >= now)
    .sort((a, b) => (a.startAt < b.startAt ? -1 : a.startAt > b.startAt ? 1 : 0));
}
