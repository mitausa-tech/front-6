// Faza 6: zaštićene rute, prijava, pokvaren token, povratak na traženu stranicu. Treba dev server (npm run web) na :3000.
import { adminPassword, launch } from './lib/browser.mjs';

const PW = adminPassword();
const b = await launch({ port: 9226 });
const { check, evalJs, go, setVal, submitForm, waitFor, idle, text, login, logout } = b;
const path = () => evalJs('location.pathname');

await go('/dashboard');
check('/dashboard bez prijave preusmjerava na /anmelden', (await path()) === '/anmelden');
await go('/konto');
check('/konto bez prijave preusmjerava na /anmelden', (await path()) === '/anmelden');

await setVal('username', 'owner'); await setVal('password', 'pogresna-lozinka'); await submitForm();
await waitFor(() => evalJs(`Boolean(document.querySelector('.alert-danger'))`));
const errText = await evalJs(`document.querySelector('.alert-danger')?.textContent`);
check('pogresna lozinka: greska kao obican tekst na de-AT', errText === 'E-Mail-Adresse oder Passwort ist falsch.', JSON.stringify(errText));
check('pogresna lozinka: nema tokena u localStorage', (await evalJs(`localStorage.getItem('dogsitter.auth')`)) === null);

await setVal('username', 'owner'); await setVal('password', PW); await submitForm();
await waitFor(async () => (await path()) === '/dashboard'); await idle();
check('prijava vlasnice -> /dashboard', (await path()) === '/dashboard', await path());
const stored = JSON.parse((await evalJs(`localStorage.getItem('dogsitter.auth')`)) || '{}');
check('localStorage: token + role=owner + emailVerified=true', Boolean(stored.token) && stored.role === 'owner' && stored.emailVerified === true, `role=${stored.role}`);
check('dashboard prikazan (owner)', /Übersicht/.test(await text()));
await go('/konto');
check('owner na /konto (customer-ruta) -> preusmjeren na /', (await path()) === '/');
await go('/dashboard');
check('nakon reloada prijava ostaje (validate + me)', (await path()) === '/dashboard');

// pokvaren token: validate vraca 403 jwt_auth_invalid_token -> odjava i /anmelden
await evalJs(`(() => { const a = JSON.parse(localStorage.getItem('dogsitter.auth')); a.token = a.token.slice(0, -4) + 'AAAA'; localStorage.setItem('dogsitter.auth', JSON.stringify(a)); })()`);
await go('/dashboard');
await waitFor(async () => (await path()) === '/anmelden', 10000);
check('pokvaren token -> odjava i /anmelden', (await path()) === '/anmelden', await path());
check('pokvaren token -> localStorage ociscen', (await evalJs(`localStorage.getItem('dogsitter.auth')`)) === null);

// nakon prijave korisnik dolazi na stranicu koju je tražio (s upitom u adresi), a ne na početnu stranicu računa
await logout();
await go('/dashboard/kalender?ansicht=monat');
check('tražena zaštićena stranica -> /anmelden', (await path()) === '/anmelden');
await login('owner', PW);
const landed = await evalJs('location.pathname + location.search');
check('nakon prijave: povratak na /dashboard/kalender?ansicht=monat', landed === '/dashboard/kalender?ansicht=monat', landed);
await logout();
await login('owner', PW);
check('prijava bez tražene stranice -> /dashboard', (await path()) === '/dashboard', await path());

await logout();
await go('/nema-me');
check('nepoznata ruta -> 404 stranica', /404/.test(await text()));

b.finish('BROWSER');
