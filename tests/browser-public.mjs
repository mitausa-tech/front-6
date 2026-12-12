// Faza 7.1: javne stranice (cijene, opisi, pravne stranice, priča, fokus tipkovnice). Treba dev server (npm run web) na :3000.
import { mkdirSync, writeFileSync } from 'node:fs';
import { api, euro, launch, ownerToken, ROOT } from './lib/browser.mjs';

const b = await launch({ port: 9223 });
const { check, evalJs, go, send, setVal, submitForm, text, waitForText, tabTo } = b;
const stripTags = (html) => html.replace(/<[^>]+>/g, '').replace(/&#8217;|&#8211;|&#038;|&amp;/g, '').trim();

const services = await api('GET', '/wp/v2/service?per_page=50');
const price = (key) => services.find((s) => s.acf.service_key === key).acf.price_cents;

await go('/leistungen');
let t = await text();
check('Leistungen: cijena Gassi iz WordPressa', new RegExp(`€\\s${euro(price('WALK'))}`).test(t));
check('Leistungen: sve cijene iz WordPressa', ['DAY_CARE', 'OVERNIGHT', 'HOME_VISIT', 'VET_VISIT'].every((k) => new RegExp(`€\\s${euro(price(k))}`).test(t)));
check('Leistungen: Kennenlernen kostenlos (ne € 0,00)', /kostenlos/.test(t) && !/€\s0,00/.test(t));
check('Leistungen: ampersand dekodiran', /Kennenlernen & Verträglichkeitscheck/.test(t));
check('Leistungen: 0,50 po km i bez PDV-a', /€ 0,50/.test(t.replace(/00a0/g, ' ')) && !/MwSt|USt|Umsatzsteuer/i.test(t));
check('Leistungen: redoslijed (Kennenlernen prvi)', t.indexOf('Kennenlernen') < t.indexOf('Gassi gehen') && t.indexOf('Gassi gehen') < t.indexOf('Tagesbetreuung'));
// opisi usluga dolaze iz sadržaja usluge u WordPressu (seed upisuje nacrte, vlasnica ih mijenja)
const described = services.filter((s) => stripTags(s.content.rendered) && !/[&<]/.test(stripTags(s.content.rendered).split('\n')[0].slice(0, 25)));
check('Leistungen: opis usluge iz WordPressa je prikazan', described.length > 0 && described.every((s) => t.includes(stripTags(s.content.rendered).split('\n')[0].slice(0, 25))), `${described.length} opisa`);

await go('/');
t = await text();
const age = new Date().getFullYear() - 2019;
check(`Startseite: dob Mede iz godine rodenja (${age})`, t.includes(`${age} Jahre alt`));
check('Startseite: Hinweis o upoznavanju', /Erst kennenlernen/.test(t));

// ---- pravne stranice i priča: sadržaj iz WordPressa (stranica se privremeno mijenja i uvijek vraća)
const token = await ownerToken();
async function withPage(slug, html, fn) {
  const [page] = await api('GET', `/wp/v2/pages?slug=${slug}&context=edit&status=publish,draft,private`, token);
  mkdirSync(`${ROOT}/tests/.tmp`, { recursive: true });
  writeFileSync(`${ROOT}/tests/.tmp/page-backup-${slug}.json`, JSON.stringify({ id: page.id, content: page.content.raw })); // za slučaj da test pukne usred toka
  try {
    await api('POST', `/wp/v2/pages/${page.id}`, token, { content: html });
    await fn();
  } finally {
    await api('POST', `/wp/v2/pages/${page.id}`, token, { content: page.content.raw });
  }
}
await withPage('impressum', '<p>Erste Zeile<br>Zweite Zeile</p><p>Zweiter Absatz</p><h2>Überschrift</h2><ul><li>Punkt A</li><li>Punkt B</li></ul>', async () => {
  await go('/impressum');
  const shape = await evalJs(`JSON.stringify({ p: [...document.querySelectorAll('p.pre-line')].map((p) => p.innerText), h: document.querySelector('h2')?.textContent, li: [...document.querySelectorAll('main ul li')].map((l) => l.textContent) })`);
  const s = JSON.parse(shape);
  check('pravna stranica: odlomci i prijelom retka (<br>) ostaju', s.p.length === 2 && s.p[0] === 'Erste Zeile\nZweite Zeile' && s.p[1] === 'Zweiter Absatz', shape);
  check('pravna stranica: naslov i popis', s.h === 'Überschrift' && s.li.join(',') === 'Punkt A,Punkt B', shape);
  check('pravna stranica: sadržaj je tekst, ne HTML u DOM-u', (await evalJs(`document.querySelectorAll('main br, main p br').length`)) === 0);
});
await withPage('startseite', '<p>Story-Absatz EINS</p><p>Story-Absatz ZWEI</p>', async () => {
  await go('/');
  const paras = await evalJs(`JSON.stringify([...document.querySelectorAll('.about p')].map((p) => p.textContent))`);
  check('Startseite: priča iz WordPress stranice prikazana kao odlomci', /Story-Absatz EINS/.test(paras) && /Story-Absatz ZWEI/.test(paras), paras);
});
for (const slug of ['impressum', 'datenschutz', 'agb']) {
  const [page] = await api('GET', `/wp/v2/pages?slug=${slug}`);
  const content = stripTags(page.content.rendered);
  await go(`/${slug}`);
  t = await text();
  check(`/${slug}: ${content ? 'sadržaj iz WordPressa' : 'napomena umjesto izmišljenog teksta'}`, content ? t.includes(content.slice(0, 20)) : /noch ergänzt/.test(t));
}
// WordPress nedostupan: poruka o grešci, a ne „wird noch ergänzt“
await send('Network.enable');
await send('Network.setBlockedURLs', { urls: ['http://localhost:8080/*'] });
await go('/agb');
t = await text();
check('WordPress nedostupan: pravna stranica javlja grešku, ne „wird noch ergänzt“', /kann gerade nicht geladen werden/.test(t) && !/noch ergänzt/.test(t), t.slice(0, 120).replace(/\n/g, ' '));
await send('Network.setBlockedURLs', { urls: [] });

// ---- vidljiv fokus tipkovnice (PLAN 6.1)
const ring = () => evalJs(`(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle + ' ' + s.outlineWidth; })()`);
await go('/');
check('fokus tipkovnice: poveznica-gumb na početnoj stigla Tabom', await tabTo('.hero a.btn'));
check('fokus tipkovnice: .btn (poveznica) ima prsten od 3 px', (await ring()) === 'solid 3px', await ring());
await go('/kontakt');
check('fokus tipkovnice: gumb obrasca stigao Tabom', await tabTo('form button.btn'));
check('fokus tipkovnice: gumb obrasca ima prsten od 3 px', (await ring()) === 'solid 3px', await ring());

// ---- kontakt
const input = (idv, value) => setVal(idv, value);
check('Kontakt: obrazac prikazan', (await evalJs("document.querySelectorAll('form input, form textarea').length")) >= 3);
await input('c-name', 'Test'); await input('c-email', 't@example.com'); await input('c-message', 'Hallo');
await submitForm();
check('Kontakt: bez servera (faza 8) prikazuje gresku, ne uspjeh', await waitForText(/nicht gesendet/, 15000));

b.finish('BROWSER 7.1');
