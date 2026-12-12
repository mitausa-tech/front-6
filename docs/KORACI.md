# Koraci izrade projekta: Dog Sitter

> **Za koga je ovaj dokument?** Za početnike. Svaki korak ima **cilj**, **zašto**, **datoteke**, **provjeru** (točna naredba i očekivani rezultat) i **tko** ga radi. Temelji se na [PLAN.md](PLAN.md) (poglavlja 1 i 2).
>
> **Naredbe su za Windows PowerShell 5.1.** Zato `curl.exe` (a ne `curl`, koji je u PowerShellu alias za nešto drugo) i `Copy-Item` (umjesto `cp`).

## Radni tijek (workflow) i podjela modela

| Model      | Uloga                                                                 |
| ---------- | --------------------------------------------------------------------- |
| **Haiku**  | Traži i provjerava činjenice: strukture repozitorija, verzije paketa, nazivi datoteka, dokumentacija. Ništa ne mijenja. |
| **Sonnet** | Piše kod i konfiguraciju te provodi **provjeru** svakog koraka.        |
| **Opus**   | Savjetnik: pregledava rezultat na kraju **svake faze** (kontrolna točka) i odobrava prelazak na sljedeću. |

**Pravilo:** faza se ne zatvara dok Sonnet nije prošao sve provjere, a Opus potvrdio kontrolnu točku. Ovaj dokument je bio priprema i sada je **zapis provedenih koraka**: faze 0–9 su provedene (faza 9 tehnički; objava čeka odluke iz [OBJAVA.md](OBJAVA.md)). Stvarno stanje koda je mjerodavnije od teksta koraka; pokretanje i testovi su u [README.md](../README.md).

## Sadržaj

0. [Faza 0: preduvjeti](#faza-0-preduvjeti)
1. [Faza 1: git i okruženje](#faza-1-git-i-okruženje)
2. [Faza 2: WordPress u Dockeru i JWT](#faza-2-wordpress-u-dockeru-i-jwt)
3. [Faza 3: kostur dodatka `dogsitter-core`](#faza-3-kostur-dodatka-dogsitter-core)
4. [Faza 4: vrste sadržaja, taksonomije, polja i početni podaci](#faza-4-vrste-sadržaja-taksonomije-polja-i-početni-podaci)
5. [Faza 5: pravila i endpointi u dodatku](#faza-5-pravila-i-endpointi-u-dodatku)
6. [Faza 6: React osnova](#faza-6-react-osnova)
7. [Faza 7: stranice](#faza-7-stranice)
8. [Faza 8: `server.js` i Resend](#faza-8-serverjs-i-resend)
9. [Faza 9: produkcija i pravna pitanja](#faza-9-produkcija-i-pravna-pitanja)
10. [Faza 10: automatska priprema lokalnog okruženja](#faza-10-automatska-priprema-lokalnog-okruženja)
11. [Otvorene odluke](#otvorene-odluke)

---

## Faza 0: preduvjeti

### Korak 0.1: alati

- **Cilj:** na računalu su Node.js (LTS), Docker Desktop i git.
- **Zašto:** bez njih se ne mogu pokrenuti ni React ni WordPress.
- **Datoteke:** nijedna.
- **Provjera:**
  ```powershell
  node --version; npm --version; docker --version; docker compose version; git --version
  ```
  Očekivano: pet ispisa s verzijama, bez greške. Docker Desktop mora biti pokrenut (`docker ps` ne smije javiti grešku).
- **Tko:** Haiku provjeri aktualnu LTS verziju Nodea; Sonnet pokreće provjeru.

> **Kontrolna točka 0 (Opus):** svi alati rade; nema potrebe za LocalWP alternativom.

---

## Faza 1: git i okruženje

> **Redoslijed je bitan.** `.gitignore` mora postojati **prije** nego što se stvori `.env`, inače se tajne mogu slučajno commitati (PLAN 2.2, točka 2).

### Korak 1.1: `git init` i `.gitignore`

- **Cilj:** repozitorij s `.gitignore` koji ignorira `node_modules/`, `build/` i `.env`.
- **Zašto:** u front-6 je `.env` commitan, kod nas ne smije biti.
- **Datoteke:** `.gitignore`.
- **Provjera:**
  ```powershell
  git init
  New-Item .env -ItemType File
  git status --short
  ```
  Očekivano: `.env` se **ne** pojavljuje u popisu. Zatim `Remove-Item .env`.
- **Tko:** Sonnet.

### Korak 1.2: `.env.example`

- **Cilj:** predložak varijabli okruženja iz PLAN 2.5 (`VITE_WORDPRESS_URL`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_EMAIL`, `JWT_AUTH_SECRET_KEY`).
- **Zašto:** u git ide samo predložak, bez tajni.
- **Datoteke:** `.env.example`, zatim `Copy-Item .env.example .env`.
- **Provjera:** `git status --short` prikazuje `.env.example`, ali ne `.env`. U `.env` upisati dugi nasumični `JWT_AUTH_SECRET_KEY`.
- **Tko:** Sonnet.

> **Kontrolna točka 1 (Opus):** pregled `.gitignore` i `.env.example`; potvrda da nema tajni u gitu.

---

## Faza 2: WordPress u Dockeru i JWT

### Korak 2.1: `docker-compose.yml` i instalacija WordPressa

- **Cilj:** WordPress na `http://localhost:8080`, instaliran na jeziku „Deutsch (Österreich)“.
- **Zašto:** isto okruženje kod svih, jednostavno brisanje i ponovno pokretanje.
- **Datoteke:** `docker-compose.yml` (polazna verzija iz PLAN 2.5), prazne mape `wordpress/plugins/dogsitter-core/` i `wordpress/acf-json/`.
- **Provjera:**
  ```powershell
  docker compose up -d
  curl.exe -s -o NUL -w "%{http_code}" http://localhost:8080
  ```
  Očekivano: `200` ili `302` (preusmjeravanje na instalaciju). Nakon instalacije u wp-adminu: Postavke → Permalinks → „Beitragsname“.
- **Tko:** Sonnet. Haiku provjeri postoji li još uvijek slika `mariadb:11` i radi li mount putanja.

### Korak 2.2: dodaci i JWT

- **Cilj:** instalirani i aktivirani ACF (≥ 6.1) i „JWT Authentication for WP REST API“.
- **Zašto:** ACF daje CPT-ove i polja, JWT daje prijavu.
- **Datoteke:** nijedna u gitu (dodaci se instaliraju u wp-adminu).
- **Provjera:**
  ```powershell
  (curl.exe -s http://localhost:8080/wp-json/ | ConvertFrom-Json).namespaces -contains 'jwt-auth/v1'
  ```
  Očekivano: `True`. (WordPress u JSON-u escapea kosu crtu kao `jwt-auth\/v1`, pa običan `Select-String "jwt-auth/v1"` nikad ne pronađe podudaranje.)
- **Tko:** Sonnet.

### Korak 2.3: provjera prijave

- **Cilj:** `POST /token` vraća token, `/token/validate` ga prihvaća.
- **Zašto:** cijela prijava u Reactu ovisi o ovome.
- **Provjera:**
  ```powershell
  curl.exe -s -X POST http://localhost:8080/wp-json/jwt-auth/v1/token -d "username=ADMIN_EMAIL&password=LOZINKA"
  curl.exe -s -X POST http://localhost:8080/wp-json/jwt-auth/v1/token/validate -H "Authorization: Bearer TOKEN"
  ```
  Očekivano: prvi vraća JSON s `token`, drugi `200`. Ako drugi vrati `jwt_auth_no_auth_header`, dodati u `.htaccess` blok iz PLAN 2.3 (točka 2) i ponoviti.
- **Tko:** Sonnet.

> **Kontrolna točka 2 (Opus):** token se dobiva i validira; konfiguracija (`JWT_AUTH_SECRET_KEY` iz okruženja) ispravna.

---

## Faza 3: kostur dodatka `dogsitter-core`

> **Zašto prije CPT-ova?** ACF sprema JSON samo ako je putanja postavljena. Ako se CPT-ovi slože prije toga, JSON nikad ne završi u `wordpress/acf-json/` i ništa nije u gitu.

### Korak 3.1: prazan dodatak s ACF Local JSON filterima

- **Cilj:** dodatak koji postavlja `acf/settings/save_json` **i** `acf/settings/load_json` na `wordpress/acf-json/`.
- **Zašto:** CPT-ovi, taksonomije i polja tako žive u gitu (PLAN 2.3).
- **Datoteke:** `wordpress/plugins/dogsitter-core/dogsitter-core.php`.
- **Provjera:** aktivirati dodatak u wp-adminu, napraviti probnu ACF grupu polja, spremiti. Očekivano: `Get-ChildItem wordpress\acf-json` prikazuje novu `.json` datoteku. Putanja mora odgovarati mountu u compose-u (`wp-content/acf-json`). Probnu grupu zatim obrisati.
- **Tko:** Sonnet. Haiku provjeri točna imena ACF filtera u dokumentaciji.

> **Kontrolna točka 3 (Opus):** JSON se stvarno sprema i učitava.

---

## Faza 4: vrste sadržaja, taksonomije, polja i početni podaci

### Korak 4.1: CPT-ovi i taksonomije

- **Cilj:** `service`, `dog`, `inquiry`, `day_off` i taksonomije `price_unit`, `dog_size`, `inquiry_status` (PLAN 2.3).
- **Zašto:** podaci i REST rute za cijeli projekt. `dog`, `inquiry`, `day_off` su `public: false`, `show_in_rest: true`. Nazivi u wp-adminu na njemačkom.
- **Datoteke:** novi JSON-ovi u `wordpress/acf-json/`.
- **Provjera:** sinkronizacija u ACF-u (Sync) prolazi bez greške; `curl.exe -s http://localhost:8080/wp-json/wp/v2/service` vraća `[]`.
- **Tko:** Sonnet.

### Korak 4.2: ACF grupe polja

- **Cilj:** grupe „Leistung – Details“, „Hund – Details“, „Anfrage – Details“, „Freier Tag“, „Startseite“ s uključenim „Show in REST API“ **na svakoj grupi**.
- **Zašto:** inače polja ne stižu u odgovoru pod ključem `acf`.
- **Provjera:** nakon dodavanja jedne usluge, `curl.exe -s http://localhost:8080/wp-json/wp/v2/service` sadrži ključ `acf`.
- **Tko:** Sonnet.

### Korak 4.3: privatni zapisi

- **Cilj:** zapisi tipova `dog`, `inquiry`, `day_off` uvijek se spremaju sa statusom `private`.
- **Zašto:** wp-admin zadano objavljuje zapise. Postavka CPT-a to ne sprječava; potreban je hook u dodatku (npr. filter `wp_insert_post_data`).
- **Datoteke:** `dogsitter-core.php`.
- **Provjera:** ručno dodati pas u wp-adminu i zatim:
  ```powershell
  curl.exe -s http://localhost:8080/wp-json/wp/v2/dog
  curl.exe -s http://localhost:8080/wp-json/wp/v2/inquiry
  ```
  Očekivano: oba vraćaju `[]`.
- **Tko:** Sonnet.

### Korak 4.4: početni podaci (seed)

- **Cilj:** šest usluga iz tablice u PLAN 1 (ključevi, cijene u centima, jedinice), vrijednosti taksonomija i četiri stranice sa slugovima `startseite`, `impressum`, `datenschutz`, `agb`.
- **Zašto:** frontend ima što prikazati, a ključevi (`service_key`) su stalni.
- **Provjera:**
  ```powershell
  curl.exe -s "http://localhost:8080/wp-json/wp/v2/pages?slug=impressum"
  ```
  Očekivano: jedan zapis. `wp/v2/service` vraća šest usluga s točnim `price_cents`.
- **Tko:** Sonnet. **Bez** napomene o PDV-u (odluka 1.12.2026.).
- **Odluka:** godina rođenja Mede (`meda_birth_year`): u planu je 2019, **još treba potvrditi s vlasnicom** (PLAN 2.3).

> **Kontrolna točka 4 (Opus):** pregled shema i provjera privatnosti (`[]` za `dog`, `inquiry`, `day_off`).

---

## Faza 5: pravila i endpointi u dodatku

### Korak 5.1: uloga `customer` i zaštita

- **Cilj:** uloga `customer` (samo `read`), bez pristupa wp-adminu, bez admin trake; `/wp/v2/users` samo za administratora.
- **Zašto:** inače bi popis korisnika bio javan, a kupac bi mogao mijenjati podatke izravno.
- **Provjera:**
  ```powershell
  curl.exe -s -o NUL -w "%{http_code}" http://localhost:8080/wp-json/wp/v2/users
  ```
  Očekivano: `401` ili `403` bez tokena.
- **Provjera s tokenom kupca** (napraviti probnog kupca i prijaviti se; prijetnja je prijavljeni kupac, ne samo anonimni posjetitelj):
  - `GET /wp-json/wp/v2/inquiry` → `[]`;
  - `POST /wp-json/wp/v2/dog` → odbijeno;
  - `GET /wp-json/wp/v2/users` → odbijeno.
- **Tko:** Sonnet.

### Korak 5.2: JWT dodaci

- **Cilj:** odgovor prijave sadrži `role` i `email_verified`; token vrijedi 7 dana (`jwt_auth_expire`).
- **Provjera:** odgovor `POST /token` sadrži ta polja.
- **Tko:** Sonnet.

### Korak 5.3: registracija i potvrda e-maila

- **Cilj:** `POST /register`, `POST /verify-email`, `POST /resend-verification`, `GET /me` (PLAN 2.3). Token vrijedi 48 sati, sprema se samo njegov hash. Honeypot polje.
- **Provjera:** registracija vraća uspjeh; u bazi nema tokena u čistom obliku; `GET /me` s tokenom vraća `email_verified`.
- **Tko:** Sonnet.
- **Odlučeno (10.12.2026.):** lokalni „mail catcher“ nije potreban; u razvoju se link za potvrdu upisuje u `wp-content/debug.log` (`WP_DEBUG_LOG`), jer se u bazi čuva samo hash tokena.

### Korak 5.4: psi, upiti i dostupnost

- **Cilj:** `/my/dogs` (GET/POST), `/my/dogs/{id}` (PUT), `/my/inquiries` (GET/POST), `/my/inquiries/{id}/cancel`, `/availability`.
- **Zašto:** sve što kupac smije radi se ovdje, a ne preko `/wp/v2/...`.
- **Provjera (za `POST /my/inquiries`, šest provjera iz PLAN 2.3, svaka zasebno):**

  | # | Provjera | Očekivano |
  | - | -------- | --------- |
  | 1 | e-mail nije potvrđen | `403`, kod `email_not_verified` |
  | 2 | pas drugog kupca | odbijeno |
  | 3 | neaktivna ili nepostojeća usluga | odbijeno |
  | 4 | usluga nije `MEET_AND_GREET`, a pas nema obavljeno upoznavanje i `compatible_with_meda = yes` | `409`, kod `meet_and_greet_required` |
  | 5 | datum u prošlosti, nevaljan ili neradni dan | odbijeno |
  | 6 | ispravan upit | spremljen kao `private`, status `neu`, s `price_cents_snapshot` |

  Dodatno: kupac ne može upisati polja „samo owner“ i ne dobiva `owner_notes`.
- **Tko:** Sonnet piše i testira; **Opus pregledava sigurnosna pravila** (to je najosjetljiviji dio projekta).
- **Otvoreno:** PLAN upućuje na „poglavlje 5“ (tok rezervacije), ali ono još **nije napisano** (postoje samo poglavlja 1 i 2). Provjere se zasad temelje isključivo na popisu u PLAN 2.3. Poglavlje treba napisati.

### Korak 5.5: e-mailovi

- **Cilj:** e-mail vlasniku pri novom upitu, e-mail kupcu pri promjeni statusa (de-AT); šalje se preko `wp_mail()` (sendmail poslužitelja, bez SMTP dodatka, odlučeno 10.12.2026.).
- **Provjera:** e-mail se lokalno čita iz loga (odlučeno 10.12.2026., vidi tablicu odluka).
- **Tko:** Sonnet.

> **Kontrolna točka 5 (Opus):** sigurnosni pregled svih endpointa i pravila prije nego što React krene koristiti API.

---

## Faza 6: React osnova

### Korak 6.1: `package.json` iz front-6

- **Cilj:** projekt s istim paketima i skriptama kao front-6 (React 19, Vite (prvotno `react-scripts`, zamijenjen), `react-router-dom` 7, Bootstrap 5, `react-bootstrap-icons`, `express`, `dotenv`, `concurrently`).
- **Zašto:** isto kao u tečaju; poznate, radne verzije.
- **Datoteke:** `package.json`, `index.html`, `vite.config.js`, `src/index.jsx`, `src/App.jsx`.
- **Provjera:** `npm install`, zatim `npm run web` (ne `npm start`: ta skripta pokreće i `server.js`, kojeg još nema, pa `concurrently -k` ugasi i React). Aplikacija se otvara na `http://localhost:3000`. Do faze 8 uvijek `npm run web`.
- **Tko:** Haiku čita front-6 `package.json`; Sonnet piše.
- **Ako `npm install` zbog peer-ovisnosti ne uspije:** pokušati `npm install --legacy-peer-deps` i zabilježiti to u README-u. Ne pretpostavljati unaprijed da će se pojaviti problem. Ne koristiti `npx create-react-app` (zastario).
- **Odluka:** Proveden prelazak na Vite (2.12.2026.); TypeScript se ne koristi (10.12.2026.); varijable okruženja čitati samo u `src/services/wordpress.js`.

### Korak 6.2: temeljne datoteke (ovim redom)

1. `src/services/wordpress.js`: URL-ovi (`WP_CUSTOM_URL` → `dogsitter/v1`).
2. `src/services/api.js`: `wpRequest()` s tokenom; na `401`/`403` s `jwt_auth_invalid_token` odjava i preusmjeravanje na `/anmelden`.
3. `src/services/mappers.js`: `snake_case` ↔ `camelCase`.
4. `src/utils/format.js`: cijene i datumi (`Intl` s `de-AT`).
5. `src/i18n/de-AT.js`: svi tekstovi sučelja.
6. `src/context/AuthContext.js`: token, `displayName`, `role`, `emailVerified`; pri pokretanju poziva `/token/validate`.
7. `src/components/ProtectedRoute.js` s propom `role`.
8. Rute iz tablice u PLAN 2.4 u `App.jsx`.

- **Provjera:** `npm run web` bez grešaka; prijava admin računa vraća token i `role`; `/dashboard` bez prijave preusmjerava na `/anmelden`; greške se prikazuju kao običan tekst (bez `dangerouslySetInnerHTML`).
- **Tko:** Sonnet.

> **Kontrolna točka 6 (Opus):** pregled sigurnosti klijenta (`localStorage` token, bez XSS-a) i strukture.

---

## Faza 7: stranice

Redoslijed: javne, zatim račun, zatim nadzorna ploča.

| Podfaza | Stranice (PLAN 2.4) | Provjera |
| ------- | ------------------- | -------- |
| 7.1 Javne | `/`, `/leistungen`, `/kontakt`, `/impressum`, `/datenschutz`, `/agb` | Cijene se prikazuju kao „€ 18,00“, datumi kao „30.11.2026“, na stranici nema napomene o PDV-u, dob Mede se računa iz godine rođenja. |
| 7.2 Račun | `/registrieren`, `/anmelden`, `/email-bestaetigen`, `/konto`, `/konto/hunde`, `/konto/anfragen`, `/konto/anfrage-neu` | Registracija → poruka o potvrdi e-maila; usluge osim upoznavanja su skrivene dok upoznavanje nije obavljeno (UX), a backend svejedno odbija (`409`). |
| 7.3 Dashboard | `/dashboard`, `/dashboard/anfragen`, `/dashboard/kalender`, `/dashboard/kunden`, `/dashboard/leistungen`, `/dashboard/freie-tage` | Samo `owner` ulazi; promjena statusa upita radi; kalendar prikazuje potvrđene termine. |

- **Odluke (donesene):** kalendar je FullCalendar; naplata puta dulje od 1 km je € 0,50 po km; „Passwort vergessen“ ima vlastiti endpoint (vidi tablicu odluka niže).
- **Tko:** Sonnet gradi; Haiku traži dokumentaciju biblioteke kalendara; Opus pregledava na kraju svake podfaze.

> **Kontrolna točka 7 (Opus):** cjelokupan prolaz: kupac se registrira, potvrdi e-mail, upozna s Medom, pošalje upit, vlasnica ga potvrdi i termin se vidi u kalendaru.

---

## Faza 8: `server.js` i Resend

- **Cilj:** `/api/contact` preko Resenda, poruke na de-AT, `CONTACT_EMAIL` = adresa vlasnice.
- **Zašto:** API ključ ne smije završiti u pregledniku.
- **Datoteke:** `server.js`.
- **Provjera:** od sada `npm start` (pokreće `server.js` na `:3001` i React); slanje obrasca s `/kontakt` vraća uspjeh i stiže e-mail; ključ se ne pojavljuje u `build/`:
  ```powershell
  npm run build
  Select-String -Path build\assets\*.js -Pattern "STVARNA_VRIJEDNOST_RESEND_KLJUCA" -SimpleMatch
  ```
  Očekivano: nema pogodaka. (Traži se stvarna vrijednost iz `.env`, ne općeniti niz. Varijabla bez prefiksa `VITE_` ionako nikad ne ulazi u build, pa ova provjera pokazuje da je ključ ostao samo na serveru.)
- **Napomena (provedeno):** u razvoju `vite.config.js` (`server.proxy`) preusmjerava `/api` na `:3001`. Dok `RESEND_API_KEY` i `CONTACT_EMAIL` nisu u `.env`, `/api/contact` odgovara `503`.
- **Tko:** Sonnet.

---

## Faza 9: produkcija i pravna pitanja

- WordPress na poddomeni, React build na glavnoj domeni, oboje preko HTTPS-a; CORS ograničen na domenu frontenda; hosting u EU/Austriji (PLAN 2.6).
- Resend navesti u izjavi o privatnosti kao izvršitelja obrade.
- Pravna pitanja (privatna djelatnost bez obrta, oporezivanje, rok čuvanja) vode se u [`OBJAVA.md`](OBJAVA.md) (dio B). Taj dokument još treba provjeriti i dopuniti.
- **Tko:** Sonnet priprema; **pravna pitanja rješava odvjetnik i porezni savjetnik**, ne model.

> **Završna kontrolna točka (Opus):** sigurnosni i pravni pregled prije objave.

---

## Faza 10: automatska priprema lokalnog okruženja

> Dodano 2.12.2026. Fazama 2 i 4 gore opisani su koraci kako su se prvi put radili **ručno**; od sada ih na svježem računalu obavlja `docker compose up -d`.

### Korak 10.1: servis `wpcli` i skripta `wordpress/bootstrap/init.sh`

- **Cilj:** `docker compose up -d` na praznom računalu daje potpuno spreman WordPress: instaliran, s dodacima, trajnim poveznicama, ACF definicijama i početnim podacima.
- **Zašto:** prije toga je trebalo ručno proći sedam koraka (instalacija, dodaci, permalinks, ACF Sync, seed…), a `seed.php` se nigdje nije pokretao sam. Zaborav jednog koraka dao bi prazan ili pokvaren sajt.
- **Datoteke:** `docker-compose.yml` (novi servis `wpcli`, slika `wordpress:cli`, jednokratan, `restart: "no"`), `wordpress/bootstrap/init.sh` (redoslijed koraka), `wordpress/bootstrap/sync-acf.php` (isto što i ACF → Sync, bez prepisivanja `acf-json`), `.gitattributes` (`*.sh` uvijek s LF završecima).
- **Redoslijed u `init.sh`:** čekanje na bazu → `wp core install` (samo ako nije instaliran; korisnik `owner`, podaci iz `.env`; briše se početni sadržaj WordPressa) → jezik de_AT → ACF + JWT preuzimanje, aktivacija s `dogsitter-core` → permalinks `/%postname%/` (samo ako nisu već postavljeni) → ACF sinkronizacija → `seed.php`.
- **Idempotentnost:** svaki korak provjerava stanje, pa ponovno `docker compose up -d` (koji svaki put pokrene `wpcli`) ništa ne dupla i ne prepisuje. ACF uvoz preskače stavke kojih je baza aktualna.
- **Provjera:** na praznom stanju (`docker compose down -v`, zatim `docker compose up -d`; pričekati da `docker compose logs wpcli` ispiše „Gotovo.“):
  ```powershell
  curl.exe -s "http://localhost:8080/wp-json/wp/v2/service"      # šest usluga s točnim price_cents
  curl.exe -s "http://localhost:8080/wp-json/wp/v2/inquiry"      # []
  curl.exe -s -o NUL -w "%{http_code}" http://localhost:8080/wp-json/wp/v2/users   # 401
  ```
  Provjereno 2.12.2026. na odvojenom Compose projektu (port 18080, `WP_PORT`): čisto pokretanje i drugo pokretanje daju 6 usluga, 4 stranice (`startseite`, `impressum`, `datenschutz`, `agb`), `meda_birth_year` 2019, prijava admina i `/me` rade, `acf-json` ostaje nepromijenjen.
- **Napomena:** `WP_ADMIN_EMAIL` i `WP_ADMIN_PASSWORD` u `.env` moraju biti popunjeni prije prvog pokretanja (inače `wpcli` završi s greškom i objašnjenjem u zapisniku). Već instalirane instance se ne diraju: instalacija se preskače.
- **Tko:** Sonnet.

---

## Otvorene odluke

| Odluka | Blokira korak |
| ------ | ------------- |
| ✅ Godina rođenja Mede: 2019. (potvrđeno 2.12.2026.) | 4.4, 7.1 |
| ✅ Lokalno primanje e-maila: mail catcher nije potreban, link za potvrdu čita se iz loga (odlučeno 10.12.2026.) | 5.3, 5.5 |
| ✅ Poglavlje 5 u PLAN.md napisano prema izgrađenom kodu; vlasnica ga treba pregledati (★ stavke) | 5.4, 7.2 |
| ✅ Naplata puta dulje od 1 km: € 0,50 po km iznad prvog, obračun za povratni put (PLAN 2.3) | 7.1 |
| ✅ CRA → Vite (provedeno) | 6.1 |
| ✅ Kalendar: FullCalendar, ostaje v6 (zrelija linija; v7 je novi) (odlučeno 2.12.2026.) | 7.3 |
| ✅ „Passwort vergessen“: vlastiti endpoint (odlučeno 2.12.2026.) | 7.2 |
| Hosting za WordPress i Node.js (objavu provodi vlasnik projekta ručno, odlučeno 10.12.2026.; hosting još nije odabran) | 9 |
| ✅ E-mail na produkciji: za sada `wp_mail()` / sendmail poslužitelja, bez SMTP dodatka (odlučeno 10.12.2026.) | 5.3, 9 |
| ✅ TypeScript: ne (odlučeno 10.12.2026.) | 6.1 |
| ✅ Jednake greške prijave (JWT i `wp-login.php`) | 5.2 |
