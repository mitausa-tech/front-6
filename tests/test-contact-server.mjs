/* eslint-disable no-control-regex -- test namjerno provjerava kontrolne znakove */
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import http from 'node:http';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const check = (n, ok, d = '') => { if (!ok) fails++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}  ${d}`); };

// lazni Resend
const received = [];
let fakeStatus = 200;
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => (b += c));
  req.on('end', () => { received.push({ auth: req.headers.authorization, body: JSON.parse(b || '{}') }); res.statusCode = fakeStatus; res.end('{}'); });
});
await new Promise((r) => fake.listen(4010, r));

const start = async (port, env) => {
  const p = spawn('node', ['server.js'], { cwd: ROOT, env: { ...process.env, SERVER_PORT: String(port), RESEND_API_URL: 'http://localhost:4010/emails', ...env }, stdio: 'ignore' });
  for (let i = 0; i < 20; i++) { try { await fetch(`http://localhost:${port}/api/x`); break; } catch { await sleep(300); } }
  return p;
};
const post = (port, body) => fetch(`http://localhost:${port}/api/contact`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const ok = { name: 'Anna Test', email: 'anna@test.invalid', message: 'Hallo, ich habe eine Frage.' };

const s1 = await start(3011, { RESEND_API_KEY: 'FAKE-KEY-123', CONTACT_EMAIL: 'owner@test.invalid', RESEND_FROM_EMAIL: 'Dog Sitter <kontakt@test.invalid>' });
let r = await post(3011, ok);
check('valjan zahtjev -> 200 success', r.status === 200 && (await r.json()).success === true);
const m = received[0];
check('Resend: Bearer ključ, to = CONTACT_EMAIL, reply_to = posjetitelj', m?.auth === 'Bearer FAKE-KEY-123' && m.body.to[0] === 'owner@test.invalid' && m.body.reply_to === 'anna@test.invalid', JSON.stringify(m?.body.to));
check('Resend: samo tekst (bez html polja), poruka u tijelu', !('html' in m.body) && /Hallo, ich habe/.test(m.body.text));

const n0 = received.length;
r = await post(3011, { ...ok, website: 'http://spam.example' });
check('honeypot: 200, ali ništa se ne šalje', r.status === 200 && received.length === n0);
for (const [label, bad] of [['prazno ime', { ...ok, name: '' }], ['neispravan e-mail', { ...ok, email: 'nije-email' }], ['prazna poruka', { ...ok, message: '  ' }], ['predugačka poruka', { ...ok, message: 'x'.repeat(2001) }], ['ne-string', { ...ok, name: { a: 1 } }]]) {
  r = await post(3011, bad);
  check(`validacija: ${label} -> 400`, r.status === 400);
}
check('validacija nije ništa poslala', received.length === n0);
r = await fetch('http://localhost:3011/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: 'x'.repeat(20000) }) });
{
  const t = await r.text();
  check('prevelik JSON (>10 kB): 413, JSON bez stack trace-a', r.status === 413 && /"success":false/.test(t) && !/at |node_modules|Users/.test(t), t.slice(0, 80));
}
r = await fetch('http://localhost:3011/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"name":' });
{
  const t = await r.text();
  check('neispravan JSON: 400 JSON bez stack trace-a', r.status === 400 && /"success":false/.test(t) && !/at |node_modules|Users/.test(t), t.slice(0, 80));
}

await post(3011, { ...ok, name: 'Evil\r\nBcc: x@evil.invalid' });
const inj = received[received.length - 1];
check('injekcija zaglavlja: predmet bez prijeloma retka', !/[\r\n]/.test(inj.body.subject), inj.body.subject);

fakeStatus = 500;
r = await post(3011, ok);
check('Resend pada -> 502 bez tajni u odgovoru', r.status === 502 && !/FAKE-KEY/.test(await r.text()));
fakeStatus = 200;
await post(3011, ok); await post(3011, ok); // do ukupno 5 poslanih pokušaja u satu
r = await post(3011, ok);
check('ograničenje: 6. zahtjev -> 429', r.status === 429);

r = await fetch('http://localhost:3011/nema-me');
check('SPA fallback: nepoznata ruta vraća index.html', r.status === 200 && /<div id="root">/.test(await r.text()));
r = await fetch('http://localhost:3011/api/nepoznato');
check('/api/nepoznato -> 404 (ne index.html)', r.status === 404);
s1.kill();

const s2 = await start(3012, { RESEND_API_KEY: '', CONTACT_EMAIL: '', RESEND_FROM_EMAIL: '' });
r = await post(3012, ok);
check('bez konfiguracije -> 503', r.status === 503 && (await r.json()).code === 'not_configured');
s2.kill();

console.log(`=== FAZA 8: neuspjeha ${fails} ===`);
fake.close(); process.exit(fails ? 1 : 0);
