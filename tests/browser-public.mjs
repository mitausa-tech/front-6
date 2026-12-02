import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '');
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const APP = 'http://localhost:3000';
const PW = process.env.ADMIN_PW;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (name, ok, detail = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`); };

const profile = mkdtempSync(join(tmpdir(), 'edge-test-'));
const edge = spawn(EDGE, ['--headless=new', '--remote-debugging-port=9223', `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 40; i++) {
  try { targets = await (await fetch('http://127.0.0.1:9223/json')).json(); if (targets.find((t) => t.type === 'page')) break; } catch {}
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


const text = () => evalJs('document.body.innerText');
await go('/leistungen'); await sleep(1500);
let t = await text();
check('Leistungen: cijena "€ 18,00"', /€\s18,00/.test(t));
check('Leistungen: sve cijene', /€\s35,00/.test(t) && /€\s45,00/.test(t) && /€\s20,00/.test(t) && /€\s30,00/.test(t));
check('Leistungen: Kennenlernen kostenlos (ne € 0,00)', /kostenlos/.test(t) && !/€\s0,00/.test(t));
check('Leistungen: ampersand dekodiran', /Kennenlernen & Verträglichkeitscheck/.test(t), '');
check('Leistungen: 0,50 po km i bez PDV-a', /€ 0,50/.test(t.replace(/ /g,' ')) && !/MwSt|USt|Umsatzsteuer/i.test(t));
check('Leistungen: redoslijed (Kennenlernen prvi)', t.indexOf('Kennenlernen') < t.indexOf('Gassi gehen') && t.indexOf('Gassi gehen') < t.indexOf('Tagesbetreuung'));
await go('/'); await sleep(1500); t = await text();
const age = new Date().getFullYear() - 2019;
check('Startseite: dob Mede iz godine rodenja (' + age + ')', t.includes(age + ' Jahre alt'));
check('Startseite: Hinweis o upoznavanju', /Erst kennenlernen/.test(t));
await go('/impressum'); await sleep(1200); t = await text();
check('Impressum: napomena umjesto izmisljenog teksta', /noch ergänzt/.test(t));
await go('/kontakt'); await sleep(1000);
check('Kontakt: obrazac prikazan', (await evalJs("document.querySelectorAll('form input, form textarea').length")) >= 3);
await setInput('c-name','Test'); await setInput('c-email','t@example.com');
await evalJs("(()=>{const el=document.getElementById('c-message');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,'Hallo');el.dispatchEvent(new Event('input',{bubbles:true}));})()");
await submit(); await sleep(1500);
check('Kontakt: bez servera (faza 8) prikazuje gresku, ne uspjeh', /nicht gesendet/.test(await text()));
for (const p of ['/datenschutz','/agb']) { await go(p); check(p+' se ucitava', /noch ergänzt/.test(await text())); }
console.log(`=== BROWSER 7.1: neuspjeha ${fails} ===`);
ws.close(); edge.kill(); process.exit(0);
