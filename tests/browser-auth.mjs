import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const APP = 'http://localhost:3000';
const PW = readFileSync(ROOT + '.env', 'utf8').match(/^WP_ADMIN_PASSWORD=(.*)$/m)[1].trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`); };

const profile = mkdtempSync(join(tmpdir(), 'edge-test-'));
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=9226', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch('http://127.0.0.1:9226/json')).json(); if (targets.find((t) => t.type === 'page')) break; } catch { /* Edge još nije spreman: ponovi */ }
  await sleep(500);
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const go = async (path) => { await send('Page.navigate', { url: APP + path }); await sleep(2500); };
const setInput = (idv, value) => evalJs(`(() => { const el = document.getElementById('${idv}'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
const submit = () => evalJs(`document.querySelector('form button').click()`);

await send('Page.enable'); await send('Runtime.enable');

await go('/dashboard');
check('/dashboard bez prijave preusmjerava na /anmelden', (await evalJs('location.pathname')) === '/anmelden');
await go('/konto');
check('/konto bez prijave preusmjerava na /anmelden', (await evalJs('location.pathname')) === '/anmelden');

await setInput('username', 'owner'); await setInput('password', 'pogresna-lozinka'); await submit(); await sleep(2000);
const errText = await evalJs(`document.querySelector('.alert-danger')?.textContent`);
check('pogresna lozinka: greska kao obican tekst na de-AT', errText === 'E-Mail-Adresse oder Passwort ist falsch.', JSON.stringify(errText));
check('pogresna lozinka: nema tokena u localStorage', (await evalJs(`localStorage.getItem('dogsitter.auth')`)) === null);

await setInput('username', 'owner'); await setInput('password', PW); await submit(); await sleep(3000);
check('prijava vlasnice -> /dashboard', (await evalJs('location.pathname')) === '/dashboard', await evalJs('location.pathname'));
const stored = JSON.parse((await evalJs(`localStorage.getItem('dogsitter.auth')`)) || '{}');
check('localStorage: token + role=owner + emailVerified=true', Boolean(stored.token) && stored.role === 'owner' && stored.emailVerified === true, `role=${stored.role}`);
check('dashboard prikazan (owner)', /Übersicht/.test(await evalJs('document.body.innerText')));
await go('/konto');
check('owner na /konto (customer-ruta) -> preusmjeren na /', (await evalJs('location.pathname')) === '/');
await go('/dashboard');
check('nakon reloada prijava ostaje (validate + me)', (await evalJs('location.pathname')) === '/dashboard');

// pokvaren token: validate vraca 403 jwt_auth_invalid_token -> odjava i /anmelden
await evalJs(`(() => { const a = JSON.parse(localStorage.getItem('dogsitter.auth')); a.token = a.token.slice(0, -4) + 'AAAA'; localStorage.setItem('dogsitter.auth', JSON.stringify(a)); })()`);
await go('/dashboard'); await sleep(1500);
check('pokvaren token -> odjava i /anmelden', (await evalJs('location.pathname')) === '/anmelden', await evalJs('location.pathname'));
check('pokvaren token -> localStorage ociscen', (await evalJs(`localStorage.getItem('dogsitter.auth')`)) === null);
check('nepoznata ruta -> 404 stranica', (await go('/nema-me'), /404/.test(await evalJs('document.body.innerText'))));

console.log(`=== BROWSER: neuspjeha ${fails} ===`);
ws.close(); edge.kill();
process.exit(0);
