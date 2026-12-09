// Faza 7.3 / kontrolna točka 7: cijeli tok kupac + vlasnica + kalendar. Treba dev server (npm run web) na :3000.
// Test dira samo vlastite zapise (kupac ui<broj>@test.invalid, pas "Rex<broj>", dani s bilješkom "...-<broj>"); cijena usluge koju
// privremeno mijenja uvijek se vraća na izvornu vrijednost (i ako test pukne usred toka). Datumi su 5 godina unaprijed.
import { cleanupTestUsers } from './cleanup.mjs';
import { adminPassword, api, euro, lastToken, launch, mailLog, ownerToken, tokenFor } from './lib/browser.mjs';

const rid = Date.now().toString().slice(-7);
const EMAIL = `ui${rid}@test.invalid`;
const PHONE = '+43 660 5551234';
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
  await setVal('r-name', 'UI Testkunde'); await setVal('r-email', EMAIL); await setVal('r-phone', PHONE); await setVal('r-password', PW1); await submitForm();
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
  check('anfragen: uz kupca je njegov telefon', await existsIn(['UI Testkunde', `Telefon: ${PHONE}`]));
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
  const me = await api('GET', '/dogsitter/v1/me', customerTok);
  check('kunden: telefon kupca iz registracije prikazan', (await evalJs(`document.getElementById('p-${me.id}')?.value`)) === PHONE);
  await setVal(`p-${me.id}`, '+43 664 7778899');
  await clickNear(`#p-${me.id}`, 'Speichern');
  await waitForText(/Gespeichert/);
  check('kunden: vlasnica mijenja telefon, sprema se u WordPressu', (await api('GET', `/wp/v2/users/${me.id}?context=edit`, ownerTok)).phone === '+43 664 7778899');
  await setVal(`p-${me.id}`, 'nije broj');
  await clickNear(`#p-${me.id}`, 'Speichern');
  check('kunden: neispravan telefon se odbija porukom', await waitForText(/gültige Telefonnummer/));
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

  // ---- kasno otkazivanje: potvrđeni termin za 2 sata -> naknada 50 % (kupac vidi iznos prije i poslije, vlasnica ga vidi)
  const viennaIn = (hours) => new Date(Date.now() + hours * 3600000).toLocaleString('sv-SE', { timeZone: 'Europe/Vienna' }).slice(0, 16);
  const lateInq = await api('POST', '/dogsitter/v1/my/inquiries', customerTok, { dog_id: dog.id, service_id: gassi.id, start_at: viennaIn(2), message: `Fee-${rid}` });
  const earlyInq = await api('POST', '/dogsitter/v1/my/inquiries', customerTok, { dog_id: dog.id, service_id: gassi.id, start_at: `${day(4, 10)} 10:00`, message: `Free-${rid}` });
  await api('POST', `/wp/v2/inquiry/${lateInq.id}`, ownerTok, { inquiry_status: [(await api('GET', '/wp/v2/inquiry_status', ownerTok)).find((s) => s.slug === 'bestaetigt').id] });
  await api('POST', `/wp/v2/inquiry/${earlyInq.id}`, ownerTok, { inquiry_status: [(await api('GET', '/wp/v2/inquiry_status', ownerTok)).find((s) => s.slug === 'bestaetigt').id] });
  const fee = Math.round(originalCents / 2);
  await logout();
  await login(EMAIL, PW1);
  await go('/konto/anfragen');
  check('kupac: termin za 2 h upozorava na naknadu prije otkazivanja', await existsIn([`Fee-${rid}`, `Stornogebühr von €\u00a0${euro(fee)} an (50 % des Preises)`]), euro(fee));
  check('kupac: termin za više od 24 h je „kostenlos stornierbar“', await existsIn([`Free-${rid}`, 'Kostenlos stornierbar bis 24 Stunden vor Beginn']));
  await evalJs('window.__confirmMsg = null; window.confirm = (m) => { window.__confirmMsg = m; return true; }');
  await clickIn([`Fee-${rid}`], 'Stornieren');
  check('kupac: potvrda otkazivanja navodi iznos naknade', await waitFor(() => evalJs(`window.__confirmMsg`)) && (await evalJs('window.__confirmMsg')).includes(`€\u00a0${euro(fee)}`), await evalJs('window.__confirmMsg'));
  check('kupac: nakon otkazivanja prikazana je naknada', await waitFor(() => existsIn([`Fee-${rid}`, `Stornogebühr: €\u00a0${euro(fee)}`])));
  await clickIn([`Free-${rid}`], 'Stornieren');
  check('kupac: otkazivanje u roku je besplatno (bez naknade)', await waitFor(async () => (await existsIn([`Free-${rid}`, 'Storniert'])) && !(await existsIn([`Free-${rid}`, 'Stornogebühr:']))));
  await logout();
  await login('owner', OWNER_PW);
  await go('/dashboard/anfragen');
  await clickBtn('Storniert');
  check('vlasnica: naknada pri otkazivanju vidljiva na kartici', await waitFor(() => existsIn([`Fee-${rid}`, `Stornogebühr: €\u00a0${euro(fee)}`])));
  check('e-mail vlasnici navodi Stornogebühr za ovaj upit', new RegExp(`${DOG}[\\s\\S]{0,400}?Stornogeb\\S+ €\\s${euro(fee)} \\(50 %`).test(mailLog()));

  // ---- naknada koju je kupac vidio je ugovor: ako je granica od 24 h prešla otkako je stranica učitana, poslužitelj traži novu potvrdu
  const bestaetigtId = (await api('GET', '/wp/v2/inquiry_status', ownerTok)).find((s2) => s2.slug === 'bestaetigt').id;
  const staleInq = await api('POST', '/dogsitter/v1/my/inquiries', customerTok, { dog_id: dog.id, service_id: gassi.id, start_at: viennaIn(3), message: `Stale-${rid}` });
  await api('POST', `/wp/v2/inquiry/${staleInq.id}`, ownerTok, { inquiry_status: [bestaetigtId] });
  const refused = await api('POST', `/dogsitter/v1/my/inquiries/${staleInq.id}/cancel`, customerTok, { expected_fee_cents: 0 });
  check('cancel s „besplatno“ koje više ne vrijedi -> 409 cancel_fee_changed', refused.code === 'cancel_fee_changed', JSON.stringify(refused).slice(0, 120));
  check('...i termin ostaje potvrđen', (await api('GET', '/dogsitter/v1/my/inquiries', customerTok)).find((i) => i.id === staleInq.id).status === 'bestaetigt');
  const accepted = await api('POST', `/dogsitter/v1/my/inquiries/${staleInq.id}/cancel`, customerTok, { expected_fee_cents: fee });
  check('cancel s točnim iznosom naknade prolazi', accepted.status === 'storniert' && accepted.cancellation_fee_cents === fee, JSON.stringify(accepted).slice(0, 120));

  // upit za Gassi koji će ostati „neu“ dok pas ne izgubi upoznavanje (stvara se dok je pas još odobren)
  const pendingWalk = await api('POST', '/dogsitter/v1/my/inquiries', customerTok, { dog_id: dog.id, service_id: gassi.id, start_at: `${day(5, 9)} 10:00`, message: `Block-${rid}` });

  // ---- starija stranica "Kunden": spremanje napomene ne smije vratiti ponisteno upoznavanje
  await go('/dashboard/kunden');
  await api('PUT', `/dogsitter/v1/my/dogs/${dog.id}`, customerTok, { breed: 'Kangal' });
  await setVal(`n-${dog.id}`, 'Notiz');
  await clickNear(`#n-${dog.id}`, 'Speichern');
  await waitForText(/Gespeichert/);
  const [changedDog] = await api('GET', '/dogsitter/v1/my/dogs', customerTok);
  check('spremljena napomena ne vraca upoznavanje', changedDog.meet_and_greet_done === false && changedDog.compatible_with_meda === 'pending', changedDog.compatible_with_meda);
  check('red nakon spremanja pokazuje stvarno stanje', await evalJs(`document.getElementById('m-${dog.id}').checked === false && document.getElementById('c-${dog.id}').value === 'pending' && document.getElementById('n-${dog.id}').value === 'Notiz'`));

  // ---- pas je izgubio upoznavanje (izmjena kupca gore): neu se ne može potvrditi, potvrđeni se označava, vlasnica može otkazati
  await go('/dashboard/anfragen');
  check('neu za psa bez upoznavanja: „Bestätigen“ je isključen s objašnjenjem', await existsIn([`Block-${rid}`, 'Kann nicht bestätigt werden']) && (await evalJs(`(() => { const c = [...document.querySelectorAll('.card')].find((x) => x.textContent.includes('Block-${rid}')); return [...c.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Bestätigen').disabled; })()`)));
  const blocked = await api('POST', `/wp/v2/inquiry/${pendingWalk.id}`, ownerTok, { inquiry_status: [bestaetigtId] });
  check('backend takoder odbija potvrdu (409 meet_and_greet_required)', blocked.code === 'meet_and_greet_required', JSON.stringify(blocked).slice(0, 100));
  await clickBtn('Bestätigt');
  check('potvrđeni upit za psa bez upoznavanja je označen upozorenjem', await waitFor(() => existsIn([DOG, `${shown(3, 6)}`, 'Der Termin ist bestätigt, aber der Hund hat das Kennenlernen nicht (mehr) bestanden'])));
  await evalJs('window.confirm = () => true');
  await clickIn([DOG, shown(3, 6)], 'Stornieren');
  check('vlasnica otkazuje potvrđeni termin (iznimka i nakon početka)', await waitFor(async () => !(await existsIn([DOG, shown(3, 6)]))));
  check('kupac dobiva e-mail o otkazivanju od vlasnice', await waitFor(() => mailTo('Betreff: Ihre Anfrage: Storniert'), 8000));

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
