import { fileURLToPath } from 'node:url';
import { cleanupTestUsers } from './cleanup.mjs';
import { spawn, execSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const APP = 'http://localhost:3000';
const WP = 'http://localhost:8080/wp-json';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`); };

import { readFileSync } from 'node:fs';
const ADMIN_PW = readFileSync('' + ROOT + '/.env', 'utf8').match(/^WP_ADMIN_PASSWORD=(.*)$/m)[1].trim();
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
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=9225', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch('http://127.0.0.1:9225/json')).json(); if (targets.find((t) => t.type === 'page')) break; } catch {}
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
const login = async (u, p) => { await go('/anmelden'); await setVal('username', u); await setVal('password', p); await submitForm(); await sleep(3000); };
const logout = async () => { await evalJs('localStorage.clear()'); };
const setRowInput = (rowText, idx, value) => evalJs(`(() => { const tr = [...document.querySelectorAll('tr')].find((r) => r.textContent.includes(${JSON.stringify(rowText)})); const el = tr.querySelectorAll('input')[${idx}]; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const rowSave = (rowText) => evalJs(`(() => { const tr = [...document.querySelectorAll('tr')].find((r) => r.textContent.includes(${JSON.stringify(rowText)})); [...tr.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Speichern').click(); return true; })()`);

// ---- kupac: registracija, potvrda, pas, upit za upoznavanje
await go('/registrieren');
await setVal('r-name', 'UI Testkunde'); await setVal('r-email', EMAIL); await setVal('r-password', PW1); await submitForm(); await sleep(2500);
await go(`/email-bestaetigen?token=${lastToken('email-bestaetigen')}`, 3000);
await login(EMAIL, PW1);
await go('/konto/hunde'); await clickBtn('Hund hinzufügen'); await sleep(300);
await setVal('d-name', 'Rex'); await setVal('d-year', '2020'); await submitForm(); await sleep(2500);
await go('/konto/anfrage-neu');
await setVal('q-dog', await evalJs(`document.querySelector('#q-dog option:not([value=""])').value`)); await sleep(400);
await setVal('q-service', await evalJs(`document.querySelector('#q-service option:not([value=""])').value`));
await setVal('q-start', '2027-03-01T10:00'); await submitForm(); await sleep(3000);
check('kupac: upit za Kennenlernen poslan', (await evalJs('location.pathname')) === '/konto/anfragen');
check('vlasnica dobiva e-mail "Neue Anfrage"', /Betreff: Neue Anfrage/.test(mailLog()));

// ---- pristup: kupac ne ulazi na dashboard
await go('/dashboard');
check('kupac na /dashboard -> preusmjeren na /', (await evalJs('location.pathname')) === '/');
await logout();

// ---- vlasnica
await login('admin', ADMIN_PW);
check('vlasnica prijavljena -> /dashboard', (await evalJs('location.pathname')) === '/dashboard');
let t = await text();
check('dashboard: broj novih upita >= 1', /[1-9]\d*\s*Neue Anfragen/.test(t), t.replace(/\n/g, ' | ').slice(0, 200));
await go('/dashboard/anfragen', 3000); t = await text();
check('anfragen: prikazan kupac i datum', /UI Testkunde/.test(t) && /01\.03\.2027, 10:00/.test(t));
await clickBtn('Bestätigen'); await sleep(3000);
check('anfragen: upit nestaje iz filtra "Neu"', !/UI Testkunde/.test(await text()));
check('kupac dobiva e-mail o promjeni statusa', /Betreff: Ihre Anfrage: Bestätigt/.test(mailLog()));
await clickBtn('Bestätigt'); await sleep(800);
check('anfragen: filter Bestätigt prikazuje upit', /UI Testkunde/.test(await text()));

// ---- kalendar
await go('/dashboard/kalender', 3000);
for (let i = 0; i < 3; i++) { await evalJs(`document.querySelector('.fc-next-button').click()`); await sleep(400); }
await sleep(500);
const title = await evalJs(`document.querySelector('.fc-toolbar-title').textContent`);
const events = await evalJs(`[...document.querySelectorAll('.fc-event')].map((e) => e.textContent).join(' | ')`);
check('kalender: mart 2027 (de-AT)', /März 2027/.test(title), title);
check('kalender: potvrdjeni termin vidljiv', /Kennenlernen/.test(events), events);

// ---- kunden & hunde
await go('/dashboard/kunden', 3000);
await evalJs(`document.querySelector('[id^=m-]').click()`);
await setVal(await evalJs(`document.querySelector('[id^=c-]').id`), 'yes');
await clickBtn('Speichern'); await sleep(2500);
check('kunden: upoznavanje spremljeno', /Gespeichert/.test(await text()), (await text()).slice(-200).replace(/\n/g, ' '));

// ---- freie tage
await go('/dashboard/freie-tage', 2500);
await setVal('o-from', '2027-03-05'); await setVal('o-note', 'Urlaub'); await submitForm(); await sleep(2500);
check('freie tage: dan dodan (05.03.2027)', /05\.03\.2027/.test(await text()));

// ---- leistungen
await go('/dashboard/leistungen', 2500);
await setRowInput('Gassi', 0, '19,00'); await rowSave('Gassi'); await sleep(2000);
await go('/leistungen', 2500);
check('cijena promijenjena na javnoj stranici (€ 19,00)', /€\s19,00/.test(await text()));
await go('/dashboard/leistungen', 2500);
await setRowInput('Gassi', 0, '18,00'); await rowSave('Gassi'); await sleep(2000);
await go('/leistungen', 2500);
check('cijena vracena (€ 18,00)', /€\s18,00/.test(await text()));
await logout();

// ---- kupac: sve usluge dostupne, slobodan dan blokiran
await login(EMAIL, PW1);
await go('/konto/anfrage-neu', 2500);
await setVal('q-dog', await evalJs(`document.querySelector('#q-dog option:not([value=""])').value`)); await sleep(400);
const n = await evalJs(`document.querySelectorAll('#q-service option').length`);
check('nakon upoznavanja: sve usluge ponudjene (6 + prazno)', n === 7, String(n));
const walkValue = await evalJs(`[...document.querySelectorAll('#q-service option')].find((o) => /Gassi/.test(o.textContent)).value`);
await setVal('q-service', walkValue); await setVal('q-start', '2027-03-05T10:00'); await submitForm(); await sleep(2500);
check('slobodan dan: upit odbijen s porukom', /keine Betreuung möglich/.test(await text()), (await text()).slice(-160).replace(/\n/g, ' '));
await setVal('q-start', '2027-03-06T10:00'); await submitForm(); await sleep(3000);
check('drugi dan: upit prihvacen', (await evalJs('location.pathname')) === '/konto/anfragen');
await logout();

// ---- vlasnica: zavrsava upoznavanje (Erledigt), potvrdjuje Gassi; kalendar prikazuje Gassi
await login('admin', ADMIN_PW);
await go('/dashboard/anfragen', 3000);
await clickBtn('Bestätigt'); await sleep(800);
await evalJs(`[...document.querySelectorAll('.card button')].find((b) => b.textContent.trim() === 'Erledigt').click()`); await sleep(2500);
await clickBtn('Neu'); await sleep(800);
check('Gassi upit je u "Neu"', /Gassi gehen/.test(await text()));
await clickBtn('Bestätigen'); await sleep(3000);
await go('/dashboard/kalender', 3000);
for (let i = 0; i < 3; i++) { await evalJs(`document.querySelector('.fc-next-button').click()`); await sleep(400); }
await sleep(500);
const ev2 = await evalJs(`[...document.querySelectorAll('.fc-event')].map((e) => e.textContent).join(' | ')`);
check('kalender: potvrdjeni Gassi (06.03.) vidljiv nakon upoznavanja', /Gassi gehen – Rex/.test(ev2), ev2);
check('kalender: zavrseno upoznavanje (Erledigt) vise nije prikazano', !/Kennenlernen/.test(ev2), ev2);

// ---- ciscenje slobodnog dana
await go('/dashboard/freie-tage', 2500);
await clickBtn('Entfernen'); await sleep(2000);
check('freie tage: dan uklonjen', !/05\.03\.2027/.test(await text()));

console.log(`=== BROWSER 7.3: neuspjeha ${fails} (korisnik ${EMAIL}) ===`);
ws.close(); edge.kill();
cleanupTestUsers();
process.exit(0);
