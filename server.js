// Express: /api/contact preko Resenda; u produkciji poslužuje i React build.
// Resend API ključ ostaje samo ovdje (varijabla bez prefiksa REACT_APP_ nikad ne ulazi u build).
require('dotenv').config();
const path = require('path');
const express = require('express');

const PORT = Number(process.env.SERVER_PORT) || 3001;
const RESEND_URL = process.env.RESEND_API_URL || 'https://api.resend.com/emails';

const LIMITS = { name: 100, email: 200, message: 2000 };
const RATE = { max: 5, windowMs: 60 * 60 * 1000 }; // najviše 5 poruka po IP adresi na sat
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < RATE.windowMs);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > RATE.max;
}

// eslint-disable-next-line no-control-regex -- namjerno uklanja kontrolne znakove (osim tab i novog retka
const clean = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max + 1) : '');
const oneLine = (v) => v.replace(/[\r\n]+/g, ' ');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const app = express();
app.disable('x-powered-by');
// Iza obrnutog proxyja (hosting) req.ip je adresa proxyja. TRUST_PROXY=1 (broj skokova) uključuje X-Forwarded-For;
// ostaviti prazno ako se Node izravno izlaže internetu, inače se IP može lažirati.
if (process.env.TRUST_PROXY) app.set('trust proxy', /^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY);

// Sigurnosna zaglavlja. CSP: skripte samo s iste domene (build bez inline skripti, vidi .env.production),
// veze samo na istu domenu i na WordPress; stilovi smiju inline jer ih FullCalendar ubacuje.
let wpOrigin = '';
try { wpOrigin = new URL(process.env.VITE_WORDPRESS_URL || 'http://localhost:8080').origin; } catch { /* nevaljan URL: bez dodatnog izvora */ }
const CSP = ["default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", `connect-src 'self' ${wpOrigin}`.trim(), "font-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"].join('; ');
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  if (process.env.NODE_ENV === 'production') res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
app.use(express.json({ limit: '10kb' }));

app.post('/api/contact', async (req, res) => {
  const body = req.body || {};

  // Honeypot: botovi popunjavaju skriveno polje. Odgovaramo kao da je sve u redu, ali ništa ne šaljemo.
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return res.json({ success: true });
  }

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email);
  const message = clean(body.message, LIMITS.message);
  if (!name || name.length > LIMITS.name || !EMAIL_RE.test(email) || email.length > LIMITS.email || !message || message.length > LIMITS.message) {
    return res.status(400).json({ success: false, code: 'invalid_input', message: 'Bitte prüfen Sie Ihre Eingaben.' });
  }
  if (rateLimited(req.ip)) {
    return res.status(429).json({ success: false, code: 'too_many_requests', message: 'Zu viele Nachrichten. Bitte versuchen Sie es später erneut.' });
  }

  const { RESEND_API_KEY, RESEND_FROM_EMAIL, CONTACT_EMAIL } = process.env;
  if (!RESEND_API_KEY || !RESEND_FROM_EMAIL || !CONTACT_EMAIL) {
    console.error('[contact] RESEND_API_KEY, RESEND_FROM_EMAIL ili CONTACT_EMAIL nije postavljen.');
    return res.status(503).json({ success: false, code: 'not_configured', message: 'Der Versand ist derzeit nicht möglich.' });
  }

  try {
    // Samo običan tekst (bez HTML-a): unos posjetitelja se nikad ne tumači kao markup.
    const response = await fetch(RESEND_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(10000), // Resend ne odgovara -> 502 umjesto zauvijek otvorenog zahtjeva
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: RESEND_FROM_EMAIL,
        to: [CONTACT_EMAIL],
        reply_to: email,
        subject: `Neue Nachricht über das Kontaktformular von ${oneLine(name)}`.slice(0, 200),
        text: `Name: ${oneLine(name)}\nE-Mail: ${email}\n\n${message}\n`,
      }),
    });
    if (!response.ok) {
      console.error(`[contact] Resend je odgovorio sa ${response.status}`); // bez tijela odgovora i bez poruke
      return res.status(502).json({ success: false, code: 'send_failed', message: 'Die Nachricht konnte nicht gesendet werden.' });
    }
    return res.json({ success: true });
  } catch {
    console.error('[contact] Resend nije dostupan.');
    return res.status(502).json({ success: false, code: 'send_failed', message: 'Die Nachricht konnte nicht gesendet werden.' });
  }
});

// Greške (neispravan JSON, prevelik zahtjev ...): uvijek JSON, nikad HTML sa stack trace-om.
app.use('/api', (err, req, res, next) => { // eslint-disable-line no-unused-vars
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  res.status(status).json(status < 500
    ? { success: false, code: 'invalid_input', message: 'Bitte prüfen Sie Ihre Eingaben.' }
    : { success: false, code: 'send_failed', message: 'Die Nachricht konnte nicht gesendet werden.' });
});

// Produkcija: React build. (Express 5 ne podržava goli `*`, zato završni middleware umjesto rute.)
const build = path.join(__dirname, 'build');
app.use(express.static(build));
app.use((req, res, next) => {
  if (!['GET', 'HEAD'].includes(req.method) || req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(build, 'index.html'), (err) => err && next());
});

app.listen(PORT, () => console.log(`server.js sluša na :${PORT}`));
