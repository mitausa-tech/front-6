# Objava: produkcija i pravna pitanja

Hosting i domena **još nisu odabrani** (otvorena odluka, [KORACI](KORACI.md#otvorene-odluke)); objavu (go-live) provodi vlasnik projekta ručno, prema ovoj listi. Dio A je popis što treba biti istina
prije objave, bez vezanja uz konkretnog davatelja. Dio B su pitanja za odvjetnika i poreznog savjetnika.

- [A. Produkcija: kontrolna lista](#a-produkcija-kontrolna-lista)
- [B. Pravna pitanja](#b-pravna-pitanja-za-odvjetnika-i-poreznog-savjetnika)

---

# A. Produkcija: kontrolna lista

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
- [ ] E-mail **za poruke koje šalje WordPress** (potvrda adrese, nova lozinka, promjene statusa): odlučeno 10.12.2026. da za sada dovoljan je `wp_mail()` preko sendmaila poslužitelja (bez SMTP dodatka). `dogsitter_send_mail` koristi `wp_mail`. **Prije objave probati:** registracija s vanjskom adresom (Gmail i sl.), stiže li poruka i nije li u spamu; domena treba SPF (po mogućnosti DKIM) zapis. Bez potvrde adrese kupac ne može slati upite. Ako poruke ne stižu, tek tada SMTP dodatak.
- [ ] Admin lozinka jaka i jedinstvena, korisničko ime različito od `admin`; po mogućnosti 2FA.
- [ ] `DISALLOW_FILE_EDIT` uključen u `wp-config.php`; automatski sigurnosni update-i uključeni.
- [ ] `wp-admin` i `wp-login.php` samo preko HTTPS-a (`FORCE_SSL_ADMIN`); razmotriti ograničenje po IP-u.
- [ ] Sigurnosne kopije baze i `wp-content` (uploads, plugini) s probnim vraćanjem.
- [ ] Seed (`wordpress/seed/seed.php`) pokrenut; `meda_birth_year` potvrđena; cijene provjerene.
- [ ] Impressum / Datenschutz / AGB uneseni (nakon pravnog pregleda), napomena „wird noch ergänzt“ nestala.
- [ ] XML-RPC isključen (već u pluginu: `403`, testirano), `/wp-json/wp/v2/users` zaključan (već u pluginu, testirano).

## Provedeno u kodu (testirano lokalno)

- CORS samo za adresu frontenda (inače je WordPress odgovarao bilo kojem `Origin`-u s credentials).
- Zaglavlja u `server.js`: CSP (samo vlastite skripte, `connect-src` = ista domena + WordPress), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, HSTS u produkciji.
- JSON greške bez stack trace-a; timeout 10 s za Resend; ograničenje broja poruka.
- Jednake greške prijave (ne otkriva postoji li e-mail). Napomena: razlika u **vremenu odgovora** (nepoznat korisnik je brži) nije uklonjena.
- Opoziv starih tokena nakon nove lozinke; brisanje korisnika briše njegove pse i upite.

## Što se mora napraviti na produkciji i provjeriti

1. `npm run build` s produkcijskim `VITE_WORDPRESS_URL`; u `build/` **ne smije** biti `RESEND_API_KEY`, `JWT_AUTH_SECRET_KEY` ni admin lozinke:
   ```powershell
   Select-String -Path build\assets\*.js -Pattern "<STVARNA_VRIJEDNOST>" -SimpleMatch
   ```
   (stvarna vrijednost iz `.env`; očekivano: nema pogodaka)
2. `curl -I https://<domena>/leistungen` pokazuje CSP, HSTS i ostala zaglavlja; `curl -I -H "Origin: https://evil.example" https://api.<domena>.at/wp-json/dogsitter/v1/availability?from=2027-01-01&to=2027-01-02` **ne** vraća `Access-Control-Allow-Origin`.
3. Cijeli tok (kontrolna točka 7) na produkciji sa stvarnom e-poštom: registracija → e-mail stiže → potvrda → upit → vlasnica potvrđuje → kalendar.
4. Kontakt obrazac: poruka stiže vlasnici, `reply-to` je pošiljatelj.
5. Anonimno: `/wp-json/wp/v2/users` → 401, `/wp-json/wp/v2/dog` → `[]`, `/?author=1` → 404, `/wp-content/debug.log` → 404.

## Poznata ograničenja (prihvaćena za sada)

- Nema ograničenja broja pokušaja prijave i registracije (WordPress/JWT ih ne ograničava). Preporuka: ograničenje na razini hostinga/WAF-a ili dodatak.
- Nema samostalnog brisanja računa ni izvoza podataka za kupca (vidi dio B, odjeljak 4).
- Popisi u dashboardu učitavaju najviše 100 zapisa po vrsti.
- Frontend je prešao s CRA na **Vite**; `npm audit` javlja 0 ranjivosti. Glavni JS paket je ~500 kB (FullCalendar je u njemu); po potrebi učitavati kalendar lijeno (`React.lazy`).
- Cijena puta iznad 1 km (€ 0,50/km, povratno) napisana je u `src/i18n/de-AT.js`, ne može se mijenjati iz WordPressa.

---

# B. Pravna pitanja (za odvjetnika i poreznog savjetnika)

> **Ovo nije pravni savjet.** Dokument sabire pitanja i činjenice o tome što aplikacija radi, da ih odvjetnik i porezni
> savjetnik mogu brzo ocijeniti. Model (Claude) **ne piše i ne odobrava** pravne tekstove (Impressum, Datenschutz, AGB).
> Stranice `/impressum`, `/datenschutz` i `/agb` zasad prikazuju samo „Dieser Text wird noch ergänzt.“ i **ne smiju na
> produkciju s tom napomenom** bez odluke vlasnice.

> Navedeni paragrafi (ECG, TKG, BAO, FAGG, Gewerbeordnung) napisani su po sjećanju kao **polazna točka za savjetnika**; nisu provjereni i ne smiju se citirati u tekstovima.

## 1. Što aplikacija radi (činjenice za savjetnika)

- Privatna osoba nudi plaćeno čuvanje pasa (šetnja, dnevna skrb, noćenje, posjet kod kupca, pratnja veterinaru) **bez obrta i bez UID-broja** (odluka 1.12.2026., PLAN 2.3). Cijene se prikazuju bez napomene o PDV-u.
- Kupci se registriraju (ime, e-mail, telefon, lozinka) i unose podatke o psu (ime, pasmina, godina rođenja, spol, kastracija, veličina, cijepljenje, zdravstvene napomene, napomene o ponašanju) te šalju upite s datumima i porukom.
- Vlasnica interno bilježi: je li upoznavanje obavljeno, slaže li se pas s Medom, privatne napomene (kupac ih ne vidi).
- Obavijesti e-mailom (potvrda adrese, nova lozinka, promjena statusa upita, novi upit). Kontakt obrazac šalje poruke preko **Resenda** (izvršitelj obrade).
- Prijava: JWT token u `localStorage` preglednika (valjan 7 dana). Nema kolačića za praćenje, nema analitike, nema vanjskih fontova ni skripti (CSP to provodi).
- Plaćanje se **ne** provodi u aplikaciji.
- Brisanje korisnika (u WordPressu) briše i njegove pse i upite. Kupac to **ne može sam** zatražiti kroz sučelje (vidi 3.).

## 2. Pitanja za odvjetnika

1. **Dopuštenost bez obrta:** smije li se plaćeno čuvanje pasa nuditi privatno (Gewerbeordnung: „Gewerbsmäßigkeit“ = samostalno, u namjeri ostvarivanja dobiti, ponavljano)? Gdje je granica, i treba li ograničiti opseg (broj kupaca, godišnji prihod)?
2. **Impressum:** je li obavezan (ECG § 5, Mediengesetz § 25) za privatnu osobu bez obrta, i što točno mora sadržavati (ime, adresa, kontakt e-mail)? Smije li se navesti privatna adresa?
3. **Datenschutz (DSGVO / DSG):** (obrađuju se i ime, e-mail i telefonski broj kupca; telefon služi samo vlasnici za rasprave o upitu) pravna osnova (ugovor, privola), svrha, rokovi čuvanja, prava ispitanika. Što s podacima o psu (nisu osobni podaci sami po sebi, ali jesu uz vlasnika)? Treba li evidencija aktivnosti obrade?
4. **Izvršitelji obrade:** Resend (SAD; standardne ugovorne klauzule / DPA?), hosting za WordPress i Node.js, davatelj e-pošte. Treba li ugovor o obradi s hostingom?
5. **Token u `localStorage`:** je li „strogo nužan“ pa ne treba banner za kolačiće/privolu (TKG 2021 § 165)? Vrijedi li to i za budući Resend (nema kolačića)?
6. **AGB:** što mora sadržavati (otkaz **i Stornogebühr: besplatno do 24 sata prije termina, kasnije 50 % cijene** (odlučeno 10.12.2026.), odgovornost za štetu i bolest psa, cijepljenje, osiguranje, Kennenlernen kao uvjet, otkazni rokovi, zaštita potrošača: pravo na odustanak od ugovora na daljinu, FAGG)?
7. **Odgovornost i osiguranje:** treba li privatno osiguranje odgovornosti (Haftpflicht) za rad s tuđim psima; pokriva li kućno osiguranje plaćenu uslugu?
8. **Rok čuvanja:** koliko dugo čuvati upite, račune i podatke kupca, i kada obrisati (vidi 3.).

## 3. Pitanja za poreznog savjetnika

1. Kako se oporezuje privatni prihod od čuvanja pasa bez obrta (porez na dohodak, „Einkünfte aus sonstiger Tätigkeit“ / „Liebhaberei“, granice oslobođenja)? Treba li prijava poreznoj upravi?
2. **Umsatzsteuer:** vrijedi li oslobođenje za male poduzetnike (Kleinunternehmerregelung) i bez obrta; smije li se prikazati cijena bez napomene o PDV-u?
3. Računi / potvrde o plaćanju: što izdati kupcu i što čuvati (BAO § 132, 7 godina?).
4. Naplata puta iznad 1 km (€ 0,50 po prijeđenom km, povratno): je li to dio cijene usluge ili zasebna naknada, i kako se pokazuje na računu?
5. Plaćanje gotovinom/prijenosom izvan aplikacije: evidencija prihoda.
6. **Sukob brisanja i čuvanja:** brisanje korisnika sada briše i njegove upite, a upiti (s cijenom u trenutku slanja) jedini su zapis o rezervacijama. Ako zakon traži čuvanje evidencije (npr. 7 godina), brisanje računa na zahtjev (DSGVO čl. 17) treba **anonimizirati**, a ne brisati upite. Treba odluka savjetnika prije nego što se ugradi samostalno brisanje računa.

## 4. Što aplikacija već podržava, a što nedostaje (tehničko stanje)

| Tema | Stanje |
| ---- | ------ |
| Brisanje korisnika briše i njegove pse/upite | ✅ (`delete_user`, testirano) |
| **Kupac sam briše račun / traži izvoz podataka** (čl. 15–17 DSGVO) | ❌ nema u sučelju; zasad ručno preko vlasnice. **Odluka potrebna** hoće li se graditi. |
| Automatsko brisanje starih upita / neaktivnih računa | ❌ nema; ovisi o roku čuvanja (2.8) |
| Privola / napomena o privatnosti uz registraciju i kontakt obrazac | ❌ nema; tekst i povezivanje na `/datenschutz` odlučuje odvjetnik |
| Lozinke | hashira WordPress (phpass/bcrypt), minimalno 8 znakova |
| Tokeni za potvrdu e-maila / novu lozinku | u bazi samo sha256, jednokratni, istek 48 h / 1 h |
| Prijenos | HTTPS tek na produkciji (vidi `dio A`) |

## 5. Redoslijed prije objave

1. Odgovori savjetnika na 2. i 3.
2. Tekstovi Impressum, Datenschutz, AGB u WordPressu (stranice `impressum`, `datenschutz`, `agb`). Frontend trenutno prikazuje običan tekst odlomaka; ako tekstovi trebaju naslove/popise/poveznice, treba dodati strukturirani prikaz.
3. Odluka o samostalnom brisanju računa i o rokovima čuvanja.
4. Tek tada javna objava.
