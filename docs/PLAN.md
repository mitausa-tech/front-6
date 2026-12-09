# Plan projekta: Dog Sitter

> **Za koga je ovaj dokument?** Za sve koji tek počinju s HTML-om, CSS-om, JavaScriptom/TypeScriptom i Reactom. Svaki korak objašnjava **što** radimo i **zašto**.
>
> **Jezici u projektu:**
>
> - **Stranica** (sve što posjetitelj vidi): austrijski njemački (de-AT), npr. „Jänner“ umjesto „Januar“, „€ 25,00“, datumi „30.11.2026“.
> - **Dokumentacija, plan, komentari u kodu i commit poruke:** hrvatski.
> - **Imena u kodu** (varijable, funkcije, tablice): engleski, jer je to uobičajeno i lakše je pronaći pomoć na internetu.

---

## Sadržaj

1. [O projektu](#1-o-projektu)
2. [Tehnologije (dev stack)](#2-tehnologije-dev-stack)
5. [Tok rezervacije s obaveznim upoznavanjem](#5-tok-rezervacije-s-obaveznim-upoznavanjem)
6. [Vizualni dizajn](#6-vizualni-dizajn-toplo-i-prirodno)

> Redoslijed izrade, korak po korak: [`KORACI.md`](KORACI.md).

---

## 1. O projektu

**Dog Sitter** je web-stranica osobe koja čuva pse (u daljnjem tekstu: **vlasnica/vlasnik stranice** ili **Owner**). Stranica ima tri glavna dijela:

| Dio                            | Tko ga koristi           | Što radi                                                                                                       |
| ------------------------------ | ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Javni dio**                  | svi posjetitelji         | Početna stranica s pričom (tko sam, zašto čuvam pse), usluge i cijene, kontakt, pravne stranice.               |
| **Korisnički račun**           | kupci (Customer)         | Registracija, unos podataka o psu, slanje upita za termin, pregled vlastitih termina.                          |
| **Nadzorna ploča** (Dashboard) | vlasnik stranice (Owner) | Pregled i obrada upita, nadolazeći termini u kalendaru i u popisu, kupci i psi, usluge i cijene, neradni dani. |

**Uloge:** postoje samo dvije – `owner` (vlasnik stranice) i `customer` (kupac).

**Zašto je potreban korisnički račun?** Da bi se smanjio spam. Upit može poslati samo netko tko je potvrdio svoju e-mail adresu.

**Važno pravilo:** vlasnik stranice i sam ima psa: **Meda**, mješanka (Mischling), 7 godina (stanje 2026., na stranici kasnije računati iz godine rođenja), ženka (Hündin), kastrirana. Zato je **prvo upoznavanje („Kennenlernen“) i provjera slaganja pasa obavezna** prije bilo koje druge usluge. To se jasno piše na stranici (napomena/„Hinweis“) i provodi u kodu (vidi [poglavlje 5](#5-tok-rezervacije-s-obaveznim-upoznavanjem)).

### Usluge

| Usluga (na stranici, de-AT)          | Ključ u kodu     | Cijena (na stranici) | U centima (`priceCents`) | Jedinica (`priceUnit`) |
| ------------------------------------ | ---------------- | -------------------- | ------------------------ | ---------------------- |
| Kennenlernen & Verträglichkeitscheck | `MEET_AND_GREET` | kostenlos            | `0`                      | Termin (ca. 45 Min.)   |
| Gassi gehen                          | `WALK`           | € 18,00 pro Stunde   | `1800`                   | Stunde                 |
| Tagesbetreuung                       | `DAY_CARE`       | € 35,00 pro Tag      | `3500`                   | Tag                    |
| Urlaubsbetreuung mit Übernachtung    | `OVERNIGHT`      | € 45,00 pro Nacht    | `4500`                   | Nacht                  |
| Betreuung bei Ihnen zu Hause         | `HOME_VISIT`     | € 20,00 pro Besuch   | `2000`                   | Besuch (bis 30 Min.)   |
| Begleitung zum Tierarzt              | `VET_VISIT`      | € 30,00 pro Besuch   | `3000`                   | Besuch (bis 1 Std.)    |

Usluge se spremaju u bazu podataka, a ne izravno u kod. Tako vlasnik kasnije može sam dodati novu uslugu („usw.“) ili promijeniti cijenu bez programiranja.

**Kako su određene cijene** (istraživanje tržišta 30.11.2026, vidi [izvore](#izvori-za-ovo-poglavlje)): cijene su u srednjem dijelu raspona za privatne čuvare pasa u Austriji, ispod cijena hotela za pse (Hundepension).

| Usluga                    | Što smo pronašli na tržištu (AT, 2025./2026.)                                                                     | Naša cijena |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------- | ----------- |
| Upoznavanje               | Većina čuvara i platformi nudi besplatno prvo upoznavanje.                                                        | besplatno   |
| Gassi                     | Privatni čuvari oko € 13/sat (prosjek); u Beču oko € 15 po šetnji ili € 20–22 po satu; profesionalci € 20/šetnja. | € 18/sat    |
| Dnevna skrb               | Privatni čuvari oko € 25–37/dan; hoteli za pse € 46–65/dan.                                                       | € 35/dan    |
| Noćenje                   | Privatni čuvari oko € 25–50/noć; hoteli za pse € 70–85 s noćenjem.                                                | € 45/noć    |
| Posjet kod kupca kod kuće | Oko € 13–20 po posjetu.                                                                                           | € 20/posjet |
| Pratnja veterinaru        | Oko € 25 po satu.                                                                                                 | € 30/posjet |

> ✅ **Odlučeno (1.12.2026.):** cijene se prikazuju **bez napomene o PDV-u**, a usluga se nudi **privatno** (bez obrta, bez UID-broja). Napomena „inkl. 20 % MwSt.“ uklonjena je s `/leistungen`, a oznaka o PDV-u iz AGB-a (`/agb#preise`). Dolazak do 1 km je uključen u cijenu, popusta nema.
> ⚠️ **Za odvjetnika i poreznog savjetnika:** smije li se plaćeno čuvanje pasa nuditi privatno, bez obrta, i kako se oporezuje privatni prihod (porez na dohodak, računi/potvrde, rok čuvanja). Vidi [`docs/OBJAVA.md`](OBJAVA.md) (dio B).
> ✅ **Odlučeno (2.12.2026.):** dolazak do 1 km (jedan smjer) je uključen. Za svaki dodatni kilometar udaljenosti naplaćuje se **€ 0,50 po prijeđenom kilometru, obračunato za povratni put (dakle € 1,00 po dodatnom kilometru udaljenosti)**. Iznos odgovara austrijskom službenom kilometru za osobni automobil (`amtliches Kilometergeld`, € 0,50/km); vlasnica ga smije promijeniti (zasad je u `src/i18n/de-AT.js`). Godina rođenja Mede: **2019.** potvrđena.

### Cijene i plaćanje

Cijene se **prikazuju na stranici**, a **plaća se osobno** (gotovinom ili bankovnim prijenosom nakon usluge). Online plaćanja nema. To znatno smanjuje pravni i tehnički posao, jer nisu potrebni pružatelj plaćanja, povrat novca ni dodatni odjeljak u izjavi o privatnosti.

---

## 2. Tehnologije (dev stack)

> **Polazište:** projekt se gradi na repozitoriju s tečaja [`tomi9186/front-6`](https://github.com/tomi9186/front-6) (projekt „MENUTO“). Iz njega preuzimamo strukturu mapa, spajanje na WordPress, prijavu s JWT-om i mali Express server za kontakt obrazac. Sadržaj (kafići, jelovnici) zamjenjujemo psima, uslugama i upitima.

### 2.1 Pregled

```
┌───────────────────────────────┐   HTTPS + JSON           ┌─────────────────────────────────┐
│ Frontend: React               │ ───────────────────────▶ │ Backend: WordPress (headless)   │
│ localhost:3000                │   Authorization: Bearer  │ localhost:8080/wp-json          │
│ sve što posjetitelj vidi      │ ◀─────────────────────── │ CPT, taksonomije, ACF polja,    │
└──────────────┬────────────────┘                          │ JWT prijava, dogsitter-core     │
               │ /api/contact                              └─────────────────────────────────┘
┌──────────────▼────────────────┐
│ server.js (Express)           │ ──▶ Resend (slanje e-maila)
│ localhost:3001                │
└───────────────────────────────┘
```

**Što znači „headless“?** WordPress ovdje služi samo kao baza podataka, administracija i API. Posjetitelji nikad ne vide WordPress temu. Sve što vide crta React, a podatke dohvaća preko WordPress REST API-ja (`/wp-json/...`).

| Sloj              | Tehnologija                                                                                    | Zašto                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Frontend          | React 19, Vite, JavaScript, `react-router-dom` 7, Bootstrap 5, `react-bootstrap-icons` | Isto kao u front-6, pa se znanje s tečaja može izravno primijeniti.                      |
| Backend           | WordPress (headless) + ACF + „JWT Authentication for WP REST API“ + vlastiti dodatak `dogsitter-core` | Vlasnik dobiva gotovu administraciju; vrste sadržaja i polja slažu se klikanjem, bez puno PHP-a. |
| Kontakt obrazac   | `server.js` (Express) + Resend                                                                 | API ključ za slanje e-maila ne smije završiti u pregledniku.                             |
| Baza podataka     | MariaDB (MySQL)                                                                                | Standardna baza za WordPress.                                                            |
| Lokalni razvoj    | Docker Compose (WordPress + MariaDB); alternativa za početnike: LocalWP                        | Isto okruženje kod svih, jednostavno brisanje i ponovno pokretanje.                      |

> ✅ Create React App je zamijenjen **Viteom** (provedeno); **TypeScript se ne koristi** (odlučeno 10.12.2026.). Varijable okruženja čitaju se na jednom mjestu, u `src/services/wordpress.js`.

### 2.2 Što preuzimamo iz front-6

| Datoteka u front-6                  | Što radi                                                       | Promjena za Dog Sitter                                                                                     |
| ----------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `src/services/wordpress.js`         | Gradi URL-ove API-ja iz `VITE_WORDPRESS_URL`.             | `WP_CUSTOM_URL` pokazuje na naš namespace `dogsitter/v1` (umjesto `custom/v1`).                           |
| `src/context/AuthContext.jsx`        | Sprema JWT i ime korisnika u `localStorage`.                   | Dodatno sprema `role` i `emailVerified`; `nadimak` preimenovati u `displayName` (imena u kodu na engleskom). |
| `src/components/ProtectedRoute.js`  | Pušta na rutu samo prijavljene.                                | Dobiva prop `role` (`"customer"` ili `"owner"`).                                                           |
| `src/pages/dashboard/Prijava.js`    | Prijava preko `/jwt-auth/v1/token`.                            | Postaje `SignIn.js`, tekstovi na de-AT.                                                                    |
| `src/pages/dashboard/Registracija.js` | Registracija preko `/custom/v1/register`, zatim automatska prijava. | Postaje `SignUp.js`; nakon registracije poruka „Bitte bestätigen Sie Ihre E-Mail-Adresse“.               |
| `wpRequest()` u `Upravljanje.js`    | Pomoćna funkcija za zahtjeve s tokenom.                        | Seli se u `src/services/api.js` i koristi se svugdje.                                                      |
| `src/pages/Page.js`                 | Prikazuje WordPress stranicu po ID-u.                          | Dohvaća po **slugu** (`/pages?slug=impressum`), jer se ID razlikuje lokalno i na serveru.                  |
| `src/components/WpImage.js`         | Prikazuje istaknutu sliku iz WordPressa.                       | Ostaje (slike usluga i pasa).                                                                              |
| `server.js`                         | Express: `/api/contact` preko Resenda, u produkciji poslužuje build. | Ostaje; poruke na de-AT, `CONTACT_EMAIL` = adresa vlasnika.                                           |
| `src/pages/dashboard/wp.json`       | Izvoz ACF postavki.                                            | Novi izvoz, ali u `wordpress/acf-json/` (vidi 2.3).                                                         |
| `src/components/vjezbe/`, stranice MENUTO-a | Vježbe s tečaja i sadržaj MENUTO-a.                   | Ne preuzimamo.                                                                                             |

> ⚠️ **Tri stvari iz front-6 koje ovdje radimo drukčije:**
>
> 1. U front-6 mapa `docs/` sadrži **gotov build** za GitHub Pages. Kod nas je `docs/` za **dokumentaciju** (ovaj plan, `OBJAVA.md`). Build ide u `build/` i ne commita se.
> 2. U front-6 je `.env` commitan u git. Kod nas u git ide samo `.env.example`; `.env` je u `.gitignore`.
> 3. Prijava i registracija u front-6 prikazuju poruke o greškama preko `dangerouslySetInnerHTML`. Kod nas se greške prikazuju kao običan tekst. HTML iz WordPressa prikazujemo samo za sadržaj koji je napisao vlasnik (npr. pravne stranice).

### 2.3 Backend: WordPress (headless)

#### Dodaci (plugins)

| Dodatak                                  | Čemu služi                                                                                           |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Advanced Custom Fields (ACF)**, ≥ 6.1   | Vlastite vrste sadržaja (CPT), taksonomije i polja. Od verzije 6.1 to može i besplatna verzija.      |
| **JWT Authentication for WP REST API**   | Prijava: e-mail + lozinka → token (JWT). Namespace `jwt-auth/v1`, isto kao u front-6.                |
| **`dogsitter-core`** (naš dodatak)       | Ono što WordPress i ACF ne znaju sami: uloga `customer`, potvrda e-maila, pravilo upoznavanja, „moji“ psi i upiti. |
| *(bez SMTP dodatka)*                     | ✅ Odlučeno 10.12.2026.: za sada e-mailove šalje WordPress preko `wp_mail()` i sendmaila poslužitelja. SMTP dodatak tek ako poruke ne stižu ili završavaju u spamu. |

#### Uloge

| Uloga u planu | Uloga u WordPressu                     | Prava                                                                                         |
| ------------- | -------------------------------------- | --------------------------------------------------------------------------------------------- |
| `owner`       | `administrator` (samo jedan račun)     | Sve: preko `/wp/v2/...` s tokenom, i u wp-adminu.                                             |
| `customer`    | vlastita uloga `customer`, samo `read` | Ne smije u wp-admin i ne može pisati preko `/wp/v2/...`. Radi samo preko `dogsitter/v1/...`. |

**Zašto tako?** Kupac s pravom samo `read` ne može ništa pokvariti preko standardnog API-ja. Sve što kupac smije raditi prolazi kroz naše endpointe, a oni provjeravaju pravila.

#### Vrste sadržaja (Custom Post Types)

Imena u kodu na engleskom, nazivi u wp-adminu na njemačkom (vlasnik ih vidi).

| CPT (ključ) | U wp-adminu  | REST ruta        | Tko čita                                           | Tko piše                                   |
| ----------- | ------------ | ---------------- | -------------------------------------------------- | ------------------------------------------ |
| `service`   | Leistungen   | `/wp/v2/service` | svi (javno)                                        | owner                                      |
| `dog`       | Hunde        | `/wp/v2/dog`     | owner; kupac samo svoje, preko `dogsitter/v1/my/dogs` | kupac (svoje), owner                     |
| `inquiry`   | Anfragen     | `/wp/v2/inquiry` | owner; kupac samo svoje, preko `dogsitter/v1/my/inquiries` | kupac stvara, owner mijenja status   |
| `day_off`   | Freie Tage   | `/wp/v2/day_off` | owner; javno samo datumi, preko `dogsitter/v1/availability` | owner                             |
| `page` (ugrađeno) | Seiten | `/wp/v2/pages`   | svi                                                | owner                                      |

Stranice (`page`) sa slugovima: `startseite`, `impressum`, `datenschutz`, `agb`.

**Potvrđeni upit = termin.** Ne postoji posebna vrsta sadržaja za termine; termin je upit sa statusom `bestaetigt`. Tako ima manje podataka koje treba održavati usklađenima.

> ⚠️ **Važno za privatnost:** `dog`, `inquiry` i `day_off` postavljaju se kao **ne-javni** (`public: false`, ali `show_in_rest: true`), a zapisi se spremaju sa statusom **`private`**. Tada ih preko `/wp/v2/...` vidi samo administrator. **Test:** zahtjev bez tokena na `/wp-json/wp/v2/inquiry` mora vratiti prazan popis `[]`.

#### Taksonomije

| Taksonomija      | Na CPT-u  | Vrijednosti (slug → naziv)                                                                                   |
| ---------------- | --------- | ------------------------------------------------------------------------------------------------------------ |
| `price_unit`     | `service` | `termin` → Termin, `stunde` → Stunde, `tag` → Tag, `nacht` → Nacht, `besuch` → Besuch                         |
| `dog_size`       | `dog`     | `klein` → klein, `mittel` → mittel, `gross` → groß                                                           |
| `inquiry_status` | `inquiry` | `neu` → Neu, `bestaetigt` → Bestätigt, `abgelehnt` → Abgelehnt, `storniert` → Storniert, `erledigt` → Erledigt |

**Zašto taksonomije?** Jer se po njima može filtrirati izravno u REST API-ju (npr. `/wp/v2/inquiry?inquiry_status=3`), isto kao `venue_type` i `lokacija` u front-6. Vlasnik može dodati novu vrijednost u wp-adminu bez programiranja.

#### ACF polja

Za **svaku** grupu polja uključiti „Show in REST API“ (zadano je isključeno). Vrijednosti tada stižu u odgovoru pod ključem `acf`.

**`service`** – grupa „Leistung – Details“

| Polje                     | Tip         | Primjer          | Napomena                                                       |
| ------------------------- | ----------- | ---------------- | -------------------------------------------------------------- |
| `service_key`             | Text        | `WALK`           | Stalni ključ za kod (vidi tablicu usluga u pogl. 1). Ne mijenjati. |
| `price_cents`             | Number      | `1800`           | Cijena u centima, da nema grešaka sa zaokruživanjem decimala.  |
| `unit_note`               | Text        | `ca. 45 Min.`    | Dodatak uz jedinicu.                                           |
| `requires_meet_and_greet` | True/False  | `true`           | `false` samo za `MEET_AND_GREET`.                              |
| `sort_order`              | Number      | `20`             | Redoslijed na `/leistungen`.                                   |
| `is_active`               | True/False  | `true`           | Neaktivne usluge se ne prikazuju i ne mogu se rezervirati.     |

Naziv usluge = naslov zapisa, opis = sadržaj zapisa, jedinica = taksonomija `price_unit`.

> **Imena:** u planu (pogl. 1) stoje `priceCents` i `priceUnit`. U WordPressu se piše `snake_case` (`price_cents`, `price_unit`), kao u front-6. U Reactu se koristi `camelCase` (`priceCents`, `priceUnit`). Pretvaranje se radi **na jednom mjestu**: `src/services/mappers.js`.

**`dog`** – grupa „Hund – Details“

| Polje                  | Tip         | Tko ga mijenja | Napomena                                         |
| ---------------------- | ----------- | -------------- | ------------------------------------------------ |
| `birth_year`           | Number      | kupac          | Dob se računa u frontendu.                       |
| `breed`                | Text        | kupac          | npr. „Mischling“.                                |
| `sex`                  | Select      | kupac          | `male` → Rüde, `female` → Hündin                 |
| `neutered`             | True/False  | kupac          | kastriran/kastrirana                             |
| `vaccinated_until`     | Date Picker | kupac          |                                                  |
| `health_notes`         | Textarea    | kupac          | alergije, lijekovi                               |
| `behavior_notes`       | Textarea    | kupac          | npr. strah od bicikala                           |
| `photo`                | Image       | kupac          |                                                  |
| `meet_and_greet_done`  | True/False  | **samo owner** | Postavlja se nakon upoznavanja; poništava ga svaka izmjena podataka koju napravi kupac (pogl. 5.1). |
| `compatible_with_meda` | Select      | **samo owner** | `pending` / `yes` / `no`                         |
| `owner_notes`          | Textarea    | **samo owner** | Kupac ih ne vidi.                                |

`dogsitter-core` kod upisa kupca **ignorira** polja „samo owner“ i ne vraća `owner_notes` kupcu.

**`inquiry`** – grupa „Anfrage – Details“

| Polje                | Tip                 | Napomena                                                          |
| -------------------- | ------------------- | ----------------------------------------------------------------- |
| `dog`                | Post Object → `dog` |                                                                   |
| `service`            | Post Object → `service` |                                                               |
| `start_at`           | Date Time Picker    |                                                                   |
| `end_at`             | Date Time Picker    | za `OVERNIGHT` i `DAY_CARE` može obuhvatiti više dana             |
| `message`            | Textarea            | poruka kupca                                                      |
| `price_cents_snapshot` | Number            | Cijena u trenutku upita (sprema backend). Kasnija promjena cijene ne mijenja stare upite. |
| `cancellation_fee_cents` | Number          | samo owner; backend ga postavlja pri kasnom otkazivanju (50 %), vlasnica ga može izmijeniti (npr. oprostiti). |
| `owner_note`         | Textarea            | samo owner                                                        |

Autor zapisa (`post_author`) = kupac koji je poslao upit.

**`day_off`** – grupa „Freier Tag“: `date_from`, `date_to` (Date Picker), `note` (Text, samo owner).

**Stranica `startseite`** – grupa „Startseite“: `meda_birth_year` (Number, npr. `2019` – ⏳ provjeriti s vlasnikom). Priča „tko sam, zašto čuvam pse“ piše se u sadržaj stranice.

**ACF „Local JSON“:** `dogsitter-core` postavlja spremanje ACF postavki u `wordpress/acf-json/` (filter `acf/settings/save_json`). Tako su CPT-ovi, taksonomije i polja **u gitu**, a na novom računalu ih se samo sinkronizira u wp-adminu (ACF → „Sync“).

#### Prijava s JWT-om

**Što je JWT?** Nakon prijave server vraća dugačak potpisani niz znakova (token). Frontend ga šalje uz svaki zahtjev u zaglavlju `Authorization: Bearer <token>`. Server po potpisu zna da je token pravi i kojem korisniku pripada, bez kolačića i sesija.

1. **`wp-config.php`** (vrijednost nikad u git):
   ```php
   define('JWT_AUTH_SECRET_KEY', 'dugi-nasumicni-niz');
   define('JWT_AUTH_CORS_ENABLE', true);
   ```
2. **Apache (`.htaccess`)** – mnogi serveri ne prosljeđuju zaglavlje `Authorization` PHP-u. Ako `/token/validate` vrati `jwt_auth_no_auth_header`, dodati:
   ```apache
   RewriteEngine on
   RewriteCond %{HTTP:Authorization} ^(.*)
   RewriteRule ^(.*) - [E=HTTP_AUTHORIZATION:%1]
   ```
3. **Endpointi** (`/wp-json/jwt-auth/v1/...`):

   | Metoda | Ruta              | Tijelo                     | Odgovor                                                  |
   | ------ | ----------------- | -------------------------- | -------------------------------------------------------- |
   | POST   | `/token`          | `{ username, password }`   | `{ token, user_email, user_display_name, ... }`          |
   | POST   | `/token/validate` | – (token u zaglavlju)      | `200` ako je token valjan                                |

   Korisničko ime = e-mail adresa (kao u front-6).
4. **Dodatak u odgovoru:** `dogsitter-core` preko filtera `jwt_auth_token_before_dispatch` dodaje `role` i `email_verified`, da frontend odmah zna što prikazati.
5. **Trajanje tokena:** filter `jwt_auth_expire`, npr. 7 dana. Nakon isteka korisnik se ponovno prijavljuje.
6. **Frontend:**
   - pri pokretanju aplikacije poziva `/token/validate`; ako token nije valjan → odjava,
   - na odgovor `401`/`403` s kodom `jwt_auth_invalid_token` → odjava i preusmjeravanje na `/anmelden`.

> ⚠️ **Sigurnost:** token se, kao u front-6, sprema u `localStorage`. To je jednostavno, ali ga zlonamjerni JavaScript (XSS) može pročitati. Zato: nikad `dangerouslySetInnerHTML` za tekst koji je unio korisnik, a u produkciji obavezno HTTPS.

#### Vlastiti dodatak `dogsitter-core`

Mapa: `wordpress/plugins/dogsitter-core/`. Ovdje je **sav PHP** projekta; cilj je da ga bude što manje.

**Endpointi** (namespace `dogsitter/v1`):

| Metoda   | Ruta                          | Tko                  | Što radi                                                                                 |
| -------- | ----------------------------- | -------------------- | ---------------------------------------------------------------------------------------- |
| POST     | `/register`                   | javno                | Stvara korisnika s ulogom `customer`, šalje e-mail s linkom za potvrdu (de-AT). Honeypot polje kao u `server.js`. |
| POST     | `/verify-email`               | javno                | `{ token }` → `email_verified = 1`. Token vrijedi 48 sati, u bazi se sprema samo njegov hash. |
| POST     | `/resend-verification`        | prijavljen           | Ponovno šalje e-mail za potvrdu.                                                         |
| GET      | `/me`                         | prijavljen           | Ime, uloga, `email_verified`.                                                            |
| GET/POST | `/my/dogs`                    | `customer`           | Popis vlastitih pasa / novi pas.                                                         |
| PUT      | `/my/dogs/{id}`               | `customer` (vlasnik psa) | Izmjena psa (bez polja „samo owner“).                                                 |
| GET/POST | `/my/inquiries`               | `customer`           | Popis vlastitih upita / novi upit (provjere ispod).                                      |
| POST     | `/my/inquiries/{id}/cancel`   | `customer`           | Otkazivanje → status `storniert`.                                                        |
| GET      | `/availability?from=&to=`     | javno                | Zauzeti dani (neradni dani + potvrđeni termini), **bez** osobnih podataka.               |

Owner ne treba posebne endpointe: s admin tokenom koristi `/wp/v2/inquiry`, `/wp/v2/dog`, `/wp/v2/service`, `/wp/v2/day_off` i `/wp/v2/users`.

**Provjere kod `POST /my/inquiries`** (provodi pravilo iz [poglavlja 5](#5-tok-rezervacije-s-obaveznim-upoznavanjem)):

1. e-mail je potvrđen, inače `403` s kodom `email_not_verified`;
2. pas pripada prijavljenom kupcu;
3. usluga postoji i aktivna je;
4. ako usluga **nije** `MEET_AND_GREET`: psu mora biti `meet_and_greet_done = true` i `compatible_with_meda = yes`, inače `409` s kodom `meet_and_greet_required`;
5. datumi su ispravni, u budućnosti i ne padaju na neradni dan;
6. zapis se sprema kao `private`, status `neu`, s `price_cents_snapshot`.

**Ostalo u dodatku:**

- e-mail vlasniku kad stigne novi upit ili ga kupac otkaže; e-mail kupcu kad vlasnik promijeni status (de-AT);
- uloga `customer` ne smije u wp-admin i ne vidi admin traku;
- `/wp/v2/users` dostupan samo administratoru (inače bi popis korisnika bio javan);
- putanja za ACF Local JSON (vidi gore);
- dodavanje `role` i `email_verified` u odgovor JWT prijave;
- običan tekst: WordPress sprema `&` kao `&amp;` (naslov psa koji unese kupac, ime korisnika), pa API (`/my/dogs`, `/me`, JWT) i e-mailovi taj zapis pretvaraju natrag u `&` (`dogsitter_plain()`); naslove iz `/wp/v2/...` pretvara frontend (`htmlToText`);
- vremenska zona stranice je `Europe/Vienna` dok vlasnica u wp-adminu ne odabere drugu (WordPress je zadano postavlja na UTC; odabrani grad ili „UTC“ se poštuje, a ručni pomak „UTC+0“ izgleda kao zadano stanje pa postaje `Europe/Vienna`); termini se unose kao zidno vrijeme u Austriji, a „početak mora biti u budućnosti“ uspoređuje se s trenutnim vremenom stranice;
- neobavezna polja psa (godina rođenja, cijepljenje, veličina) briše prazna vrijednost u zahtjevu; polje koje nije poslano ostaje kako jest.

### 2.4 Frontend: React

**Pravilo podjele:** sve što WordPress (zajedno s ACF-om, JWT-om i `dogsitter-core`) ne radi sam, radi React. Ali: **pravila koja štite podatke uvijek su u backendu.** Frontend ih ponavlja samo radi boljeg iskustva (UX), jer se frontend može zaobići (npr. zahtjevom iz `curl`-a).

| Zadatak                                                       | Gdje                     | Kako / zašto                                                                                 |
| ------------------------------------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------- |
| Prikaz cijene „€ 18,00“                                       | frontend                 | `Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' })`; backend daje samo `1800`. |
| Datumi „30.11.2026“, mjeseci „Jänner“                         | frontend                 | `Intl.DateTimeFormat('de-AT', ...)`; jedna pomoćna datoteka `src/utils/format.js`.          |
| Dob Mede                                                      | frontend                 | Tekuća godina − `meda_birth_year`; uvijek točno bez ručnog ažuriranja.                      |
| Svi tekstovi sučelja na de-AT                                 | frontend                 | Na jednom mjestu: `src/i18n/de-AT.js`.                                                       |
| Kalendar u Dashboardu                                         | frontend                 | WordPress nema kalendar. Biblioteka (npr. FullCalendar s de-AT lokalom) ili vlastita mjesečna mreža. |
| Popis nadolazećih termina                                     | frontend + REST          | Filtriranje po `inquiry_status`, sortiranje po `start_at`.                                   |
| Procjena cijene u obrascu (npr. 3 Nächte × € 45,00)           | frontend                 | Samo prikaz; cijenu za upit sprema backend (`price_cents_snapshot`).                         |
| „Hinweis“ i skrivanje usluga dok upoznavanje nije obavljeno   | frontend (UX) + backend (pravilo) | Kupac odmah vidi što smije rezervirati; backend svejedno provjerava.                |
| Zauzeti dani u odabiru datuma                                 | frontend                 | Podaci iz `/dogsitter/v1/availability`.                                                      |
| Provjera obrazaca (obavezna polja, format e-maila)            | frontend (UX) + backend  | Brza povratna informacija; backend ponovno provjerava.                                       |
| Zaštićene rute (`customer` / `owner`)                          | frontend                 | `ProtectedRoute` s propom `role`; backend ionako provjerava token.                           |
| Nadzorna ploča za svakodnevni rad                             | frontend                 | Jednostavnije od wp-admina; wp-admin ostaje za postavke.                                     |
| Kontakt obrazac                                               | `server.js`              | Resend API ključ ostaje na serveru.                                                          |

#### Rute (URL-ovi na stranici)

| Ruta                     | Stranica                                    | Pristup     |
| ------------------------ | ------------------------------------------- | ----------- |
| `/`                      | Startseite (priča, Meda, „Hinweis“)         | javno       |
| `/leistungen`            | Leistungen & Preise                         | javno       |
| `/kontakt`               | Kontakt                                     | javno       |
| `/impressum`, `/datenschutz`, `/agb` | WordPress stranice po slugu     | javno       |
| `/registrieren`, `/anmelden`, `/email-bestaetigen` | račun                | javno       |
| `/passwort-vergessen`, `/passwort-zuruecksetzen` | zaboravljena lozinka (vlastiti tok, dodano 2.12.2026.) | javno |
| `/konto`                 | Übersicht (status upoznavanja)              | `customer`  |
| `/konto/hunde`           | Meine Hunde                                 | `customer`  |
| `/konto/anfragen`        | Meine Anfragen und Termine                  | `customer`  |
| `/konto/anfrage-neu`     | Neue Anfrage                                | `customer`  |
| `/dashboard`             | Übersicht                                   | `owner`     |
| `/dashboard/anfragen`    | Anfragen bearbeiten                         | `owner`     |
| `/dashboard/kalender`    | Kalender                                    | `owner`     |
| `/dashboard/kunden`      | Kunden & Hunde                              | `owner`     |
| `/dashboard/leistungen`  | Leistungen & Preise                         | `owner`     |
| `/dashboard/freie-tage`  | Freie Tage                                  | `owner`     |

#### Struktura mapa

```
dog-sitter/
├── docs/                     # dokumentacija (hrvatski): PLAN.md, KORACI.md, OBJAVA.md
├── wordpress/                # samo NAŠ kod za WordPress, ne cijeli WordPress
│   ├── plugins/dogsitter-core/
│   ├── acf-json/             # izvoz CPT-ova, taksonomija i polja
│   ├── bootstrap/            # init.sh + sync-acf.php: automatska priprema pri "docker compose up -d"
│   └── seed/seed.php         # početni podaci (usluge, stranice, taksonomije)
├── index.html                # Vite ulaz
├── vite.config.js            # dev server :3000, proxy /api, build u build/
├── eslint.config.js
├── tests/                    # vidi tests/README.md
├── src/
│   ├── components/           # Layout (zaglavlje i podnožje), ProtectedRoute, Picture, Blocks (tekst iz WordPressa), ...
│   ├── context/AuthContext.jsx
│   ├── hooks/useAsync.js
│   ├── i18n/de-AT.js         # svi tekstovi sučelja
│   ├── pages/
│   │   ├── public/           # Home, Services, Contact, LegalPage
│   │   ├── account/          # Account, SignIn, Register, VerifyEmail, ForgotPassword, ResetPassword, Dogs, Inquiries, NewInquiry
│   │   └── dashboard/        # Overview, Inquiries, Calendar, Customers, ServicesAdmin, DaysOff
│   ├── services/
│   │   ├── wordpress.js      # URL-ovi API-ja
│   │   ├── api.js            # wpRequest() s tokenom
│   │   ├── mappers.js        # snake_case (WP) ↔ camelCase (React)
│   │   ├── content.js        # javni sadržaj (usluge, stranice, dostupnost)
│   │   ├── customer.js       # /dogsitter/v1/my/... (kupac)
│   │   └── owner.js          # /wp/v2/... s tokenom vlasnice
│   ├── utils/                # format (cijene i datumi, de-AT), estimate (procjena cijene), appointments, dog, text
│   ├── App.jsx
│   └── index.jsx
├── docker-compose.yml
├── server.js                 # /api/contact
├── .env.example
└── package.json
```

### 2.5 Lokalno pokretanje

**`.env.example`**

```bash
# Frontend – sve s VITE_ završava u pregledniku, ovdje NIKAD tajne
VITE_WORDPRESS_URL=http://localhost:8080

# server.js (samo na serveru)
RESEND_API_KEY=
RESEND_FROM_EMAIL="Dog Sitter <kontakt@example.at>"
CONTACT_EMAIL=

# docker-compose (WordPress)
JWT_AUTH_SECRET_KEY=
```

**`docker-compose.yml`** (polazna verzija; stvarna datoteka u repozitoriju dodatno ima servis `wpcli` za automatsku pripremu, vidi korake niže)

```yaml
services:
  db:
    image: mariadb:11
    environment:
      MARIADB_DATABASE: wordpress
      MARIADB_USER: wordpress
      MARIADB_PASSWORD: wordpress
      MARIADB_ROOT_PASSWORD: root
    volumes:
      - db:/var/lib/mysql

  wordpress:
    image: wordpress:latest
    ports:
      - "8080:80"
    depends_on:
      - db
    environment:
      WORDPRESS_DB_HOST: db
      WORDPRESS_DB_USER: wordpress
      WORDPRESS_DB_PASSWORD: wordpress
      WORDPRESS_DB_NAME: wordpress
      JWT_AUTH_SECRET_KEY: ${JWT_AUTH_SECRET_KEY}
      WORDPRESS_CONFIG_EXTRA: |
        define('JWT_AUTH_SECRET_KEY', getenv('JWT_AUTH_SECRET_KEY'));
        define('JWT_AUTH_CORS_ENABLE', true);
    volumes:
      - ./wordpress/plugins/dogsitter-core:/var/www/html/wp-content/plugins/dogsitter-core
      - ./wordpress/acf-json:/var/www/html/wp-content/acf-json

volumes:
  db:
```

**Koraci:**

1. `cp .env.example .env` i ispuniti vrijednosti.
2. `docker compose up -d`. Servis `wpcli` (jednokratan, slika `wordpress:cli`, skripta `wordpress/bootstrap/init.sh`) **sam** instalira WordPress
   (jezik „Deutsch (Österreich)“, admin `owner` iz `WP_ADMIN_EMAIL`/`WP_ADMIN_PASSWORD`), preuzme i aktivira ACF, JWT Authentication for WP REST API i `dogsitter-core`,
   postavi Permalinks na „Beitragsname“ (inače `/wp-json/...` ne radi), sinkronizira ACF („Sync“ za grupe iz `acf-json`) i pokrene `wordpress/seed/seed.php`.
   Sve je idempotentno. Napredak: `docker compose logs -f wpcli` (gotovo kad piše „Gotovo.“).
3. `npm install`, zatim `npm start` → React na `:3000` i `server.js` na `:3001` (kao u front-6).
4. Provjera: `POST /wp-json/jwt-auth/v1/token` vraća token; `GET /wp-json/wp/v2/inquiry` bez tokena vraća `[]`; `GET /wp-json/wp/v2/service` vraća šest usluga.

> Ručni put (ako se `wpcli` ne želi koristiti): instalirati WordPress u pregledniku, ručno aktivirati dodatke, postaviti Permalinks, u ACF-u pokrenuti „Sync“ i seed pokrenuti s `wp eval-file`. Vidi [`KORACI.md`](KORACI.md), faza 10.

### 2.6 Produkcija (ukratko)

- WordPress na poddomeni (npr. `api.<domena>.at`), React build na glavnoj domeni, oboje preko **HTTPS-a**.
- `server.js` poslužuje build i `/api/contact` (`npm run start:prod`, kao u front-6), za što je potreban hosting s Node.js-om.
- CORS ograničiti na domenu frontenda.
- Hosting u EU/Austriji. Resend (slanje e-maila) navesti u izjavi o privatnosti kao izvršitelja obrade → dodati u [`docs/OBJAVA.md`](OBJAVA.md) (dio B).

### 2.7 Otvorena pitanja (dev stack)

> ✅ **Odlučeno:** Vite umjesto Create React App (provedeno); kalendar je FullCalendar v6 (2.12.2026.); „Passwort vergessen“ ima vlastiti endpoint (2.12.2026.);
> prijava preko Googlea za sada **ne**, zbog dodatnog posla oko zaštite podataka.
>
> ✅ TypeScript: **ne** (odlučeno 10.12.2026.). Objavu (go-live) provodi vlasnik projekta ručno ([`OBJAVA.md`](OBJAVA.md)); hosting još nije odabran.

### Izvori za ovo poglavlje

- [tomi9186/front-6 (GitHub)](https://github.com/tomi9186/front-6): polazni repozitorij
- [JWT Authentication for WP REST API (wordpress.org)](https://wordpress.org/plugins/jwt-authentication-for-wp-rest-api/)
- [Tmeister/wp-api-jwt-auth (GitHub)](https://github.com/Tmeister/wp-api-jwt-auth): `.htaccess` i konfiguracija
- [ACF: WP REST API Integration](https://www.advancedcustomfields.com/?p=296011)
- [ACF 6.1: Custom Post Types i taksonomije](https://wpengine.com/blog/acf-version-6-1/)
- [WordPress: REST API za vlastite vrste sadržaja](https://developer.wordpress.org/rest-api/extending-the-rest-api/adding-rest-api-support-for-custom-content-types/)

---

## 5. Tok rezervacije s obaveznim upoznavanjem

> ⚠️ **Opisuje kod kako je izgrađen (faze 5 i 7, 2.12.2026.)**, a ne unaprijed odlučena pravila. Vlasnica treba pregledati i potvrditi
> ili izmijeniti svaku stavku, posebno brojčana ograničenja i pravila otkazivanja (označena ★: izmislio ih je model).

### 5.1 Redoslijed za kupca

1. Registracija (ime, e-mail, **telefon**, lozinka ≥ 8 znakova) → e-mail s linkom za potvrdu (vrijedi 48 h, jednokratan). Telefon vidi i mijenja samo vlasnica (poziva kupca kad treba pojedinosti).
2. Prijava, unos psa (`/konto/hunde`).
3. Upit za **Kennenlernen** (`MEET_AND_GREET`, besplatan). Samo on je ponuđen dok pas nije prošao upoznavanje.
4. Vlasnica potvrdi upit i nakon sastanka na `/dashboard/kunden` označi psa: **„Kennenlernen erledigt“** i **„Passt zu Meda“ = ja** (ili „nein“).
5. Tek tada su ostale usluge dostupne za tog psa; kupac šalje upit (`/konto/anfrage-neu`).
6. Vlasnica potvrdi ili odbije upit; potvrđeni se vide u kalendaru.

✅ **Odlučeno (8.12.2026.): svaka izmjena psa poništava upoznavanje.** Kad kupac spremi psa i bilo koji njegov podatak se stvarno promijeni
(ime, pasmina, godina rođenja, spol, kastracija, veličina, cijepljenje, zdravstvene napomene ili napomene o ponašanju), `meet_and_greet_done`
postaje `false`, a `compatible_with_meda = yes` vraća se na `pending`. Ocjena `no` ostaje. Spremanje bez promjene i odbijen zahtjev ne mijenjaju ništa;
izmjene koje vlasnica radi u dashboardu ili wp-adminu ne poništavaju upoznavanje. Obrazac psa na to upozorava kupca.
✅ **Odlučeno (10.12.2026.): sve se izmjene računaju** (i produljeno cijepljenje), a vlasnica o poništenju **nije obaviještena e-mailom** (vidi se samo u dashboardu).
✅ **Odlučeno (10.12.2026.): upit za uslugu koja traži upoznavanje ne može se potvrditi dok pas nema „Kennenlernen erledigt“ i „Passt zu Meda“ = ja** (`409 meet_and_greet_required`, REST). U dashboardu je „Bestätigen“ tada isključen uz objašnjenje; već potvrđeni termin se ne otkazuje sam, nego se označava upozorenjem, a vlasnica ga može otkazati.

### 5.2 Provjere pri slanju upita (`POST /dogsitter/v1/my/inquiries`), ovim redom

| # | Provjera | Neuspjeh |
| - | -------- | -------- |
| 1 | e-mail kupca je potvrđen | `403 email_not_verified` |
| 2 | pas pripada prijavljenom kupcu | `400 invalid_dog` |
| 3 | usluga postoji, objavljena je i aktivna | `400 invalid_service` |
| 4 | osim `MEET_AND_GREET`: pas ima `meet_and_greet_done` **i** `compatible_with_meda = yes` | `409 meet_and_greet_required` |
| 5 | datumi: valjani, `end_at` nije prije `start_at`, početak je u budućnosti, ★ razmak ≤ 60 dana, nijedan dan nije „freier Tag“ | `400 invalid_dates` / `dates_in_past` / `range_too_long`, `409 day_off` |
| 6 | zapis se sprema kao `private`, status `neu`, s `price_cents_snapshot` (cijena u trenutku slanja) | |

★ Dodatna ograničenja: najviše **10 pasa** po kupcu (`too_many_dogs`), najviše **10 otvorenih (`neu`) upita** (`too_many_open_inquiries`), tekstovi ≤ **2000** znakova.
★ Telefon pri registraciji je obavezan: 6 do 15 znamenki, uz razmak i znakove `+ ( ) / -` (`invalid_phone`); poslije ga mijenja samo vlasnica.
★ Ime pri registraciji: najviše 80 znakova; dopuštena su slova, brojke, razmak i znakovi `. , ' ’ & ( ) -`; poveznice nisu dopuštene. Dnevna ograničenja (24 h, po računu): najviše **5** e-mailova s poveznicom za potvrdu i **5** za reset lozinke
(`too_many_mails`, `429`), najviše **20** poslanih upita (`too_many_inquiries`, `429`).
★ `end_at` nije obavezan (jednodnevni upit); tada je kraj jednak početku.
Sučelje dodatno **skriva** usluge koje pas još ne smije birati (UX); pravilo provodi backend. U obrascu za upit kupac još vidi **procjenu cijene** (`utils/estimate.js`; nije obvezujuća)
i upozorenje za dan na koji vlasnica ne radi (slanje je tada onemogućeno) ili na kojem već ima potvrđen termin (samo upozorenje; ✅ odlučeno 10.12.2026.: dvostruka rezervacija se ne zabranjuje, odlučuje vlasnica). Podaci dolaze iz javnog `/availability`.

### 5.3 Statusi upita

`neu` → vlasnica: **`bestaetigt`** ili **`abgelehnt`**; `bestaetigt` → vlasnica: **`erledigt`**.
★ Kupac može **stornirati** (`storniert`) samo upit koji je `neu` ili `bestaetigt`; svaki drugi status daje `409 not_cancellable`.
✅ **Odlučeno (10.12.2026.): rok za otkazivanje je 24 sata.** Potvrđeni termin kupac otkazuje besplatno najkasnije 24 sata prije početka. Otkaže li ga kasnije (a prije početka), backend zapisuje **naknadu od 50 %** procijenjene cijene (isti obračun kao procjena u obrascu: sati, dani, noći; bez puta; polje `cancellation_fee_cents`, vlasnica je može izmijeniti), a vlasnica to vidi u e-mailu i na kartici upita. Sučelje prije otkazivanja prikazuje iznos, a zahtjev nosi iznos koji je kupac vidio (`expected_fee_cents`): ako je u međuvremenu viši, poslužitelj odbija (`409 cancel_fee_changed`) i traži novu potvrdu. Otvoreni (`neu`) upit uvijek je besplatan.
✅ **Odlučeno (9.12.2026., potvrđeno 10.12.2026.): potvrđeni termin koji je već počeo kupac ne može otkazati** (`409 appointment_past`); iznimku može napraviti samo vlasnica (dashboard: „Stornieren“, bez naknade). Otvoreni (`neu`) upit može se otkazati i nakon početka.
Naknada se ne naplaćuje u aplikaciji (plaća se osobno); mora biti navedena u AGB ([`OBJAVA.md`](OBJAVA.md), dio B).
✅ **Odlučeno (8.12.2026.): otkazan upit ne može se potvrditi.** `storniert` je zato konačan status (inače bi se potvrda mogla dobiti zaobilazno,
preko drugog statusa): REST odbija svaku promjenu s `409 inquiry_cancelled`, a postavljanje ili dodavanje statusa mimo REST-a (wp-admin, `wp post term set/add`)
odmah se vraća na `storniert`, bez e-maila kupcu. Namjerno uklanjanje statusa naredbom (`wp post term remove`) nije pokriveno. Ostali prijelazi statusa ne provjeravaju se na poslužitelju.
Kalendar prikazuje samo `bestaetigt`. Slobodni dani prikazuju se kao pozadina i blokiraju nove upite.

### 5.4 E-mailovi

| Događaj | Prima | Predmet |
| ------- | ----- | ------- |
| registracija / „Link erneut senden“ | kupac | Bitte bestätigen Sie Ihre E-Mail-Adresse |
| novi upit | vlasnica (`admin_email`) | Neue Anfrage |
| vlasnica promijeni status | kupac | Ihre Anfrage: <status> |
| kupac sam otkaže (odlučeno 8.12.2026.) | vlasnica (`admin_email`) | Anfrage storniert (s napomenom je li termin već bio potvrđen i, ako je otkazan prekasno, iznosom Stornogebühr) |
| „Passwort vergessen“ | kupac (samo uloga `customer`) | Neues Passwort festlegen (link vrijedi 1 h, ★ najviše 1 e-mail u minuti po računu) |
| kontakt obrazac | vlasnica (preko Resenda) | Neue Nachricht über das Kontaktformular von … |

### 5.5 Privatnost

Kupac vidi samo svoje pse i upite (tuđi zapis daje `404`). Kupac **ne može mijenjati profil** (ime, e-mail, telefon, lozinka se mijenja samo preko „Passwort vergessen“); smije samo unositi i mijenjati svoje pse (brisanje psa nije predviđeno). Telefon vidi i mijenja samo vlasnica (`/wp/v2/users`, polje `phone`). Polja „samo vlasnica“ (`meet_and_greet_done`, `compatible_with_meda`, `owner_notes`, `owner_note`)
kupac ne može mijenjati niti čitati u napomenama. Javni `/availability` vraća samo datume (slobodni dani i zauzeti dani), bez imena i ID-jeva.
Brisanje korisnika briše i njegove pse i upite ★ (vidi [`OBJAVA.md`](OBJAVA.md) (dio B), rok čuvanja), osim kad se u wp-adminu odabere „sadržaj dodijeli drugome“: tada ostaju i prelaze na odabranog korisnika.
Svaka promjena lozinke (u WordPressu ili „Passwort vergessen“) poništava sve ranije izdane prijave (JWT).
XML-RPC je potpuno isključen (`403`, bez zaglavlja X-Pingback).

## 6. Vizualni dizajn („toplo i prirodno“)

Odluke: svijetla tema (bez dark moda), zaobljeni oblici, krem pozadina, zelena + terakota. Bootstrap 5 ostaje, ali se **preoblikuje preko Sass varijabli**
(`src/styles/_variables.scss`), a ne inline stilovima. Ne mijenjaju se logika, API pozivi ni rute; klase koje testovi koriste (`.alert-danger`, `.card`, `tr`, `form button`, `.fc-*`) su zadržane.

### 6.1 Paleta (kontrast prema krem pozadini #fbf6ec, WCAG AA)

| Uloga | Boja | Kontrast |
| ----- | ---- | -------- |
| Tekst (ink) | `#2b2a26` | 13,3 : 1 |
| Sekundarni tekst | `#6b665c` | 5,3 : 1 |
| Primarna (šuma) | `#2f5d46`, hover `#234836` | 7,0 : 1; bijeli tekst na njoj 7,6 : 1 |
| Akcent (terakota) | `#b4492b`, hover `#983b21` | 5,0 : 1; bijeli tekst na njoj 5,4 : 1 |
| Pozadine | krem `#fbf6ec`, šalvija `#e3ede4`, pijesak (rubovi) `#e7dcc8`, marelica `#f2c9a5` (samo dekor) | n/a |

Glavni poziv na akciju (`.btn-accent`) je terakota, ostalo je zeleno. Fokus: terakota obrub 3 px s odmakom, svuda (`:focus-visible`).

### 6.2 Fontovi i gdje su stilovi

- Naslovi **Fredoka**, tekst **Nunito**: paketi `@fontsource-variable/fredoka` i `@fontsource-variable/nunito` (lokalni woff2 u buildu, CSP `font-src 'self'` prolazi, nema CDN-a).
- Stilovi: `src/styles/main.scss` (uvozi samo potrebne Bootstrap dijelove), `_variables.scss` (paleta, radijusi, fontovi), `_components.scss` (zaglavlje, hamburger, podnožje, hero, kartice, kalendar…). `sass` je devDependency; `vite.config.js` utišava poznata `@import` upozorenja Bootstrapa 5.
- Hamburger izbornik (ispod 768 px) je React stanje u `Layout.jsx` (bez Bootstrap JS-a), s `aria-expanded`/`aria-controls`; zatvara se nakon klika na vezu. Link „Zum Inhalt springen“ je prvi element.
- `prefers-reduced-motion` je poštovan (animacije se gase). Nema `text-transform` u CSS-u (testovi čitaju `innerText`).

### 6.3 Slike i njihova zamjena

Sve slike su **lokalni SVG placeholderi** u `src/assets/images/placeholders/` (apstraktne ilustracije, ne fotografije). Karta slotova je `src/assets/images/slots.js`,
komponenta je `src/components/Picture.jsx` (fiksni `aspect-ratio` + `object-fit: cover`, `width`/`height`, `loading="lazy"` osim hero/logo). Alt tekstovi su u `src/i18n/de-AT.js` (`de.images`);
slike usluga i prazna stanja su dekorativne (`alt=""`).

**Kako zamijeniti:** stavite pravu sliku u tu mapu i u `slots.js` promijenite jedan `import` (npr. `./placeholders/hero.svg` → `./real/hero.webp`), te po potrebi `width`/`height`/`ratio`. Alt tekst promijenite u `de.images` (ukloniti „(Platzhalter)“).

| Slot | Datoteka (placeholder) | Preporučena veličina / format | Omjer | Gdje se koristi |
| ---- | ---------------------- | ----------------------------- | ----- | --------------- |
| `logo` | `logo.svg` | SVG (ili PNG 256×256); mora raditi u krugu | 1 : 1 | zaglavlje, podnožje |
| `hero` | `hero.svg` | 1600×1200 WebP/AVIF + JPEG, ≤ 200 kB | 4 : 3 | Početna (iznad pregiba, `eager`) |
| `meda` | `meda.svg` | 800×800 WebP + JPEG, ≤ 100 kB (izrezuje se u krug) | 1 : 1 | Početna, „Das ist Meda“ |
| `owner` | `owner.svg` | 800×800 WebP + JPEG, ≤ 100 kB | 1 : 1 | Kontakt (samo od 768 px širine) |
| `service-MEET_AND_GREET` | `service-meetgreet.svg` | 1200×800 WebP + JPEG, ≤ 120 kB | 3 : 2 | Leistungen, kartica |
| `service-WALK` | `service-gassi.svg` | isto | 3 : 2 | Leistungen |
| `service-DAY_CARE` | `service-tagesbetreuung.svg` | isto | 3 : 2 | Leistungen |
| `service-OVERNIGHT` | `service-uebernachtung.svg` | isto | 3 : 2 | Leistungen |
| `service-HOME_VISIT` | `service-hausbesuch.svg` | isto | 3 : 2 | Leistungen |
| `service-VET_VISIT` | `service-tierarzt.svg` | isto | 3 : 2 | Leistungen |
| `empty-dogs` | `empty-dogs.svg` | 800×533 WebP (ili ostaviti SVG) | 3 : 2 | Meine Hunde (prazno stanje) |
| `empty-inquiries` | `empty-inquiries.svg` | 800×533 WebP (ili ostaviti SVG) | 3 : 2 | Meine Anfragen (prazno stanje) |

Savjeti: fotografije izvesti u WebP (kvaliteta ~80) ili AVIF s JPEG rezervom (`<picture>` se može dodati u `Picture.jsx` na jednom mjestu); na hero slici glavni motiv držati u sredini jer se na mobitelu rubovi režu. Novi ključ usluge u WordPressu dobiva sliku dodavanjem slota `service-<KEY>` u `slots.js` (bez njega kartica nema sliku).
