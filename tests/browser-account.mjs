// Faza 7.2: registracija -> potvrda e-maila -> prijava -> pas -> upit -> otkazivanje -> nova lozinka. Treba dev server (npm run web) na :3000.
import { cleanupTestUsers } from './cleanup.mjs';
import { launch, lastToken, WP } from './lib/browser.mjs';

const rid = Date.now().toString().slice(-7);
const EMAIL = `ui${rid}@test.invalid`;
const PW1 = 'Test-Passwort-A1';
const PW2 = 'Neues-Passwort-B2';

cleanupTestUsers(); // početno stanje bez ostataka prethodnih testova
const b = await launch({ port: 9224 });
const { check, evalJs, go, setVal, clickBtn, submitForm, text, waitFor, waitForText, idle } = b;
const path = () => evalJs('location.pathname');
const startDate = `${new Date().getFullYear() + 5}-03-01`;

// --- registracija
await go('/registrieren');
await setVal('r-name', 'UI Testkunde'); await setVal('r-email', EMAIL); await setVal('r-password', PW1); await setVal('r-phone', 'abc');
await submitForm();
check('registracija: neispravan telefon se odbija porukom', await waitForText(/gültige Telefonnummer/));
await setVal('r-phone', '+43 660 1234567');
await submitForm();
check('registracija: poruka o potvrdi e-maila', await waitForText(/Bitte prüfen Sie Ihr E-Mail-Postfach/));
await waitFor(() => lastToken(EMAIL, 'email-bestaetigen'));
const vt = lastToken(EMAIL, 'email-bestaetigen');
check('e-mail s linkom /email-bestaetigen?token= stigao', Boolean(vt));

// --- potvrda e-maila (StrictMode u dev serveru: token se ne smije potrošiti dvaput)
await go(`/email-bestaetigen?token=${vt}`);
check('potvrda e-maila: uspjeh (i pod StrictModeom)', await waitForText(/ist bestätigt/), (await text()).slice(0, 120).replace(/\n/g, ' '));
await go(`/email-bestaetigen?token=${vt}`);
check('potvrda e-maila: link je jednokratan', await waitForText(/ungültig oder abgelaufen/));

// --- prijava
await b.login(EMAIL, PW1);
check('prijava kupca -> /konto', (await path()) === '/konto', await path());
check('/konto: bez bannera o potvrdi (e-mail je potvrden)', !/Bitte bestätigen Sie Ihre E-Mail-Adresse/.test(await text()));
check('/konto: bez pasa poziv da se pas prvo unese', /noch keinen Hund angelegt/.test(await text()));

// --- bez psa
await go('/konto/anfrage-neu');
check('anfrage-neu bez psa: poziv da se pas prvo unese', /legen Sie zuerst einen Hund an/.test(await text()));

// --- pas
await go('/konto/hunde');
await clickBtn('Hund hinzufügen');
await setVal('d-name', 'Rex'); await setVal('d-breed', 'Mischling'); await setVal('d-year', '2020'); await setVal('d-size', 'mittel');
await submitForm();
await waitForText(/Kennenlernen noch offen/);
let t = await text();
const years = new Date().getFullYear() - 2020;
check('pas spremljen i prikazan', /Rex/.test(t) && /Kennenlernen noch offen/.test(t));
check(`pas: dob umjesto godine rođenja (${years} Jahre)`, t.includes(`${years} Jahre`) && !/·\s*2020\b/.test(t), t.replace(/\n/g, ' | ').slice(0, 200));
await go('/konto');
t = await text();
check('/konto: pas sa statusom upoznavanja i gumbom za upit', /Rex/.test(t) && /Kennenlernen noch offen/.test(t) && /Kennenlernen anfragen/.test(t), t.replace(/\n/g, ' | ').slice(0, 300));

// --- skica novog psa ne smije prebrisati postojeceg
await go('/konto/hunde');
await clickBtn('Hund hinzufügen');
await setVal('d-name', 'Skizze');
check('uz otvoren obrazac nema gumba "Bearbeiten"', (await clickBtn('Bearbeiten')) === false);
await clickBtn('Abbrechen');
await clickBtn('Bearbeiten');
const formName = await evalJs(`document.getElementById('d-name')?.value`);
check('"Bearbeiten" puni obrazac podacima tog psa, ne skicom', formName === 'Rex', formName);
await clickBtn('Abbrechen');

// --- novi upit: samo Kennenlernen je ponudjen
await go('/konto/anfrage-neu');
await setVal('q-dog', await evalJs(`document.querySelector('#q-dog option:not([value=""])').value`));
await waitFor(() => evalJs(`document.querySelectorAll('#q-service option').length > 1`));
const opts = JSON.parse(await evalJs(`JSON.stringify([...document.querySelectorAll('#q-service option')].map((o) => o.textContent))`));
check('usluge osim upoznavanja skrivene (UX)', opts.length === 2 && /Kennenlernen/.test(opts[1]) && /kostenlos/.test(opts[1]), JSON.stringify(opts));
check('objasnjenje zasto su skrivene', /erst nach dem Kennenlernen/.test(await text()));
check('obrazac za upit navodi pravilo otkazivanja (24 h, 50 %)', /24 Stunden vor Beginn kostenlos stornierbar, danach fallen 50 % des Preises an/.test(await text()));
check('početak se ne može odabrati u prošlosti (min)', /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(await evalJs(`document.getElementById('q-start').min`)));
await setVal('q-service', await evalJs(`document.querySelector('#q-service option:not([value=""])').value`));
await setVal('q-start', `${startDate}T10:00`);
await submitForm();
await waitFor(async () => (await path()) === '/konto/anfragen');
check('upit poslan -> /konto/anfragen', (await path()) === '/konto/anfragen', await path());
await idle();
t = await text();
const [y, m, d] = startDate.split('-');
check('upit na popisu: datum i status Neu', t.includes(`${d}.${m}.${y}, 10:00`) && /Neu/.test(t), t.slice(0, 200).replace(/\n/g, ' | '));

// --- backend svejedno odbija: izravni poziv za Gassi -> 409
const direct = await evalJs(`(async () => {
  const auth = JSON.parse(localStorage.getItem('dogsitter.auth'));
  const h = { Authorization: 'Bearer ' + auth.token, 'Content-Type': 'application/json' };
  const dogs = await (await fetch('${WP}/dogsitter/v1/my/dogs', { headers: h })).json();
  const services = await (await fetch('${WP}/wp/v2/service?per_page=50')).json();
  const walk = services.find((s) => s.acf.service_key === 'WALK');
  const r = await fetch('${WP}/dogsitter/v1/my/inquiries', { method: 'POST', headers: h, body: JSON.stringify({ dog_id: dogs[0].id, service_id: walk.id, start_at: '${y}-03-02 10:00' }) });
  return r.status + ' ' + (await r.json()).code;
})()`);
check('izravni poziv: Gassi bez upoznavanja -> 409 meet_and_greet_required', direct === '409 meet_and_greet_required', direct);

// --- otkazivanje
await evalJs('window.confirm = () => true');
await clickBtn('Stornieren');
check('otkazivanje: status Storniert', await waitForText(/Storniert/));

// --- Passwort vergessen (UI)
await clickBtn('Abmelden');
await go('/passwort-vergessen');
await setVal('f-email', EMAIL); await submitForm();
check('forgot: opcenita poruka', await waitForText(/Falls ein Konto mit dieser Adresse existiert/));
await waitFor(() => lastToken(EMAIL, 'passwort-zuruecksetzen'));
const rt = lastToken(EMAIL, 'passwort-zuruecksetzen');
check('forgot: e-mail s linkom stigao', Boolean(rt));
await go(`/passwort-zuruecksetzen?token=${rt}`);
await setVal('n-password', PW2); await submitForm();
check('reset: lozinka promijenjena', await waitForText(/Ihr Passwort wurde geändert/));
await go(`/passwort-zuruecksetzen?token=${rt}`);
await setVal('n-password', 'Treca-Lozinka-C3'); await submitForm();
check('reset: link je jednokratan', await waitForText(/ungültig oder abgelaufen|Bitte fordern Sie einen neuen/));
await go('/anmelden');
await setVal('username', EMAIL); await setVal('password', PW1); await submitForm();
check('stara lozinka odbijena', await waitForText(/falsch/));
await setVal('password', PW2); await submitForm();
await waitFor(async () => (await path()) === '/konto');
check('nova lozinka: prijava -> /konto', (await path()) === '/konto');

b.finish(`BROWSER 7.2 (korisnik ${EMAIL})`, cleanupTestUsers);
