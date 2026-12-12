// Rezervni popis usluga za javnu stranicu "Leistungen" kad WordPress nije dostupan
// i u pregledniku nema spremljene kopije. Odgovara početnim podacima iz wordpress/seed/seed.php
// (može zastarjeti: prikazuje se uz napomenu). Cijene u centima.
export const FALLBACK_UNITS = { termin: 'Termin', stunde: 'Stunde', tag: 'Tag', nacht: 'Nacht', besuch: 'Besuch' };

const svc = (key, title, priceCents, unitId, unitNote, requiresMeetAndGreet, sortOrder) => ({
  id: `fallback-${key}`,
  key,
  title,
  priceCents,
  unitNote,
  requiresMeetAndGreet,
  sortOrder,
  isActive: true,
  unitId,
});

export const FALLBACK_SERVICES = [
  svc('MEET_AND_GREET', 'Kennenlernen & Verträglichkeitscheck', 0, 'termin', 'ca. 45 Min.', false, 1),
  svc('WALK', 'Gassi gehen', 1800, 'stunde', '', true, 2),
  svc('DAY_CARE', 'Tagesbetreuung', 3500, 'tag', '', true, 3),
  svc('OVERNIGHT', 'Urlaubsbetreuung mit Übernachtung', 4500, 'nacht', '', true, 4),
  svc('HOME_VISIT', 'Betreuung bei Ihnen zu Hause', 2000, 'besuch', 'bis 30 Min.', true, 5),
  svc('VET_VISIT', 'Begleitung zum Tierarzt', 3000, 'besuch', 'bis 1 Std.', true, 6),
];
