import { toIsoDate } from '../utils/format';
import { htmlToText } from '../utils/text';
import { wpRequest } from './api';
import { WP_V2_URL } from './wordpress';

// Sve ovdje zahtijeva prijavu vlasnice (administrator). Backend ionako odbija ostale (401/403).

const PAGE_SIZE = 100; // najviše što WordPress REST dopušta po stranici
const MAX_PAGES = 50; // zaštita od beskonačne petlje (5000 zapisa)

/** Cijeli popis: čita stranicu po stranicu dok ne dođe do kraja (inače bi popisi tiho stali na 100 zapisa). */
async function list(path) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    let items;
    try {
      items = await wpRequest(`${WP_V2_URL}/${path}${path.includes('?') ? '&' : '?'}per_page=${PAGE_SIZE}&page=${page}`);
    } catch (err) {
      if (page > 1 && err.status === 400 && /invalid_page_number/.test(err.code)) break; // popis je završio točno na punoj stranici
      throw err;
    }
    all.push(...items);
    if (items.length < PAGE_SIZE) break;
  }
  return all;
}

export async function fetchStatusTerms() {
  const terms = await wpRequest(`${WP_V2_URL}/inquiry_status?per_page=50`, { auth: false });
  return Object.fromEntries(terms.map((t) => [t.slug, t.id]));
}

/** Svi kupci: id -> { name, email }. `context=edit` je potreban da se vide i korisnici bez objava. */
export async function fetchCustomers() {
  const users = await list('users?context=edit&roles=customer');
  return Object.fromEntries(users.map((u) => [u.id, { id: u.id, name: htmlToText(u.name), email: u.email, phone: u.phone || '' }]));
}

export async function fetchAllInquiries(statusIds) {
  const slugById = Object.fromEntries(Object.entries(statusIds).map(([slug, id]) => [id, slug]));
  const items = await list('inquiry?status=private&orderby=date&order=desc');
  return items.map((q) => ({
    id: q.id,
    title: htmlToText(q.title.rendered),
    customerId: q.author,
    dogId: q.acf.dog,
    serviceId: q.acf.service,
    startAt: q.acf.startAt,
    endAt: q.acf.endAt,
    message: q.acf.message,
    priceCentsSnapshot: q.acf.priceCentsSnapshot,
    ownerNote: q.acf.ownerNote || '',
    cancellationFeeCents: q.acf.cancellationFeeCents || 0,
    status: slugById[(q.inquiryStatus || [])[0]] || '',
  }));
}

/** Telefon kupca mijenja samo vlasnica (kupac ga unosi pri registraciji). */
export const updateCustomerPhone = (id, phone) => wpRequest(`${WP_V2_URL}/users/${id}`, { method: 'POST', body: { phone } });

export const setInquiryStatus = (id, termId) =>
  wpRequest(`${WP_V2_URL}/inquiry/${id}`, { method: 'POST', body: { inquiryStatus: [termId] } });

/** Napomena vlasnice uz upit (kupac je ne vidi). */
export const updateInquiryNote = (id, ownerNote) =>
  wpRequest(`${WP_V2_URL}/inquiry/${id}`, { method: 'POST', body: { acf: { ownerNote } } });

/** Veličine pasa kao mapa id termina -> slug (klein, mittel, gross). */
export async function fetchDogSizes() {
  const terms = await wpRequest(`${WP_V2_URL}/dog_size?per_page=50`, { auth: false });
  return Object.fromEntries(terms.map((t) => [t.id, t.slug]));
}

export async function fetchAllDogs() {
  const [items, sizes] = await Promise.all([list('dog?status=private'), fetchDogSizes()]);
  return items.map((d) => ({
    id: d.id,
    name: htmlToText(d.title.rendered),
    ownerId: d.author,
    breed: d.acf.breed,
    birthYear: d.acf.birthYear,
    sex: d.acf.sex || '',
    neutered: Boolean(d.acf.neutered),
    size: sizes[(d.dogSize || [])[0]] || '',
    healthNotes: d.acf.healthNotes,
    behaviorNotes: d.acf.behaviorNotes,
    vaccinatedUntil: toIsoDate(d.acf.vaccinatedUntil),
    meetAndGreetDone: Boolean(d.acf.meetAndGreetDone),
    compatibleWithMeda: d.acf.compatibleWithMeda || 'pending',
    ownerNotes: d.acf.ownerNotes || '',
  }));
}

export const updateDogOwnerFields = (id, { meetAndGreetDone, compatibleWithMeda, ownerNotes }) =>
  wpRequest(`${WP_V2_URL}/dog/${id}`, { method: 'POST', body: { acf: { meetAndGreetDone, compatibleWithMeda, ownerNotes } } });

/** Sve usluge, i neaktivne (javni `fetchServices` ih izostavlja). */
export async function fetchAllServices() {
  const items = await wpRequest(`${WP_V2_URL}/service?per_page=50`, { auth: false });
  return items
    .map((s) => ({
      id: s.id,
      title: htmlToText(s.title.rendered),
      priceCents: s.acf.priceCents,
      unitNote: s.acf.unitNote || '',
      isActive: s.acf.isActive !== false,
      sortOrder: s.acf.sortOrder,
      serviceKey: s.acf.serviceKey,
      requiresMeetAndGreet: Boolean(s.acf.requiresMeetAndGreet),
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

// ACF REST traži sva obavezna polja (serviceKey …) pri svakoj izmjeni, zato se šalje cijeli skup.
export const updateService = (service, { priceCents, unitNote, isActive }) =>
  wpRequest(`${WP_V2_URL}/service/${service.id}`, {
    method: 'POST',
    body: {
      acf: {
        serviceKey: service.serviceKey,
        requiresMeetAndGreet: service.requiresMeetAndGreet,
        sortOrder: service.sortOrder,
        priceCents,
        unitNote,
        isActive,
      },
    },
  });

export async function fetchDaysOff() {
  const items = await list('day_off?status=private');
  return items
    // wp-admin sprema datum kao "20270320", a REST ga tako i vraća: oba oblika postaju "2027-03-20".
    .map((d) => {
      const dateFrom = toIsoDate(d.acf.dateFrom);
      return { id: d.id, dateFrom, dateTo: toIsoDate(d.acf.dateTo) || dateFrom, note: d.acf.note || '' };
    })
    .sort((a, b) => (a.dateFrom < b.dateFrom ? -1 : 1));
}

export const createDayOff = ({ dateFrom, dateTo, note }) =>
  wpRequest(`${WP_V2_URL}/day_off`, {
    method: 'POST',
    body: { title: note || `Frei ${dateFrom}`, status: 'private', acf: { dateFrom, dateTo: dateTo || dateFrom, note } },
  });

export const deleteDayOff = (id) => wpRequest(`${WP_V2_URL}/day_off/${id}?force=true`, { method: 'DELETE' });
