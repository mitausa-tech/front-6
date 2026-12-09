// Faza 7.3 / kontrolna točka 7: cijeli tok kupac + vlasnica + kalendar. Treba dev server (npm run web) na :3000.
// Test dira samo vlastite zapise (kupac ui<broj>@test.invalid, pas "Rex<broj>", dani s bilješkom "...-<broj>"); cijena usluge koju
// privremeno mijenja uvijek se vraća na izvornu vrijednost (i ako test pukne usred toka). Datumi su 5 godina unaprijed.
import { cleanupTestUsers } from './cleanup.mjs';
import { adminPassword, api, euro, lastToken, launch, mailLog, ownerToken, tokenFor } from './lib/browser.mjs';

const rid = Date.now().toString().slice(-7);
const EMAIL = `ui${rid}@test.invalid`;
const PW1 = 'Test-Passwort-A1';
const DOG = `Rex${rid}`;
const Y = new Date().getFullYear() + 5;
const day = (m, d) => `${Y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const shown = (m, d) => `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}.${Y}`;
const mailTo = (re) => new RegExp(`An: ${EMAIL.replace(/\./g, '\\.')}[^\\n]*${re}`).test(mailLog());

cleanupTestUsers(); // početno stanje bez ostataka prethodnih testova
const OWNER_PW = adminPassword();
const ownerTok = await ownerToken();
const services = await api('GET', '/wp/v2/service?per_page=50');
const gassi = services.find((s) => s.acf.service_key === 'WALK');
const originalCents = gassi.acf.price_cents;
const activeServices = services.filter((s) => s.acf.is_active !== false).length;

const b = await launch({ port: 9225 });
const { check, evalJs, go, setVal, clickBtn, clickIn, clickNear, setIn, existsIn, submitForm, text, waitFor, waitForText, idle, login, logout, calendarTo } = b;
const path = () => evalJs('location.pathname');
const setRowInput = (rowText, idx, value) => evalJs(`(() => { const tr = [...document.querySelectorAll('tr')].find((r) => r.textContent.includes(${JSON.stringify(rowText)})); const el = tr.querySelectorAll('input')[${idx}]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const rowSave = (rowText) => evalJs(`(() => { const tr = [...document.querySelectorAll('tr')].find((r) => r.textContent.includes(${JSON.stringify(rowText)})); [...tr.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Speichern').click(); return true; })()`);
const pickFirst = (selectId) => evalJs(`document.querySelector('#${selectId} option:not([value=""])').value`);

const extraDaysOff = []; // ID-ovi dana koje test stvara preko API-ja (uvijek se brišu)
try {
  // ---- kupac: registracija, potvrda, pas, upit za upoznavanje
  await go('/registrieren');
  await setVal('r-name', 'UI Testkunde'); await setVal('r-email', EMAIL); await setVal('r-password', PW1); await submitForm();
  await waitFor(() => lastToken(EMAIL, 'email-bestaetigen'));
  await go(`/email-bestaetigen?token=${lastToken(EMAIL, 'email-bestaetigen')}`);
  await waitForText(/ist bestätigt/);
  await login(EMAIL, PW1);
  await go('/konto/hunde'); await clickBtn('Hund hinzufügen');
  await setVal('d-name', DOG); await setVal('d-year', '2020'); await setVal('d-size', 'mittel'); await setVal('d-vacc', '2020-01-01'); await submitForm();
  await waitForText(new RegExp(DOG));
  await go('/konto/anfrage-neu');
  await setVal('q-dog', await pickFirst('q-dog'));
  await waitFor(() => evalJs(`document.querySelectorAll('#q-service option').length > 1`));
  await setVal('q-service', await pickFirst('q-service'));
  await setVal('q-start', `${day(3, 1)}T10:00`); await submitForm();
  await waitFor(async () => (await path()) === '/konto/anfragen');
  check('kupac: upit za Kennenlernen poslan', (await path()) === '/konto/anfragen');
  check('vlasnica dobiva e-mail "Neue Anfrage" s datumom u de-AT obliku', await waitFor(() => new RegExp(`Neue Anfrage[\\s\\S]*?Beginn: ${shown(3, 1)}, 10:00`).test(mailLog()), 8000));
  const customerTok = await tokenFor(EMAIL, PW1);
  const [dog] = await api('GET', '/dogsitter/v1/my/dogs', customerTok);

  // ---- pristup: kupac ne ulazi na dashboard
  await go('/dashboard');
  check('kupac na /dashboard -> preusmjeren na /', (await path()) === '/');
  await logout();

  // ---- vlasnica: upit, potvrda, bilješka
  await login('owner', OWNER_PW);
  check('vlasnica prijavljena -> /dashboard', (await path()) === '/dashboard');
  let t = await text();
  check('dashboard: broj novih upita >= 1', /[1-9]\d*\s*Neue Anfragen/.test(t), t.replace(/\n/g, ' | ').slice(0, 200));
  await go('/dashboard/anfragen');
  check('anfragen: prikazan kupac i datum', await existsIn(['UI Testkunde', `${shown(3, 1)}, 10:00`]));
  check('anfragen: bilješka vlasnice vidljiva i prazna', (await evalJs(`document.querySelector('textarea[id^=note-]').value`)) === '');
  check('anfragen: "Speichern" za bilješku je isključen dok nema izmjene', await evalJs(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Speichern').disabled`));
  await setIn(['UI Testkunde'], 'textarea', `Notiz-${rid}`);
  await clickIn(['UI Testkunde'], 'Speichern');
  check('anfragen: bilješka spremljena', await waitForText(/Gespeichert/));
  const saved = (await api('GET', '/wp/v2/inquiry?status=private&per_page=100', ownerTok)).find((q) => q.acf.owner_note === `Notiz-${rid}`);
  check('bilješka je u WordPressu (owner_note)', Boolean(saved));
  check('bilješku kupac ne vidi', !JSON.stringify(await api('GET', '/dogsitter/v1/my/inquiries', customerTok)).includes(`Notiz-${rid}`));
  await clickIn(['UI Testkunde', `${shown(3, 1)}`], 'Bestätigen');
  check('anfragen: upit nestaje iz filtra "Neu"', await waitFor(async () => !(await existsIn(['UI Testkunde', `${shown(3, 1)}`]))));
  check('kupac dobiva e-mail o promjeni statusa', await waitFor(() => mailTo('Betreff: Ihre Anfrage: Bestätigt'), 8000));
  await clickBtn('Bestätigt');
  check('anfragen: filter Bestätigt prikazuje upit', await waitFor(() => existsIn(['UI Testkunde', `${shown(3, 1)}`])));
  check('anfragen: bilješka je zadržana nakon ponovnog učitavanja', (await evalJs(`document.querySelector('textarea[id^=note-]') && [...document.querySelectorAll('textarea[id^=note-]')].some((x) => x.value === 'Notiz-${rid}')`)));

  // ---- pregled: nadolazeći termini poredani po datumu
  await go('/dashboard');
  t = await text();
  check('pregled: "Nächste Termine" s potvrđenim terminom i kupcem', /Nächste Termine/.test(t) && t.includes(`${shown(3, 1)}, 10:00`) && t.includes(`${DOG}`) && /UI Testkunde/.test(t), t.replace(/\n/g, ' | ').slice(0, 300));
  const order = JSON.parse(await evalJs(`JSON.stringify([...document.querySelectorAll('#upcoming-title + ul li')].map((li) => li.textContent.slice(0, 16)))`));
  const toKey = (s) => s.replace(/^(\d{2})\.(\d{2})\.(\d{4}), (\d{2}):(\d{2}).*$/, '$3$2$1$4$5');
  check('pregled: termini idu po datumu (najraniji prvi)', order.every((s, i) => i === 0 || toKey(order[i - 1]) <= toKey(s)), JSON.stringify(order));

  // ---- kalendar
  await go('/dashboard/kalender');
  check('kalender: ožujak (de-AT)', await calendarTo(new RegExp(`März ${Y}`)));
  const events = await evalJs(`[...document.querySelectorAll('.fc-event')].map((e) => e.textContent).join(' | ')`);
  check('kalender: potvrdjeni termin vidljiv', new RegExp(`Kennenlernen.*${DOG}|${DOG}`).test(events), events);

  // ---- kunden & hunde: podaci o psu i odobrenje
  await go('/dashboard/kunden');
  t = await text();
  const years = new Date().getFullYear() - 2020;
  check('kunden: pas s dobi umjesto godine, spolom, veličinom i cijepljenjem', t.includes(DOG) && t.includes(`${years} Jahre`) && /Hündin/.test(t) && /mittel/.test(t) && /Impfung gültig bis 01\.01\.2020 \(abgelaufen\)/.test(t), t.replace(/\n/g, ' | ').slice(t.indexOf(DOG), t.indexOf(DOG) + 200));
  await evalJs(`document.getElementById('m-${dog.id}').click()`);
  await setVal(`c-${dog.id}`, 'yes');
  await clickNear(`#m-${dog.id}`, 'Speichern');
  check('kunden: upoznavanje spremljeno', await waitForText(/Gespeichert/));

  // ---- freie tage: dan iz obrasca, dan kako ga sprema wp-admin (Ymd) i popis dulji od 100 zapisa
  await go('/dashboard/freie-tage');
  await setVal('o-from', day(3, 5)); await setVal('o-note', `Urlaub-${rid}`); await submitForm();
  check('freie tage: dan dodan', await waitFor(() => existsIn([`Urlaub-${rid}`, shown(3, 5)])));
  const adminDay = await api('POST', '/wp/v2/day_off', ownerTok, { title: `Admin-${rid}`, status: 'private', acf: { date_from: `${Y}0320`, date_to: `${Y}0322`, note: `Admin-${rid}` } });
  extraDaysOff.push(adminDay.id);
  await go('/dashboard/freie-tage');
  check('freie tage: dan spremljen kao "Ymd" (wp-admin) prikazan s datumima', await existsIn([`Admin-${rid}`, `${shown(3, 20)} – ${shown(3, 22)}`]), JSON.stringify(adminDay.acf));
  const BULK = 105;
  for (let from = 0; from < BULK; from += 15) {
    const batch = await Promise.all(Array.from({ length: Math.min(15, BULK - from) }, (_, i) => api('POST', '/wp/v2/day_off', ownerTok, { title: `Bulk-${rid}-${from + i}`, status: 'private', acf: { date_from: `${Y + 1}-01-01`, note: `Bulk-${rid}` } })));
    extraDaysOff.push(...batch.map((x) => x.id));
  }
  await go('/dashboard/freie-tage');
  const listed = await evalJs(`[...document.querySelectorAll('li.list-group-item')].filter((li) => li.textContent.includes('Bulk-${rid}')).length`);
  check(`freie tage: popis duži od 100 zapisa je potpun (${BULK})`, listed === BULK, String(listed));

  // ---- leistungen: unos cijene u de-AT obliku
  await go('/dashboard/leistungen');
  await setRowInput('Gassi', 0, '1,2,3'); await rowSave('Gassi');
  check('leistungen: neispravna cijena "1,2,3" se odbija s porukom', await waitForText(/gültigen Preis/));
  await setRowInput('Gassi', 0, '1.800,00'); await rowSave('Gassi');
  check('leistungen: "1.800,00" se sprema kao € 1.800,00 (ne € 1,80)', await waitForText(/Gespeichert/));
  const afterCents = (await api('GET', '/wp/v2/service?per_page=50')).find((s) => s.acf.service_key === 'WALK').acf.price_cents;
  check('leistungen: u bazi je 180000 centi', afterCents === 180000, String(afterCents));
  await setRowInput('Gassi', 0, euro(originalCents + 100)); await rowSave('Gassi');
  await waitForText(/Gespeichert/);
  await go('/leistungen');
  check(`cijena promijenjena na javnoj stranici (€ ${euro(originalCents + 100)})`, new RegExp(`€\\s${euro(originalCents + 100)}`).test(await text()));
  await go('/dashboard/leistungen');
  await setRowInput('Gassi', 0, euro(originalCents)); await rowSave('Gassi');
  await waitForText(/Gespeichert/);
  await go('/leistungen');
  check(`cijena vraćena (€ ${euro(originalCents)})`, new RegExp(`€\\s${euro(originalCents)}`).test(await text()));
  await logout();

  // ---- kupac: sve usluge dostupne, procjena cijene, slobodni i zauzeti dani
  await login(EMAIL, PW1);
  await go('/konto');
  check('/konto: status upoznavanja je „passt zu Meda“', /passt zu Meda/.test(await text()));
  await go('/konto/anfragen');
  t = await text();
  check('moji termini: "Nächste Termine" s potvrđenim terminom', /Nächste Termine/.test(t) && t.includes(`${shown(3, 1)}, 10:00`), t.replace(/\n/g, ' | ').slice(0, 200));
  await go('/konto/hunde');
  await clickBtn('Bearbeiten');
  check('odobren pas: upozorenje u obrascu', await waitForText(/erneut bestätigt/));
  await submitForm();
  await waitFor(() => evalJs(`!document.getElementById('d-name')`));
  await idle();
  const formClosed = await evalJs(`!document.getElementById('d-name') && !document.querySelector('.alert-danger')`);
  check('spremanje bez promjene kroz obrazac: uspjelo i upoznavanje ostaje', formClosed && /passt zu Meda/.test(await text()));
  await go('/konto/anfrage-neu');
  await setVal('q-dog', await pickFirst('q-dog'));
  await waitFor(() => evalJs(`document.querySelectorAll('#q-service option').length > 2`));
  const n = await evalJs(`document.querySelectorAll('#q-service option').length`);
  check(`nakon upoznavanja: sve usluge ponudjene (${activeServices} + prazno)`, n === activeServices + 1, String(n));
  const walkValue = await evalJs(`[...document.querySelectorAll('#q-service option')].find((o) => /Gassi/.test(o.textContent)).value`);
  await setVal('q-service', walkValue);
  await setVal('q-start', `${day(3, 4)}T10:00`); await setVal('q-end', `${day(3, 4)}T12:00`);
  check(`procjena cijene: 2 sata Gassi = ca. € ${euro(originalCents * 2)}`, await waitForText(new RegExp(`Voraussichtlicher Preis: ca\\. €\\s${euro(originalCents * 2)}`)), (await text()).slice(-250).replace(/\n/g, ' '));
  await setVal('q-end', '');
  await setVal('q-start', `${day(3, 5)}T10:00`);
  check('slobodan dan: upozorenje prije slanja', await waitForText(/keine Betreuung möglich/));
  check('slobodan dan: slanje je onemogućeno', await evalJs(`[...document.querySelectorAll('form button')].find((b) => /Anfrage senden/.test(b.textContent)).disabled`));
  await setVal('q-start', `${day(3, 1)}T10:00`);
  check('zauzet dan: samo upozorenje (slanje je moguće)', (await waitForText(/bereits einen bestätigten Termin/)) && !(await evalJs(`[...document.querySelectorAll('form button')].find((b) => /Anfrage senden/.test(b.textContent)).disabled`)));
  await setVal('q-start', `${day(3, 6)}T10:00`);
  check('slobodan termin: bez upozorenja', await waitFor(async () => !/keine Betreuung möglich|bereits einen bestätigten Termin/.test(await text())));
  await submitForm();
  await waitFor(async () => (await path()) === '/konto/anfragen');
  check('drugi dan: upit prihvacen', (await path()) === '/konto/anfragen');
  await logout();

  // ---- vlasnica: završava upoznavanje (Erledigt), potvrđuje Gassi; kalendar prikazuje Gassi
  await login('owner', OWNER_PW);
  await go('/dashboard/anfragen');
  await clickBtn('Bestätigt');
  await waitFor(() => existsIn([DOG, shown(3, 1)]));
  await clickIn([DOG, shown(3, 1)], 'Erledigt');
  await waitFor(async () => !(await existsIn([DOG, shown(3, 1)])));
  await clickBtn('Neu');
  check('Gassi upit je u "Neu"', await waitFor(() => existsIn([DOG, 'Gassi gehen'])));
  await clickIn([DOG, 'Gassi gehen'], 'Bestätigen');
  await waitFor(async () => !(await existsIn([DOG, 'Gassi gehen'])));
  await go('/dashboard/kalender');
  await calendarTo(new RegExp(`März ${Y}`));
  const ev2 = await evalJs(`[...document.querySelectorAll('.fc-event')].map((e) => e.textContent).join(' | ')`);
  check('kalender: potvrdjeni Gassi (06.03.) vidljiv nakon upoznavanja', ev2.includes(`Gassi gehen – ${DOG}`), ev2);
  check('kalender: zavrseno upoznavanje (Erledigt) vise nije prikazano', !ev2.includes(`Kennenlernen & Verträglichkeitscheck – ${DOG}`) && !new RegExp(`Kennenlernen[^|]*${DOG}`).test(ev2), ev2);

  // ---- zastarjela kartica: kupac otkaže, a vlasnica zatim klikne "Bestätigen"
  const meet = services.find((s) => s.acf.service_key === 'MEET_AND_GREET');
  const stale = await api('POST', '/dogsitter/v1/my/inquiries', customerTok, { dog_id: dog.id, service_id: meet.id, start_at: `${day(3, 8)} 10:00` });
  await go('/dashboard/anfragen');
  await waitFor(() => existsIn([DOG, shown(3, 8)]));
  await api('POST', `/dogsitter/v1/my/inquiries/${stale.id}/cancel`, customerTok);
  await clickIn([DOG, shown(3, 8)], 'Bestätigen');
  check('otkazan upit se ne moze potvrditi: poruka na dashboardu', await waitForText(/wurde storniert/));
  const after = (await api('GET', '/dogsitter/v1/my/inquiries', customerTok)).find((i) => i.id === stale.id);
  check('otkazan upit ostaje storniert', after.status === 'storniert', after.status);

  // ---- starija stranica "Kunden": spremanje napomene ne smije vratiti ponisteno upoznavanje
  await go('/dashboard/kunden');
  await api('PUT', `/dogsitter/v1/my/dogs/${dog.id}`, customerTok, { breed: 'Kangal' });
  await setVal(`n-${dog.id}`, 'Notiz');
  await clickNear(`#n-${dog.id}`, 'Speichern');
  await waitForText(/Gespeichert/);
  const [changedDog] = await api('GET', '/dogsitter/v1/my/dogs', customerTok);
  check('spremljena napomena ne vraca upoznavanje', changedDog.meet_and_greet_done === false && changedDog.compatible_with_meda === 'pending', changedDog.compatible_with_meda);
  check('red nakon spremanja pokazuje stvarno stanje', await evalJs(`document.getElementById('m-${dog.id}').checked === false && document.getElementById('c-${dog.id}').value === 'pending' && document.getElementById('n-${dog.id}').value === 'Notiz'`));

  // ---- čišćenje vlastitog slobodnog dana
  await go('/dashboard/freie-tage');
  await clickIn([`Urlaub-${rid}`], 'Entfernen');
  check('freie tage: dan uklonjen', await waitFor(async () => !(await existsIn([`Urlaub-${rid}`]))));
} finally {
  // Cijena usluge i probni dani vraćaju se uvijek, i kad test pukne usred toka.
  await api('POST', `/wp/v2/service/${gassi.id}`, ownerTok, { acf: { service_key: gassi.acf.service_key, requires_meet_and_greet: gassi.acf.requires_meet_and_greet, sort_order: gassi.acf.sort_order, price_cents: originalCents, unit_note: gassi.acf.unit_note, is_active: gassi.acf.is_active } });
  for (let i = 0; i < extraDaysOff.length; i += 15) {
    await Promise.all(extraDaysOff.slice(i, i + 15).map((id) => api('DELETE', `/wp/v2/day_off/${id}?force=true`, ownerTok)));
  }
}
const left = (await api('GET', `/wp/v2/day_off?status=private&per_page=100&search=${rid}`, ownerTok)).length;
check('očišćeno: nema probnih slobodnih dana', left === 0, String(left));
const finalCents = (await api('GET', '/wp/v2/service?per_page=50')).find((s) => s.acf.service_key === 'WALK').acf.price_cents;
check('očišćeno: cijena Gassi je kao prije testa', finalCents === originalCents, `${finalCents} / ${originalCents}`);

b.finish(`BROWSER 7.3 (korisnik ${EMAIL})`, cleanupTestUsers);
