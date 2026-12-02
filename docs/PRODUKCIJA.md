# Produkcija: kontrolna lista

Hosting i domena **još nisu odabrani** (otvorena odluka, KORACI). Ovo je popis što treba biti istina prije objave, bez
vezanja uz konkretnog davatelja. Pravna pitanja: [`pravna-pitanja.md`](pravna-pitanja.md).

## Arhitektura (PLAN 2.6)

- **WordPress** na poddomeni (npr. `api.<domena>.at`), **React build + `server.js`** na glavnoj domeni, oboje samo preko **HTTPS-a**.
- Hosting u EU/Austriji. Za `server.js` treba Node.js hosting (`NODE_ENV=production npm run start:prod`).
- `server.js` poslužuje `build/` i `/api/contact`; WordPress je zasebna usluga (PHP + MariaDB).

## Okolina (varijable, nikad u git)

| Gdje | Varijabla | Napomena |
| ---- | --------- | -------- |
| Node (`server.js`) | `NODE_ENV=production` | uključuje HSTS |
| Node | `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_EMAIL` | pošiljatelj mora biti adresa koju Resend prihvaća (provjeriti u Resendu); `CONTACT_EMAIL` = adresa vlasnice |
| Node | `VITE_WORDPRESS_URL=https://api.<domena>.at` | ulazi u build **i** u CSP (`connect-src`); postaviti **prije** `npm run build` |
| Node | `TRUST_PROXY=1` | samo ako je ispred Node-a obrnuti proxy; inače se ograničenje poruka (5/h po IP) računa na adresu proxyja |
| Node | `RESEND_API_URL` | **ne postavljati** (test-hook) |
| WordPress (kontejner/okolina) | `DOGSITTER_FRONTEND_URL=https://<glavna domena>` | jedina dopuštena CORS adresa i baza linkova u e-mailovima |
| WordPress | `JWT_AUTH_SECRET_KEY` | novi dugi nasumični niz za produkciju (ne kopirati lokalni) |
| WordPress | `WP_ENVIRONMENT_TYPE=production` | **ukloniti** lokalni `local` iz compose-a: u `local` se e-mailovi ne šalju nego upisuju u log |

## WordPress na produkciji

- [ ] `WP_ENVIRONMENT_TYPE` nije `local`, `WP_DEBUG` isključen, `WORDPRESS_DEBUG` ne postavljati.
- [ ] Pravi SMTP/transakcijski e-mail (npr. WP Mail SMTP ili Resend SMTP) **za e-mailove koje šalje WordPress** (potvrda adrese, nova lozinka, promjene statusa). `dogsitter_send_mail` koristi `wp_mail`, bez toga e-mailovi ne stižu.
- [ ] Admin lozinka jaka i jedinstvena, korisničko ime različito od `admin`; po mogućnosti 2FA.
- [ ] `DISALLOW_FILE_EDIT` uključen u `wp-config.php`; automatski sigurnosni update-i uključeni.
- [ ] `wp-admin` i `wp-login.php` samo preko HTTPS-a (`FORCE_SSL_ADMIN`); razmotriti ograničenje po IP-u.
- [ ] Sigurnosne kopije baze i `wp-content` (uploads, plugini) s probnim vraćanjem.
- [ ] Seed (`wordpress/seed/seed.php`) pokrenut; `meda_birth_year` potvrđena; cijene provjerene.
- [ ] Impressum / Datenschutz / AGB uneseni (nakon pravnog pregleda), napomena „wird noch ergänzt“ nestala.
- [ ] XML-RPC isključen (već u pluginu), `/wp-json/wp/v2/users` zaključan (već u pluginu, testirano).

## Provedeno u kodu (testirano lokalno)

- CORS samo za adresu frontenda (inače je WordPress odgovarao bilo kojem `Origin`-u s credentials).
- Zaglavlja u `server.js`: CSP (samo vlastite skripte, `connect-src` = ista domena + WordPress), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, HSTS u produkciji.
- JSON greške bez stack trace-a; timeout 10 s za Resend; ograničenje broja poruka.
- Jednake greške prijave (ne otkriva postoji li e-mail). Napomena: razlika u **vremenu odgovora** (nepoznat korisnik je brži) nije uklonjena.
- Opoziv starih tokena nakon nove lozinke; brisanje korisnika briše njegove pse i upite.

## Što se mora napraviti na produkciji i provjeriti

1. `npm run build` s produkcijskim `VITE_WORDPRESS_URL`; u `build/` **ne smije** biti `RESEND_API_KEY`, `JWT_AUTH_SECRET_KEY` ni admin lozinke:
   ```powershell
   Select-String -Path build\static\js\*.js -Pattern "<STVARNA_VRIJEDNOST>" -SimpleMatch
   ```
   (stvarna vrijednost iz `.env`; očekivano: nema pogodaka)
2. `curl -I https://<domena>/leistungen` pokazuje CSP, HSTS i ostala zaglavlja; `curl -I -H "Origin: https://evil.example" https://api.<domena>.at/wp-json/dogsitter/v1/availability?from=2027-01-01&to=2027-01-02` **ne** vraća `Access-Control-Allow-Origin`.
3. Cijeli tok (kontrolna točka 7) na produkciji sa stvarnom e-poštom: registracija → e-mail stiže → potvrda → upit → vlasnica potvrđuje → kalendar.
4. Kontakt obrazac: poruka stiže vlasnici, `reply-to` je pošiljatelj.
5. Anonimno: `/wp-json/wp/v2/users` → 401, `/wp-json/wp/v2/dog` → `[]`, `/?author=1` → 404, `/wp-content/debug.log` → 404.

## Poznata ograničenja (prihvaćena za sada)

- Nema ograničenja broja pokušaja prijave i registracije (WordPress/JWT ih ne ograničava). Preporuka: ograničenje na razini hostinga/WAF-a ili dodatak.
- Nema samostalnog brisanja računa ni izvoza podataka za kupca (vidi `pravna-pitanja.md`, odjeljak 4).
- Popisi u dashboardu učitavaju najviše 100 zapisa po vrsti.
- Frontend je prešao s CRA na **Vite**; `npm audit` javlja 0 ranjivosti. Glavni JS paket je ~500 kB (FullCalendar je u njemu); po potrebi učitavati kalendar lijeno (`React.lazy`).
- Cijena puta iznad 1 km (€ 0,50/km, povratno) napisana je u `src/i18n/de-AT.js`, ne može se mijenjati iz WordPressa.
