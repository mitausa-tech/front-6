// Zajednički dio browser testova: Edge preko Chrome DevTools protokola (CDP), bez ikakvih paketa.
// - Čekanje je uvijek na uvjet (mrežni zahtjevi, tekst na stranici), nikad samo „spavanje“ na fiksno vrijeme.
// - Pomoćne funkcije (`clickIn`, `setIn`) traže karticu/redak po tekstu, pa test dira samo svoje zapise, ne prvi koji nađe.
// - `finish()` vraća kod izlaza 1 ako je ijedna provjera pala.
import { execSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '');
export const APP = process.env.APP_URL || 'http://localhost:3000';
export const WP = 'http://localhost:8080/wp-json';
const EDGE = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const adminPassword = () => readFileSync(`${ROOT}/.env`, 'utf8').match(/^WP_ADMIN_PASSWORD=(.*)$/m)[1].trim();
export const mailLog = () => execSync('docker exec atsiladidogsitter-wordpress-1 cat /tmp/wp-debug.log', { maxBuffer: 1 << 26 }).toString();

/** Zadnji token iz e-maila poslanog na `email` (link `/<route>?token=...`). */
export function lastToken(email, route) {
  const re = new RegExp(`An: ${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${route}\\?token=([0-9a-f]{64})`, 'g');
  let m;
  let last = null;
  while ((m = re.exec(mailLog()))) last = m[1];
  return last;
}

/** REST poziv; vraća JSON (ili null kad je tijelo prazno). */
export async function api(method, path, token, body) {
  const r = await fetch(`${WP}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  const text = await r.text();
  return text ? JSON.parse(text) : null;
}
export const tokenFor = async (username, password) => (await api('POST', '/jwt-auth/v1/token', null, { username, password })).token;
export const ownerToken = () => tokenFor('owner', adminPassword());

/** Tekst cijene kako ga prikazuje stranica: 1800 -> "18,00". */
export const euro = (cents) => (cents / 100).toFixed(2).replace('.', ',');

export async function launch({ port }) {
  let fails = 0;
  const check = (name, ok, detail = '') => {
    if (!ok) fails += 1;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
  };

  const profile = mkdtempSync(join(tmpdir(), 'edge-test-'));
  const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
  process.on('exit', () => edge.kill());
  let targets;
  for (let i = 0; i < 60 && !targets; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      if (list.find((t) => t.type === 'page')) targets = list;
    } catch { /* preglednik još nije spreman: ponovi */ }
    if (!targets) await sleep(500);
  }
  if (!targets) throw new Error(`Preglednik se nije pokrenuo (${EDGE}); putanju zadajte varijablom EDGE_PATH.`);
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) {
      pending.get(d.id)(d);
      pending.delete(d.id);
    }
  };
  const send = (method, params = {}) => new Promise((res) => {
    id += 1;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
  const text = () => evalJs('document.body.innerText');

  await send('Page.enable');
  await send('Runtime.enable');
  // Brojač zahtjeva u tijeku: stranica je „mirna“ tek kad nema zahtjeva, ni teksta „Wird geladen“.
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'window.pendingRequests = 0; const nativeFetch = window.fetch.bind(window); window.fetch = (...args) => { window.pendingRequests++; return nativeFetch(...args).finally(() => { window.pendingRequests--; }); };',
  });

  /** Čeka dok `fn()` ne vrati istinu (ili ne istekne vrijeme); vraća je li uvjet ispunjen. */
  const waitFor = async (fn, timeout = 20000) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await fn()) return true;
      await sleep(150);
    }
    return false;
  };
  const waitForText = (re, timeout) => waitFor(async () => re.test(await text()), timeout);
  /** Čeka da stranica bude učitana, bez zahtjeva u tijeku i bez „Wird geladen“ (dva uzastopna mirna očitanja). */
  const idle = async () => {
    for (let i = 0, quiet = 0; i < 160 && quiet < 2; i += 1) {
      await sleep(250);
      const ok = await evalJs(`document.readyState === 'complete' && window.pendingRequests === 0 && document.getElementById('root')?.children.length > 0 && !document.body.innerText.includes('Wird geladen')`);
      quiet = ok ? quiet + 1 : 0;
    }
  };
  const go = async (path) => {
    await send('Page.navigate', { url: APP + path });
    await idle();
  };

  const setVal = (selectorOrId, value) => {
    const selector = selectorOrId.startsWith('#') || selectorOrId.includes(' ') || selectorOrId.includes('[') ? selectorOrId : `#${selectorOrId}`;
    return evalJs(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return true; })()`);
  };
  const clickBtn = (label) => evalJs(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`);
  const submitForm = () => evalJs(`document.querySelector('form button:not([type=button])').click()`);

  // Najuži element (kartica, redak, popis) čiji tekst sadrži SVE zadane nizove; tako se dira samo zapis ovog testa.
  const findIn = (texts, container) => `(() => {
    const want = ${JSON.stringify([].concat(texts))};
    const all = [...document.querySelectorAll(${JSON.stringify(container)})].filter((c) => want.every((t) => c.textContent.includes(t)));
    return all.find((c) => !all.some((o) => o !== c && c.contains(o)));
  })()`;
  const CONTAINERS = '.card, li, tr, section, .border';
  const clickIn = (texts, label, container = CONTAINERS) => evalJs(`(() => { const el = ${findIn(texts, container)}; const b = el && [...el.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`);
  const setIn = (texts, selector, value, container = CONTAINERS) => evalJs(`(() => { const el = ${findIn(texts, container)}; const f = el && el.querySelector(${JSON.stringify(selector)}); if (!f) return false; const proto = f.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : f.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(f, ${JSON.stringify(value)}); f.dispatchEvent(new Event(f.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); return true; })()`);
  /** Klik na gumb unutar kartice/retka u kojem je element `selector` (npr. `#m-42`): za zapise koji se prepoznaju po id-u. */
  const clickNear = (selector, label) => evalJs(`(() => { const el = document.querySelector(${JSON.stringify(selector)})?.closest('.border, .card, tr, li, section'); const b = el && [...el.querySelectorAll('button')].find((x) => x.textContent.trim() === ${JSON.stringify(label)}); if (!b) return false; b.click(); return true; })()`);
  const existsIn = (texts, container = CONTAINERS) => evalJs(`Boolean(${findIn(texts, container)})`);

  /** Pritišće Tab (kao tipkovnica) dok fokus ne dođe na element koji odgovara `selector`; vraća je li stigao. */
  const tabTo = async (selector, max = 40) => {
    for (let i = 0; i < max; i += 1) {
      if (await evalJs(`document.activeElement?.matches(${JSON.stringify(selector)}) === true`)) return true;
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    }
    return evalJs(`document.activeElement?.matches(${JSON.stringify(selector)}) === true`);
  };

  const login = async (user, password) => {
    await go('/anmelden');
    await setVal('username', user);
    await setVal('password', password);
    await submitForm();
    await waitFor(async () => !(await evalJs('location.pathname')).startsWith('/anmelden'), 10000);
    await idle();
  };
  const logout = () => evalJs('localStorage.clear()');
  /** Klikće „sljedeći mjesec“ u kalendaru dok naslov ne odgovara (npr. /März 2031/). */
  const calendarTo = async (re) => {
    for (let i = 0; i < 150; i += 1) {
      if (re.test((await evalJs(`document.querySelector('.fc-toolbar-title')?.textContent`)) || '')) return true;
      await evalJs(`document.querySelector('.fc-next-button').click()`);
      await sleep(60);
    }
    return false;
  };

  return {
    check, send, evalJs, text, waitFor, waitForText, idle, go, setVal, clickBtn, submitForm, clickIn, clickNear, setIn, existsIn, tabTo, login, logout, calendarTo,
    fails: () => fails,
    finish: (label, cleanup) => {
      console.log(`=== ${label}: neuspjeha ${fails} ===`);
      ws.close();
      edge.kill();
      if (cleanup) cleanup();
      process.exit(fails ? 1 : 0);
    },
  };
}
