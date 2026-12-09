import { cleanupTestUsers } from './cleanup.mjs';
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const APP = 'http://localhost:3000';
const WP = 'http://localhost:8080/wp-json';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`); };

const rid = Date.now().toString().slice(-7);
const EMAIL = `ui${rid}@test.invalid`;
const PW1 = 'Test-Passwort-A1';
const PW2 = 'Neues-Passwort-B2';
const mailLog = () => execSync('docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log', { maxBuffer: 1 << 26 }).toString();
const lastToken = (route) => {
  const re = new RegExp(`An: ${EMAIL.replace('.', '\\.')}[\\s\\S]*?${route}\\?token=([0-9a-f]{64})`, 'g');
  let m, last = null;
  while ((m = re.exec(mailLog()))) last = m[1];
  return last;
};

cleanupTestUsers(); // početno stanje bez ostataka prethodnih testova
const profile = mkdtempSync(join(tmpdir(), 'edge-test-'));
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=9224', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch('http://127.0.0.1:9224/json')).json(); if (targets.find((t) => t.type === 'page')) break; } catch { /* Edge još nije spreman: ponovi */ }
  await sleep(500);
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const go = async (path, wait = 2200) => { await send('Page.navigate', { url: APP + path }); await sleep(wait); };
const text = () => evalJs('document.body.innerText');
const setVal = (idv, value) => evalJs(`(() => { const el = document.getElementById('${idv}'); const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return true; })()`);
const clickBtn = (label) => evalJs(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`);
const submitForm = () => evalJs(`document.querySelector('form button:not([type=button])').click()`);

await send('Page.enable'); await send('Runtime.enable');
await evalJs('0');

// --- registracija
await go('/registrieren');
await setVal('r-name', 'UI Testkunde'); await setVal('r-email', EMAIL); await setVal('r-password', PW1);
await submitForm(); await sleep(2500);
check('registracija: poruka o potvrdi e-maila', /Bitte prüfen Sie Ihr E-Mail-Postfach/.test(await text()));
const vt = lastToken('email-bestaetigen');
check('e-mail s linkom /email-bestaetigen?token= stigao', Boolean(vt));

// --- potvrda e-maila (StrictMode u dev serveru: token se ne smije potrositi dvaput)
await go(`/email-bestaetigen?token=${vt}`, 3000);
check('potvrda e-maila: uspjeh (i pod StrictModeom)', /ist bestätigt/.test(await text()), (await text()).slice(0, 120));
await go(`/email-bestaetigen?token=${vt}`, 2500);
check('potvrda e-maila: link je jednokratan', /ungültig oder abgelaufen/.test(await text()));

// --- prijava
await go('/anmelden');
await setVal('username', EMAIL); await setVal('password', PW1); await submitForm(); await sleep(3000);
check('prijava kupca -> /konto', (await evalJs('location.pathname')) === '/konto', await evalJs('location.pathname'));
check('/konto: bez bannera o potvrdi (e-mail je potvrden)', !/Bitte bestätigen Sie Ihre E-Mail-Adresse/.test(await text()));

// --- bez psa
await go('/konto/anfrage-neu');
check('anfrage-neu bez psa: poziv da se pas prvo unese', /legen Sie zuerst einen Hund an/.test(await text()));

// --- pas
await go('/konto/hunde');
await clickBtn('Hund hinzufügen'); await sleep(300);
await setVal('d-name', 'Rex'); await setVal('d-breed', 'Mischling'); await setVal('d-year', '2020'); await setVal('d-size', 'mittel');
await submitForm(); await sleep(2500);
let t = await text();
check('pas spremljen i prikazan', /Rex/.test(t) && /Kennenlernen noch offen/.test(t));

// --- skica novog psa ne smije prebrisati postojeceg
await clickBtn('Hund hinzufügen'); await sleep(300);
await setVal('d-name', 'Skizze');
check('uz otvoren obrazac nema gumba "Bearbeiten"', (await clickBtn('Bearbeiten')) === false);
await clickBtn('Abbrechen'); await sleep(300);
await clickBtn('Bearbeiten'); await sleep(300);
const formName = await evalJs(`document.getElementById('d-name').value`);
check('"Bearbeiten" puni obrazac podacima tog psa, ne skicom', formName === 'Rex', formName);
await clickBtn('Abbrechen'); await sleep(300);

// --- novi upit: samo Kennenlernen je ponudjen
await go('/konto/anfrage-neu');
await setVal('q-dog', await evalJs(`document.querySelector('#q-dog option:not([value=""])').value`)); await sleep(500);
const opts = JSON.parse(await evalJs(`JSON.stringify([...document.querySelectorAll('#q-service option')].map((o) => o.textContent))`));
check('usluge osim upoznavanja skrivene (UX)', opts.length === 2 && /Kennenlernen/.test(opts[1]) && /kostenlos/.test(opts[1]), JSON.stringify(opts));
check('objasnjenje zasto su skrivene', /erst nach dem Kennenlernen/.test(await text()));
await setVal('q-service', await evalJs(`document.querySelector('#q-service option:not([value=""])').value`));
await setVal('q-start', '2027-03-01T10:00');
await submitForm(); await sleep(3000);
check('upit poslan -> /konto/anfragen', (await evalJs('location.pathname')) === '/konto/anfragen', await evalJs('location.pathname'));
t = await text();
check('upit na popisu: datum "01.03.2027, 10:00" i status Neu', /01\.03\.2027, 10:00/.test(t) && /Neu/.test(t), t.slice(0, 200).replace(/\n/g, ' | '));

// --- backend svejedno odbija: izravni poziv za Gassi -> 409
const direct = await evalJs(`(async () => {
  const auth = JSON.parse(localStorage.getItem('dogsitter.auth'));
  const h = { Authorization: 'Bearer ' + auth.token, 'Content-Type': 'application/json' };
  const dogs = await (await fetch('${WP}/dogsitter/v1/my/dogs', { headers: h })).json();
  const services = await (await fetch('${WP}/wp/v2/service?per_page=20')).json();
  const walk = services.find((s) => s.acf.service_key === 'WALK');
  const r = await fetch('${WP}/dogsitter/v1/my/inquiries', { method: 'POST', headers: h, body: JSON.stringify({ dog_id: dogs[0].id, service_id: walk.id, start_at: '2027-03-02 10:00' }) });
  return r.status + ' ' + (await r.json()).code;
})()`);
check('izravni poziv: Gassi bez upoznavanja -> 409 meet_and_greet_required', direct === '409 meet_and_greet_required', direct);

// --- otkazivanje
await evalJs('window.confirm = () => true');
await clickBtn('Stornieren'); await sleep(2500);
check('otkazivanje: status Storniert', /Storniert/.test(await text()));

// --- Passwort vergessen (UI)
await clickBtn('Abmelden'); await sleep(800);
await go('/passwort-vergessen');
await setVal('f-email', EMAIL); await submitForm(); await sleep(2500);
check('forgot: opcenita poruka', /Falls ein Konto mit dieser Adresse existiert/.test(await text()));
const rt = lastToken('passwort-zuruecksetzen');
check('forgot: e-mail s linkom stigao', Boolean(rt));
await go(`/passwort-zuruecksetzen?token=${rt}`);
await setVal('n-password', PW2); await submitForm(); await sleep(2500);
check('reset: lozinka promijenjena', /Ihr Passwort wurde geändert/.test(await text()));
await go('/passwort-zuruecksetzen?token=' + rt); await setVal('n-password', 'Treca-Lozinka-C3'); await submitForm(); await sleep(2000);
check('reset: link je jednokratan', /ungültig oder abgelaufen|Bitte fordern Sie einen neuen/.test(await text()));
await go('/anmelden');
await setVal('username', EMAIL); await setVal('password', PW1); await submitForm(); await sleep(2000);
check('stara lozinka odbijena', /falsch/.test(await text()));
await setVal('password', PW2); await submitForm(); await sleep(3000);
check('nova lozinka: prijava -> /konto', (await evalJs('location.pathname')) === '/konto');

console.log(`=== BROWSER 7.2: neuspjeha ${fails} (korisnik ${EMAIL}) ===`);
ws.close(); edge.kill();
cleanupTestUsers();
process.exit(0);
