# Kako je izgrađen Dog Sitter: vodič za početnike

> **Za koga je ovaj dokument?** Za nekoga tko **nikad nije radio na front-endu** (dijelu web-stranice koji korisnik vidi) i želi shvatiti cijeli projekt dovoljno dobro da u njemu može sam mijenjati stvari. Svaki pojam objašnjavamo **kad se prvi put pojavi**, a uz svaku temu odgovaramo na dva pitanja: **što** je to i **zašto** je napravljeno baš tako.
>
> **Jezici u projektu** (isto kao u [`PLAN.md`](PLAN.md)):
>
> - **Stranica** (sve što posjetitelj vidi): austrijski njemački (de-AT), npr. „Jänner“, „€ 25,00“, „30.11.2026“. Njemačke tekstove ovdje navodimo samo kao primjere.
> - **Dokumentacija i komentari u kodu:** hrvatski.
> - **Imena u kodu** (varijable, funkcije, tablice, datoteke): engleski.

---

## Sadržaj

0. [Kako koristiti ovaj dokument i rječnik pojmova](#0-kako-koristiti-ovaj-dokument-i-rječnik-pojmova)
1. [Velika slika](#1-velika-slika)
2. [Karta repozitorija](#2-karta-repozitorija)
3. [Osnove front-enda (priručnik)](#3-osnove-front-enda-priručnik)
4. [Kako se React aplikacija pokreće](#4-kako-se-react-aplikacija-pokreće)
5. [Prijava i razgovor s backendom](#5-prijava-i-razgovor-s-backendom)
6. [Obilazak stranica](#6-obilazak-stranica)
7. [Obrasci koje treba naučiti prvo](#7-obrasci-koje-treba-naučiti-prvo)
8. [Izgled i stilovi](#8-izgled-i-stilovi)
9. [Tekstovi, formatiranje i slike](#9-tekstovi-formatiranje-i-slike)
10. [Backend: WordPress i dodatak `dogsitter-core`](#10-backend-wordpress-i-dodatak-dogsitter-core)
11. [`server.js`: kontakt obrazac](#11-serverjs-kontakt-obrazac)
12. [Pravilo upoznavanja od početka do kraja](#12-pravilo-upoznavanja-od-početka-do-kraja)
13. [Lokalno pokretanje korak po korak](#13-lokalno-pokretanje-korak-po-korak)
14. [Testovi](#14-testovi)
15. [Kako napraviti uobičajene izmjene](#15-kako-napraviti-uobičajene-izmjene)
16. [Zamke i poznata ograničenja](#16-zamke-i-poznata-ograničenja)
17. [Razlike u odnosu na PLAN.md](#17-razlike-u-odnosu-na-planmd)
18. [Što čitati dalje](#18-što-čitati-dalje)

---

## 0. Kako koristiti ovaj dokument i rječnik pojmova

**Preporučeni redoslijed za potpunog početnika:**

1. Pročitaj poglavlja **1, 2 i 3**: velika slika, karta mapa i priručnik osnova.
2. Otvori editor, pa uz poglavlja **4 i 5** čitaj stvarne datoteke ([`src/index.jsx`](../src/index.jsx), [`src/App.jsx`](../src/App.jsx), [`src/services/api.js`](../src/services/api.js)).
3. Poglavlje **7** (obrasci) je najvažnije za razumijevanje stranica: kad ga savladaš, svaka stranica u `src/pages/` postaje čitljiva.
4. Poglavlja **10–12** su za backend i za pravilo upoznavanja.
5. Poglavlje **13** pokreni na svom računalu, a **15** je „kuharica“ za izmjene.

> ✅ **Savjet:** ne pokušavaj naučiti sve odjednom. Svaka stranica u projektu koristi isti mali skup ideja (poglavlje 7). Kad razumiješ jednu, razumiješ ih sve.

### Rječnik pojmova

Pojmovi su poredani otprilike redom kojim ih trebaš. Dulja objašnjenja su u poglavlju 3.

| Pojam | Jednostavno objašnjenje |
| ----- | ----------------------- |
| **Front-end** | Sve što korisnik vidi i klika u pregledniku. Ovdje: React aplikacija. |
| **Back-end** | „Kuhinja“ koju korisnik ne vidi: sprema podatke i provodi pravila. Ovdje: WordPress i `server.js`. |
| **Preglednik (browser)** | Program (Edge, Chrome, Firefox) koji prikazuje web-stranice. |
| **HTML** | Jezik kojim se opisuje *struktura* stranice: naslov, odlomak, gumb, obrazac. Kao kostur. |
| **CSS** | Jezik kojim se opisuje *izgled*: boje, razmaci, fontovi. Kao odjeća na kosturu. |
| **JavaScript (JS)** | Programski jezik koji se izvodi u pregledniku i čini stranicu *živom*: reagira na klik, dohvaća podatke. |
| **React** | JavaScript biblioteka za slaganje sučelja od malih ponovljivih dijelova (komponenti). |
| **JSX** | Pisanje HTML-a *unutar* JavaScripta (datoteke `.jsx`). Izgleda kao HTML, ali je JS. |
| **Komponenta** | Funkcija koja vraća dio sučelja. Kao Lego-kockica: `Header`, `Footer`, `Home`. |
| **Props** | „Argumenti“ komponente: podaci koje roditelj daje djetetu, npr. `<LegalPage slug="agb" />`. |
| **State (stanje)** | „Pamćenje“ komponente: vrijednost koja se mijenja (npr. tekst u polju). Kad se promijeni, React ponovno nacrta komponentu. |
| **Hook** | Posebna React funkcija čije ime počinje s `use` (`useState`, `useEffect`, `useAuth`). |
| **Kontekst (Context)** | Način da se podatak (npr. „tko je prijavljen“) dijeli svim komponentama bez ručnog prosljeđivanja. |
| **Ruta (route)** | Veza između adrese u pregledniku (`/kontakt`) i komponente koja se prikazuje. |
| **SPA** | Single-page application: pregled se učita jednom, a „stranice“ se zamjenjuju u JS-u bez ponovnog učitavanja. |
| **API** | Ugovor o tome kako jedan program traži nešto od drugog (npr. „daj mi popis usluga“). |
| **REST** | Uobičajen stil API-ja: adrese su „stvari“ (`/service`), a metode su radnje: `GET` čitaj, `POST` stvori, `PUT` izmijeni, `DELETE` obriši. |
| **Endpoint** | Jedna konkretna adresa API-ja, npr. `/wp-json/dogsitter/v1/me`. |
| **JSON** | Tekstualni format za podatke: `{"name": "Rex", "birth_year": 2020}`. |
| **JWT** | JSON Web Token: „ulaznica“ (dugi tekst) koju server izda nakon prijave; šalje se uz svaki zahtjev da server zna tko si. |
| **localStorage** | Mali prostor u pregledniku gdje stranica može trajno spremiti tekst (tamo čuvamo JWT). |
| **npm** | Upravitelj paketa za JavaScript: preuzima tuđe biblioteke i pokreće naše naredbe (`npm start`). |
| **`package.json`** | Popis projektnih paketa i npm naredbi (skripti). |
| **Build** | Pretvaranje izvornog koda u malu, brzu verziju za objavu (mapa `build/`). |
| **Bundler (Vite)** | Alat koji spaja stotine datoteka u nekoliko optimiziranih, a u razvoju daje brzi probni server. |
| **Sass / SCSS** | „CSS s nadogradnjama“ (varijable, ugniježđena pravila). Pretvara se u običan CSS. |
| **Bootstrap** | Gotova CSS biblioteka: mreža, gumbi, obrasci. Mi je preoblikujemo svojim bojama. |
| **Varijabla okruženja (env)** | Postavka izvan koda (adrese, tajni ključevi), u datoteci `.env`. |
| **CORS** | Preglednikovo pravilo: stranica s adrese A smije zvati adresu B samo ako B to izričito dopusti. |
| **Headless CMS** | WordPress bez vlastitog izgleda: samo baza + administracija + API. |
| **CPT (Custom Post Type)** | Vlastita vrsta sadržaja u WordPressu (osim „članak“ i „stranica“): kod nas `service`, `dog`, `inquiry`, `day_off`. |
| **Taksonomija** | Način razvrstavanja zapisa (kao oznake/kategorije): npr. status upita. |
| **ACF** | Advanced Custom Fields: dodatak za WordPress koji dodaje vlastita polja (cijena, godina rođenja…). |
| **Plugin (dodatak)** | Paket PHP koda koji proširuje WordPress. Naš se zove `dogsitter-core`. |
| **Docker** | Program koji pokreće WordPress i bazu u izoliranim „kutijama“ (kontejnerima) na tvom računalu. |
| **Honeypot** | Skriveno polje u obrascu koje ljudi ne vide, a botovi popune: tako ih prepoznamo. |
| **Seed** | Skripta koja u praznu bazu upiše početne podatke (usluge, stranice). |

---

## 1. Velika slika

### 1.1 Tko s kim razgovara

```
 Posjetitelj / kupac / vlasnica
            │  (preglednik)
            ▼
┌───────────────────────────────┐   HTTP + JSON            ┌─────────────────────────────────┐
│ FRONT-END: React (Vite)       │ ───────────────────────▶ │ BACK-END: WordPress (headless)  │
│ http://localhost:3000         │   Authorization: Bearer  │ http://localhost:8080/wp-json   │
│ crta sve što korisnik vidi    │ ◀─────────────────────── │ baza + API + pravila            │
└──────────────┬────────────────┘      (JWT ulaznica)      │ dodatak dogsitter-core          │
               │ /api/contact                              └─────────────────────────────────┘
               ▼
┌───────────────────────────────┐
│ server.js (Express)           │ ───▶ Resend (usluga za slanje e-maila)
│ http://localhost:3001         │
└───────────────────────────────┘
```

Tri odvojena programa rade zajedno:

| Program | Port | Što radi | Gdje je kod |
| ------- | ---- | -------- | ----------- |
| **React (Vite dev server)** | `3000` | Crta stranice u pregledniku. | [`src/`](../src) |
| **WordPress u Dockeru** | `8080` | Čuva podatke (psi, upiti, usluge), provodi pravila, izdaje JWT. | [`wordpress/`](../wordpress), [`docker-compose.yml`](../docker-compose.yml) |
| **Express (`server.js`)** | `3001` | Šalje e-mail iz kontakt obrasca (tajni ključ ostaje na serveru). | [`server.js`](../server.js) |

### 1.2 Što znači „headless“?

Obični WordPress sam crta cijelu stranicu svojom „temom“. Kod nas **nema teme**: WordPress služi samo kao **baza podataka, administracija i API** (`/wp-json/...`). Sve što posjetitelj vidi crta React.

**Zašto tako?** (a) Vlasnica dobiva gotovu administraciju (wp-admin) bez da je itko programira; (b) izgled i ponašanje potpuno kontroliramo u Reactu; (c) podaci su jasno odvojeni od prikaza.

### 1.3 Zašto postoji i `server.js`, a ne samo WordPress?

Za slanje e-maila potreban je tajni **API ključ** (Resend). Kad bi ga React koristio izravno, završio bi u pregledniku i svatko bi ga mogao ukrasti. Zato kontakt obrazac šalje poruku na **naš** server (`/api/contact`), a on ima ključ i šalje e-mail.

> ⚠️ **Pravilo koje vrijedi cijelim projektom:** sve varijable okruženja koje počinju s `VITE_` **ulaze u kod preglednika i javne su**. Tajne (`RESEND_API_KEY`, `JWT_AUTH_SECRET_KEY`) **nikad** ne smiju imati taj prefiks.

### 1.4 Putovanje jednog zahtjeva (primjer: popis usluga)

```
1. Posjetitelj otvori http://localhost:3000/leistungen
2. React (Vite) vrati index.html + JS; React Router vidi adresu /leistungen → prikaže komponentu Services
3. Services u useAsync pozove fetchServices()          (src/services/content.js)
4. fetchServices zove wpRequest(".../wp-json/wp/v2/service")   (src/services/api.js)
5. fetch() ide direktno na WordPress :8080 (zato WordPress mora dopustiti CORS)
6. WordPress vrati JSON (snake_case ključevi), npr. "price_cents": 1800
7. wpRequest pretvori ključeve u camelCase ("priceCents") i vrati podatke
8. Komponenta nacrta kartice usluga
```

---

## 2. Karta repozitorija

```
at.siladi.dogsitter/
├── index.html                 ← jedina prava HTML stranica; prazan <div id="root">
├── package.json               ← popis paketa i npm naredbi
├── vite.config.js             ← postavke Vitea (port 3000, proxy /api → 3001, build/)
├── eslint.config.js           ← pravila provjere koda (ESLint 9, react + react-hooks)
├── server.js                  ← Express: /api/contact, sigurnosna zaglavlja, služi build/ u produkciji
├── docker-compose.yml         ← pokreće WordPress (8080) + MariaDB bazu
├── .env.example               ← predložak postavki; kopira se u .env (koji NIJE u gitu)
├── .gitignore                 ← ignorira node_modules/, build/, .env*, debug.log, tests/.tmp/
├── README.md                  ← kratko: pokretanje i naredbe
│
├── docs/
│   ├── PLAN.md                ← plan, odluke, API, tok rezervacije, dizajn
│   ├── KORACI.md              ← zapis provedenih koraka po fazama
│   ├── OBJAVA.md              ← lista za produkciju + pravna pitanja
│   └── KAKO_JE_IZGRADJENO.md  ← ovaj dokument
│
├── src/                       ← CIJELI front-end
│   ├── index.jsx              ← ulazna točka: montira React u #root
│   ├── App.jsx                ← popis ruta (adresa → stranica)
│   ├── components/
│   │   ├── Blocks.jsx         ← tekst iz WordPressa (odlomci, naslovi, popisi) bez `dangerouslySetInnerHTML`
│   │   ├── Layout.jsx         ← okvir svake stranice: Header, SubNav, <main>, Footer
│   │   ├── Picture.jsx        ← prikaz slike prema „slotu“
│   │   └── ProtectedRoute.jsx ← čuvar ruta za prijavljene/uloge
│   ├── context/
│   │   └── AuthContext.jsx    ← tko je prijavljen (token, uloga, ime)
│   ├── hooks/
│   │   └── useAsync.js        ← učitavanje podataka: loading / error / data
│   ├── i18n/
│   │   └── de-AT.js           ← SVI tekstovi sučelja (objekt `de`)
│   ├── services/              ← razgovor s backendom (nikad u komponentama izravno)
│   │   ├── wordpress.js       ← jedino mjesto koje čita env; gradi osnovne URL-ove
│   │   ├── api.js             ← wpRequest(), spremanje tokena, ApiError
│   │   ├── mappers.js         ← camelCase ↔ snake_case
│   │   ├── content.js         ← javni sadržaj: usluge, jedinice cijene, stranice
│   │   ├── customer.js        ← funkcije za kupca: registracija, psi, upiti
│   │   └── owner.js           ← funkcije za vlasnicu: svi upiti, kupci, usluge, slobodni dani
│   ├── utils/
│   │   ├── format.js          ← cijene i datumi u de-AT obliku (unos „1.800,00“, datumi iz wp-admina)
│   │   ├── estimate.js        ← procjena cijene u obrascu za upit
│   │   ├── appointments.js    ← nadolazeći potvrđeni termini, poredani po početku
│   │   ├── dog.js             ← dob psa, tekst o cijepljenju i upoznavanju
│   │   └── text.js            ← HTML → običan tekst i blokovi (odlomak, naslov, popis)
│   ├── pages/
│   │   ├── public/            ← Home, Services, Contact, LegalPage
│   │   ├── account/           ← Register, SignIn, ForgotPassword, ResetPassword, VerifyEmail,
│   │   │                        Account, Dogs, Inquiries, NewInquiry
│   │   └── dashboard/         ← Overview, Inquiries, Calendar, Customers, ServicesAdmin, DaysOff
│   ├── styles/
│   │   ├── main.scss          ← ulaz: uvozi varijable, Bootstrap, pa naše komponente
│   │   ├── _variables.scss    ← paleta, fontovi, zaobljenja (nadjačavaju Bootstrap)
│   │   └── _components.scss   ← naši vlastiti stilovi
│   └── assets/images/
│       ├── slots.js           ← karta „mjesto za sliku“ → datoteka, dimenzije, alt
│       └── placeholders/      ← privremeni SVG crteži (logo, hero, usluge…)
│
├── wordpress/
│   ├── plugins/dogsitter-core/   ← NAŠ WordPress dodatak (PHP)
│   │   ├── dogsitter-core.php    ← ulazna datoteka; ACF putanje; privatni zapisi
│   │   └── includes/
│   │       ├── security.php      ← uloga customer, zaključavanje, pravila REST-a, CORS
│   │       ├── jwt.php           ← dopune JWT prijave (uloga, 7 dana, opoziv)
│   │       ├── mail.php          ← sve e-mail poruke
│   │       ├── auth.php          ← registracija, potvrda e-maila, /me
│   │       ├── password.php      ← zaboravljena / nova lozinka
│   │       └── customer-api.php  ← psi, upiti, otkazivanje, dostupnost
│   ├── acf-json/                 ← definicije CPT-ova, taksonomija i polja kao JSON (u gitu)
│   ├── bootstrap/                ← automatska priprema pri "docker compose up -d"
│   │   ├── init.sh               ← redoslijed koraka (instalacija, dodaci, permalinks, ACF, seed)
│   │   └── sync-acf.php          ← isto što i ACF → Sync, iz naredbenog retka
│   └── seed/seed.php             ← početni podaci (usluge, stranice…)
│
└── tests/                     ← testovi (vidi poglavlje 14); tests/lib/browser.mjs je zajednički dio browser testova
```

Mape koje **nastaju** i **nisu** u gitu: `node_modules/` (preuzeti paketi), `build/` (rezultat `npm run build`), `.env` (tvoje tajne).

---

## 3. Osnove front-enda (priručnik)

Ovo poglavlje je „minimalni tečaj“. Svaki dio je vezan uz stvarnu datoteku u projektu.

### 3.1 HTML: kostur

HTML opisuje *što* je na stranici pomoću **oznaka (tagova)**. Primjer:

```html
<h1>Naslov</h1>
<p>Odlomak s <a href="/kontakt">vezom</a>.</p>
<button>Pošalji</button>
```

Oznake imaju **atribute** (`href="/kontakt"`). Naš [`index.html`](../index.html) je gotovo prazan: ima samo `<div id="root"></div>` i jednu skriptu. **Zašto?** Jer sve ostalo React upiše kasnije.

### 3.2 CSS: izgled

CSS ima **pravila**: *selektor* (na što se odnosi) + *svojstva* (kako izgleda).

```css
.btn-accent { background: #b4492b; color: white; }
```

`.btn-accent` je „razred“ (class): oznaci element s `class="btn-accent"` i dobiva te boje. U Reactu se piše `className` jer je `class` rezervirana riječ u JS-u.

### 3.3 JavaScript: ponašanje

Nekoliko JS ideja koje se stalno pojavljuju u kodu:

| Ideja | Primjer | Značenje |
| ----- | ------- | -------- |
| Varijabla | `const x = 5;` | Spremi vrijednost pod imenom. |
| Funkcija | `const dvaput = (n) => n * 2;` | „Strelica“ funkcija. |
| Objekt | `{ name: 'Rex', age: 4 }` | Skup parova ključ → vrijednost. |
| Polje (array) | `[1, 2, 3]` | Popis. |
| `.map` | `psi.map((d) => d.name)` | Pretvori svaki element popisa u nešto drugo. |
| `.filter` | `psi.filter((d) => d.age > 3)` | Zadrži samo one koji zadovoljavaju uvjet. |
| `import` / `export` | `import { de } from './i18n/de-AT'` | Uzmi/podijeli stvari među datotekama. |
| `async` / `await` | `const data = await wpRequest(url)` | Čekaj odgovor (mreža je spora) bez zamrzavanja stranice. |
| Destrukturiranje | `const { data, error } = useAsync(...)` | Izvuci dijelove iz objekta u zasebne varijable. |
| Spread | `{ ...form, name: 'x' }` | Kopiraj objekt i promijeni jedno polje. |
| `?.` | `dog?.name` | „Ako `dog` postoji, uzmi `name`, inače `undefined`“ (bez rušenja). |

### 3.4 React: komponente i JSX

**Komponenta** je funkcija koja vraća JSX. Ime počinje velikim slovom. Primjer iz projekta (pojednostavljeno):

```jsx
// Komponenta: funkcija koja vraća dio sučelja
export default function Overview() {
  return (
    <>
      <h1>{de.dash.title}</h1>   {/* vitičaste zagrade = ovdje ide JavaScript */}
    </>
  );
}
```

Pravila JSX-a koja trebaš znati:

- Vitičaste zagrade `{ ... }` ubacuju JavaScript izraz u HTML.
- `className` umjesto `class`; `htmlFor` umjesto `for`.
- Komponenta vraća **jedan** korijenski element; kad ga nema, koristi se prazan omot `<>...</>` (fragment).
- Svoje komponente koristiš kao oznake: `<Picture slot="hero" />`.

**Props** su ulazi u komponentu: `<Picture slot="hero" eager />` → unutar `Picture` dostupni su `slot` i `eager`. Vidi [`Picture.jsx`](../src/components/Picture.jsx).

**State** je pamćenje komponente:

```jsx
const [filter, setFilter] = useState('neu');   // početna vrijednost 'neu'
// filter = trenutna vrijednost; setFilter('bestaetigt') je promijeni i React ponovno nacrta komponentu
```

> ⚠️ **Nikad ne mijenjaj stanje izravno** (`filter = 'x'` ne radi). Uvijek koristi funkciju (`setFilter`). React tek tada zna da treba ponovno crtati.

**`useEffect`** je kuka koja kaže: „kad se komponenta prikaže (ili se promijeni nešto što nabrojim), izvedi ovaj kod“. Koristi se za dohvaćanje podataka. Kod nas to uglavnom skriva `useAsync` (poglavlje 7).

**Context** rješava problem „podatak treba mnogo komponenti“. [`AuthContext`](../src/context/AuthContext.jsx) jednom čuva „tko je prijavljen“, a bilo koja komponenta to dobije s `const { isLoggedIn, role } = useAuth();`.

**StrictMode:** u razvoju React namjerno izvede neke efekte **dvaput** kako bi otkrio greške. Zato u kodu vidiš zaštite (npr. `alive`/`cancelled` zastavice, ili dedupliciranje u `verifyEmail`). Ne paniči kad vidiš dupli zahtjev u mrežnom pregledu u razvoju.

### 3.5 Usmjeravanje (routing)

U „običnom“ webu svaka adresa je zasebna datoteka na serveru. U **SPA**-u postoji jedan HTML, a **React Router** gleda adresu i odlučuje koju komponentu prikazati. Popis je u [`App.jsx`](../src/App.jsx):

```jsx
<Route path="/kontakt" element={<Contact />} />
```

Navigacija bez ponovnog učitavanja radi se s `<Link to="/kontakt">` (umjesto `<a href>`). Kad korisnik upiše adresu izravno, **server mora uvijek vratiti `index.html`** (u produkciji to radi `server.js`, u razvoju Vite).

### 3.6 Vite i npm

- **npm** preuzima biblioteke navedene u [`package.json`](../package.json) u mapu `node_modules/` (`npm install`) i pokreće naše skripte (`npm start`).
- **Vite** je razvojni server (`npm run web`, port 3000) koji preglednik odmah osvježava kad promijeniš datoteku, a za produkciju radi **build** (`npm run build` → mapa `build/`).
- `.jsx` i `.scss` preglednik ne razumije; Vite ih usput pretvara u običan JS i CSS.

---

## 4. Kako se React aplikacija pokreće

Lanac, od preglednika do prve stranice:

```
index.html ──▶ src/index.jsx ──▶ <AuthProvider> ──▶ App.jsx ──▶ <Layout> ──▶ <Outlet> = tražena stranica
```

### 4.1 `index.html`

Učitava `/src/index.jsx` kao modul i ima prazan `<div id="root">`. Ima `lang="de-AT"` (da čitači ekrana i preglednik znaju jezik) i `<noscript>` poruku za one bez JavaScripta.

### 4.2 [`src/index.jsx`](../src/index.jsx)

```jsx
createRoot(document.getElementById('root')).render(
  <StrictMode>              {/* dodatne provjere u razvoju */}
    <BrowserRouter>         {/* uključuje usmjeravanje po adresi */}
      <AuthProvider>        {/* „tko je prijavljen“ dostupno svima ispod */}
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
```

Ova datoteka još uvozi **fontove** i [`main.scss`](../src/styles/main.scss) (stilove). **Zašto je redoslijed ovakav?** `AuthProvider` mora omotati `App` jer i `Layout` (zaglavlje) i `ProtectedRoute` trebaju znati tko je prijavljen; `BrowserRouter` mora biti iznad jer ih `AuthProvider` ne treba, ali `App` treba.

### 4.3 [`src/App.jsx`](../src/App.jsx)

Jedan `<Routes>` popis. `Layout` je **„bezadresna“ (pathless) layout ruta**: nema `path`, ali omata sve ostale rute, pa svaka stranica dobiva isto zaglavlje i podnožje. Komponenta [`Layout`](../src/components/Layout.jsx) na mjestu stranice stavlja `<Outlet />` („ovdje ide ono što ruta odabere“).

Pomoćnici u `App.jsx` skraćuju zapis zaštićenih ruta:

```jsx
const customerPage = (node) => <ProtectedRoute role="customer">{node}</ProtectedRoute>;
const ownerPage = (node) => <ProtectedRoute role="owner">{node}</ProtectedRoute>;
// ...
<Route path="/konto" element={customerPage(<Account />)} />
```

Zadnja ruta `path="*"` hvata sve nepoznate adrese i prikazuje „404“.

**Lijeno učitavanje (lazy):** kalendar (FullCalendar, ~350 kB) učitava se tek kad vlasnica otvori kalendar:

```jsx
const DashCalendar = lazy(() => import('./pages/dashboard/Calendar'));
// ... omotano u <Suspense fallback={<p>…</p>}>
```

**Zašto?** Posjetitelji i kupci nikad ne trebaju kalendar; ne želimo da ga skidaju.

### 4.4 `Layout.jsx`

Sadrži (sve u jednoj datoteci): **skip link** („Zum Inhalt springen“, za tipkovnicu i čitače ekrana), `Header` (logo, izbornik, hamburger-gumb ispod 768 px, `useState` za otvoreno/zatvoreno bez Bootstrapovog JS-a), `SubNav` (podizbornik za `/dashboard` i `/konto`), `<main id="inhalt">` s `<Outlet />` i `Footer`.

### 4.5 `ProtectedRoute.jsx`

```jsx
if (checking) return <p className="container py-5">{de.common.loading}</p>;
if (!isLoggedIn) return <Navigate to="/anmelden" replace state={{ from: location.pathname }} />;
if (role && userRole !== role) return <Navigate to="/" replace />;
return children;
```

Tri slučaja: (1) još provjeravamo token → „Wird geladen…“; (2) nije prijavljen → na `/anmelden`, uz zapamćenu adresu `from` da se nakon prijave vrati; (3) pogrešna uloga → na početnu.

> ⚠️ **Ovo je samo UX, ne sigurnost.** Netko može u pregledniku zaobići React. Prava pravila provodi **backend** (poglavlje 10).

---

## 5. Prijava i razgovor s backendom

### 5.1 Slojevi

```
Stranica (pages/…)  ──▶  services/customer.js | owner.js | content.js  ──▶  services/api.js (wpRequest)  ──▶  fetch  ──▶  WordPress
                                                                           │
                                                           wordpress.js (adrese)   mappers.js (imena ključeva)
```

**Zašto toliko slojeva?** Stranica ne mora znati ni adrese ni zaglavlja ni pretvorbe imena: samo zove `getDogs()`. Kad se nešto promijeni (npr. adresa), mijenja se jedno mjesto.

### 5.2 `wordpress.js`: jedino mjesto koje čita env

```js
const BASE = (import.meta.env.VITE_WORDPRESS_URL || 'http://localhost:8080').replace(/\/+$/, '');
export const WP_URL = `${BASE}/wp-json`;
export const WP_V2_URL = `${WP_URL}/wp/v2`;          // standardni WordPress REST
export const WP_JWT_URL = `${WP_URL}/jwt-auth/v1`;   // prijava
export const WP_CUSTOM_URL = `${WP_URL}/dogsitter/v1`; // naš dodatak
```

**Zašto samo ovdje?** Lakše je pronaći i promijeniti. Sve s `VITE_` je javno: ovdje nikad tajne.

### 5.3 `wpRequest` u [`api.js`](../src/services/api.js)

Jedna funkcija kroz koju prolaze **svi** zahtjevi prema WordPressu. Što radi, redom:

| Korak | Što i zašto |
| ----- | ----------- |
| 1 | Uzme token iz `localStorage` i doda `Authorization: Bearer …` (osim ako je `auth: false`, npr. kod prijave i javnih podataka). |
| 2 | Tijelo zahtjeva pretvori iz **camelCase u snake_case** (`dogId` → `dog_id`) i pošalje kao JSON. (`raw: true` isključuje pretvorbu.) |
| 3 | Ako `fetch` ne uspije uopće (nema mreže) → baci `ApiError(0, 'network_error', …)`. |
| 4 | Odgovor pročita kao JSON i pretvori ključeve **snake_case → camelCase** (`price_cents` → `priceCents`). |
| 5 | Ako odgovor nije u redu: na 401/403 s kodom koji odgovara `jwt_auth_(invalid_token\|bad_auth_header\|no_auth_header)` pozove registrirani „handler“ koji **odjavi korisnika** i potpuno ponovno učita `/anmelden`. |
| 6 | Baci `ApiError(status, code, message)`. **Poruka je naša** (`de.errors.byCode[code]` ili `de.errors.generic`); tekst koji je poslao server nikad ne prikazujemo. |

**Zašto camelCase ↔ snake_case?** WordPress/PHP tradicionalno koristi `snake_case`, a JavaScript `camelCase`. Pretvorba se radi na jednom mjestu ([`mappers.js`](../src/services/mappers.js)), pa ostatak koda piše prirodno: `dog.meetAndGreetDone`.

**Zašto `setInvalidTokenHandler`?** `api.js` ne smije uvoziti React-kontekst (nastala bi kružna ovisnost), pa mu `AuthContext` pri pokretanju „preda“ funkciju odjave.

```js
// Kod ApiError je tekst poput 'email_not_verified'; poruka je već na njemačkom
throw new ApiError(response.status, code, de.errors.byCode[code] || de.errors.generic);
```

### 5.4 `AuthContext`: pamćenje prijave

Stanje je objekt `{ token, displayName, role, emailVerified }` spremljen u `localStorage` pod ključem **`dogsitter.auth`** (funkcije `saveAuth` / `loadAuth` / `clearAuth`).

| Što | Kako |
| --- | ---- |
| **Pri pokretanju** | Ako postoji token: `POST /jwt-auth/v1/token/validate`, zatim `GET /dogsitter/v1/me` (osvježi ime, ulogu, potvrdu e-maila). Za to vrijeme `checking = true`. Ako server odgovori 401/403 → odjava. |
| **`login(username, password)`** | `POST /jwt-auth/v1/token` (bez tokena), spremi odgovor. Baca `ApiError` ako ne uspije. |
| **`logout()`** | Briše `localStorage` i stanje. |
| **`refresh()`** | Ponovno pročita `/me` (npr. nakon potvrde e-maila). |
| **`useAuth()`** | Hook koji vraća `token, displayName, role, emailVerified, isLoggedIn, checking, login, logout, refresh`. |

```jsx
// Bilo gdje u aplikaciji:
const { isLoggedIn, role, displayName } = useAuth();
```

> ⚠️ **Token u `localStorage` je ranjiv na XSS** (zlonamjerni skript na stranici mogao bi ga pročitati). Zato **nikad** `dangerouslySetInnerHTML` s tuđim tekstom, a HTML iz WordPressa pretvaramo u običan tekst (`htmlToText` koristi `DOMParser` i `textContent`).

### 5.5 `content.js`, `customer.js`, `owner.js`

| Datoteka | Tko je koristi | Funkcije |
| -------- | -------------- | -------- |
| [`content.js`](../src/services/content.js) | javne stranice (bez tokena) | `fetchServices` (aktivne, poredane po `sortOrder`), `fetchPriceUnits`, `fetchPage(slug)` → `{ title, text, acf }` ili `null` |
| [`customer.js`](../src/services/customer.js) | kupac (naš `dogsitter/v1`) | `register`, `forgotPassword`, `resetPassword`, `resendVerification`, `verifyEmail`, `getDogs`, `createDog`, `updateDog`, `getInquiries`, `createInquiry`, `cancelInquiry` |
| [`owner.js`](../src/services/owner.js) | vlasnica (standardni `/wp/v2`, admin token; popisi do 100 zapisa) | `fetchStatusTerms`, `fetchCustomers`, `fetchAllInquiries`, `setInquiryStatus`, `fetchAllDogs`, `updateDogOwnerFields`, `fetchAllServices`, `updateService`, `fetchDaysOff`, `createDayOff`, `deleteDayOff` |

`verifyEmail` je **deduplicirana po tokenu**: StrictMode izvodi efekt dvaput, a token za potvrdu vrijedi samo jednom; bez zaštite bi drugi zahtjev dobio grešku.

Kontakt obrazac je iznimka: `Contact.jsx` izravno zove `fetch('/api/contact')` jer to ide na naš Express, ne na WordPress.

---

## 6. Obilazak stranica

### 6.1 Javne stranice (svi)

| Ruta | Datoteka | Što radi |
| ---- | -------- | -------- |
| `/` | [`public/Home.jsx`](../src/pages/public/Home.jsx) | Hero, priča (WordPress stranica `startseite`), Meda s dobi izračunatom iz ACF polja `medaBirthYear`. |
| `/leistungen` | [`public/Services.jsx`](../src/pages/public/Services.jsx) | `Promise.all` (usluge + jedinice cijena), mreža kartica sa slikom; „kostenlos“ kad je `priceCents` 0. |
| `/kontakt` | [`public/Contact.jsx`](../src/pages/public/Contact.jsx) | Kontrolirani obrazac + skriveno `website` polje (honeypot); status stroj `idle \| sending \| sent \| failed \| limited \| invalid`; `POST /api/contact` (429 → limited, 400 → invalid). |
| `/impressum`, `/datenschutz`, `/agb` | [`public/LegalPage.jsx`](../src/pages/public/LegalPage.jsx) | Jedna komponenta, props `slug` i `title`; tekst iz WordPress stranice; ako je prazan, prikaže napomenu. `useAsync` ima `deps = [slug]`. |
| `/registrieren` | [`account/Register.jsx`](../src/pages/account/Register.jsx) | Obrazac; honeypot; lozinka najmanje 8 znakova. |
| `/anmelden` | [`account/SignIn.jsx`](../src/pages/account/SignIn.jsx) | Prijava; ako si već prijavljen → `Navigate`; nakon prijave na `state.from`, inače vlasnica → `/dashboard`, kupac → `/konto`. |
| `/passwort-vergessen` | [`account/ForgotPassword.jsx`](../src/pages/account/ForgotPassword.jsx) | Uvijek ista poruka o uspjehu (privatnost: ne otkriva postoji li račun). |
| `/passwort-zuruecksetzen` | [`account/ResetPassword.jsx`](../src/pages/account/ResetPassword.jsx) | Token iz `?token=` u adresi; rukuje greškom `invalid_token`. |
| `/email-bestaetigen` | [`account/VerifyEmail.jsx`](../src/pages/account/VerifyEmail.jsx) | `useEffect` s „alive“ zastavicom pri čišćenju; zove `refresh()` nakon uspjeha. |

### 6.2 Područje kupca (uloga `customer`)

| Ruta | Datoteka | Što radi |
| ---- | -------- | -------- |
| `/konto` | [`account/Account.jsx`](../src/pages/account/Account.jsx) | Pozdrav + poveznice. Izvozi i `VerifyBanner` (upozorenje „potvrdite e-mail“ s gumbom za ponovno slanje) koji koriste druge stranice. |
| `/konto/hunde` | [`account/Dogs.jsx`](../src/pages/account/Dogs.jsx) | Popis pasa i `DogForm`. Stanje `editing` je `null`, `'new'` ili objekt psa. Značka kad je `compatibleWithMeda`. |
| `/konto/anfragen` | [`account/Inquiries.jsx`](../src/pages/account/Inquiries.jsx) | Vlastiti upiti. Imena pasa/usluga traže se u objektima napravljenim s `Object.fromEntries`. Otkazivanje samo za statuse `neu` i `bestaetigt`, uz `window.confirm`. |
| `/konto/anfrage-neu` | [`account/NewInquiry.jsx`](../src/pages/account/NewInquiry.jsx) | Novi upit. Sakriva usluge koje traže upoznavanje dok pas nije prošao (poglavlje 12). Gumb je onemogućen dok e-mail nije potvrđen. Polja `datetime-local`. |

### 6.3 Dashboard (uloga `owner`)

| Ruta | Datoteka | Što radi |
| ---- | -------- | -------- |
| `/dashboard` | [`dashboard/Overview.jsx`](../src/pages/dashboard/Overview.jsx) | Dvije brojke: novi (`neu`) i potvrđeni (`bestaetigt`) upiti. |
| `/dashboard/anfragen` | [`dashboard/Inquiries.jsx`](../src/pages/dashboard/Inquiries.jsx) | Filtar-gumbi po statusu; potvrdi / odbij / označi kao obavljen / otkaži (vlasnica smije otkazati i termin koji je počeo). „Bestätigen“ je isključen za psa bez upoznavanja; uz kupca su telefon i, pri kasnom otkazivanju, naknada. Koristi „version bump“ (poglavlje 7). |
| `/dashboard/kalender` | [`dashboard/Calendar.jsx`](../src/pages/dashboard/Calendar.jsx) | FullCalendar: potvrđeni upiti + slobodni dani kao sive pozadine. Krajnji datumi su *isključivi*, pa se koristi `nextDay()`. Lazy-loaded. |
| `/dashboard/kunden` | [`dashboard/Customers.jsx`](../src/pages/dashboard/Customers.jsx) | Kupci (telefon: samo vlasnica ga mijenja) i njihovi psi; `DogRow` postavlja `meetAndGreetDone`, `compatibleWithMeda`, `ownerNotes`. |
| `/dashboard/leistungen` | [`dashboard/ServicesAdmin.jsx`](../src/pages/dashboard/ServicesAdmin.jsx) | Uređivanje usluga. Cijena se tipka u eurima sa zarezom, pa u cente s `Math.round`. |
| `/dashboard/freie-tage` | [`dashboard/DaysOff.jsx`](../src/pages/dashboard/DaysOff.jsx) | Dodavanje/brisanje slobodnih dana. |

> ⚠️ **Zamka:** `DogRow` i `Row` u `ServicesAdmin` kopiraju props u `useState` samo **jednom** (pri prvom crtanju). Zato se nakon spremanja radi „version bump“ koji ih ponovno stvori iz svježih podataka.

---

## 7. Obrasci koje treba naučiti prvo

### 7.1 `useAsync`: loading / error / data

[`useAsync`](../src/hooks/useAsync.js) uzima funkciju koja vraća obećanje (promise) i vraća `{ data, error, loading }`.

```jsx
// src/pages/dashboard/Overview.jsx (pojednostavljeno)
const { data, error, loading } = useAsync(async () => fetchAllInquiries(await fetchStatusTerms()));

return (
  <>
    {loading && <p>{de.common.loading}</p>}        {/* dok čeka */}
    {error && <div className="alert alert-danger">{error}</div>}  {/* greška je već običan tekst */}
    {data && <div>…brojke…</div>}                  {/* kad stignu podaci */}
  </>
);
```

Unutra radi ovo: stvori stanje `{data, error, loading}`, u `useEffect` pozove tvoju funkciju i spremi rezultat. **Zašto `alive`?**

```js
let alive = true;                        // dok je komponenta živa
load().then((data) => alive && setState(…));   // ako je u međuvremenu nestala/promijenila ulaz, ignoriraj kasni odgovor
return () => { alive = false; };         // čišćenje
```

Drugi argument `deps` je popis ovisnosti: kad se promijeni, podaci se ponovno učitaju (npr. `[slug]` u `LegalPage`).

### 7.2 „Version bump“: osvježi nakon izmjene

Kad nešto promijeniš (npr. status upita), popis treba ponovno učitati. Trik: brojač u `deps`.

```jsx
// src/pages/dashboard/Inquiries.jsx (pojednostavljeno)
const [version, setVersion] = useState(0);
const { data } = useAsync(async () => { /* učitaj sve */ }, [version]);

const change = async (q, slug) => {
  await setInquiryStatus(q.id, data.terms[slug]);  // izmjena na serveru
  setVersion((v) => v + 1);                        // promjena `version` → useAsync ponovno učita
};
```

### 7.3 Kontrolirani obrazac: `set(key)`

U Reactu polje obrasca „pripada“ stanju: prikazuje `value` iz stanja, a svaka promjena ažurira stanje.

```jsx
// src/pages/account/NewInquiry.jsx
const [form, setForm] = useState({ dogId: '', serviceId: '', startAt: '', endAt: '', message: '' });
const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });  // vraća funkciju za svako polje

<input type="datetime-local" value={form.startAt} onChange={set('startAt')} />
```

Slanje: `onSubmit` s `event.preventDefault()` (da preglednik ne učita stranicu), pa `try { await … } catch (err) { setFormError(err.message) }`. Stanje `busy` onemogućuje gumb tijekom slanja.

### 7.4 Honeypot

U [`Contact.jsx`](../src/pages/public/Contact.jsx) i `Register.jsx` postoji polje `website` skriveno CSS-om. Čovjek ga ne vidi i ne popuni; bot ga popuni. Server (i `server.js` i `dogsitter-core`) takav zahtjev tiho „prihvati“, ali ne napravi ništa. **Zašto tiho?** Da bot ne sazna da je prepoznat.

### 7.5 Uvjetno prikazivanje

```jsx
{formError && <div className="alert alert-danger" role="alert">{formError}</div>}   {/* prikaži samo ako ima greške */}
{busy ? de.newInquiry.submitting : de.newInquiry.submit}                             {/* jedno ili drugo */}
```

`uvjet && <Nešto />` prikaže „Nešto“ samo ako je uvjet istinit. Za „ili-ili“ koristi se `uvjet ? A : B`.

### 7.6 Popisi: `.map` i `key`

```jsx
{data.dogs.map((d) => (
  <option key={d.id} value={d.id}>{d.name}</option>   // key mora biti jedinstven i stalan (ovdje id iz baze)
))}
```

**Zašto `key`?** React po njemu prepoznaje koji je element koji pri promjeni popisa.

### 7.7 Zajedničko učitavanje više izvora

```jsx
const [dogs, services] = await Promise.all([getDogs(), fetchServices()]);  // oba zahtjeva istodobno, brže nego jedan za drugim
```

---

## 8. Izgled i stilovi

### 8.1 Kako se stilovi slažu

[`main.scss`](../src/styles/main.scss) uvozi redom: (1) `_variables.scss` **prvo** (naše vrijednosti nadjačavaju Bootstrapove zadane), (2) **samo odabrane dijelove** Bootstrapa (reboot, type, grid, forms, buttons, card, alert, tables…), (3) `_components.scss` (naši stilovi).

**Zašto Sass, a ne gotov Bootstrap CSS?** Mijenjanjem varijabli (`$primary: $green`) cijeli Bootstrap dobiva naše boje i oblike, a ne uvozimo ono što ne koristimo (manji paket). `.scss` pretvara Vite (paket `sass`).

> ⚠️ Bootstrap 5 još koristi stari Sass `@import`, koji Sass označava zastarjelim. Upozorenja su utišana u [`vite.config.js`](../vite.config.js) (`silenceDeprecations`). To nije greška.

### 8.2 Paleta („toplo i prirodno“)

| Token | Vrijednost | Uloga |
| ----- | ---------- | ----- |
| `$cream` | `#fbf6ec` | pozadina stranice |
| `$ink` | `#2b2a26` | tekst |
| `$green` | `#2f5d46` | primarna boja (gumbi, veze) |
| `$terracotta` | `#b4492b` | akcent (`.btn-accent`) |
| `$sage` | `#e3ede4` | blaga pozadina odjeljaka |
| `$sand` | `#e7dcc8` | obrubi |

U [`_variables.scss`](../src/styles/_variables.scss) isključeno je: sjene (`enable-shadows`), tamni način (`enable-dark-mode`) i responzivni fontovi (`enable-rfs`); naslovi umjesto toga koriste `clamp()` (veličina raste s ekranom, ali ima donju i gornju granicu).

### 8.3 Fontovi

**Fredoka** za naslove, **Nunito** za tekst. Dolaze iz paketa `@fontsource-variable/*` (lokalno, ne s tuđeg CDN-a). **Zašto lokalno?** Naša sigurnosna politika (CSP u `server.js`) ne dopušta učitavanje s vanjskih adresa.

### 8.4 `_components.scss`

Sadrži naše stilove po cjelinama: globalno, gumbi, obrasci, `.pic` (slike), kartice (`.card-service`), upozorenja, tablice, sticky `.site-header` s hamburgerom ispod 768 px, podnožje, pomoćnici rasporeda, `hero`, `.section-band`, `.empty-state`, `.subnav`, dashboard i tema za FullCalendar.

**Pristupačnost** (nije dodatak, nego pravilo):

- `prefers-reduced-motion`: animacije se gase za korisnike koji su to zatražili u sustavu.
- `:focus-visible`: terakota okvir oko elementa kojem se tipkovnicom pristupa.
- Kontrasti boja izmjereni prema WCAG AA (komentar na vrhu `_variables.scss`).

---

## 9. Tekstovi, formatiranje i slike

### 9.1 Svi tekstovi na jednom mjestu: `de`

[`src/i18n/de-AT.js`](../src/i18n/de-AT.js) izvozi objekt `de` podijeljen u odjeljke: `brand, nav, footer, images, common, home, services, contact, legal, account, register, verify, password, dogs, inquiries, newInquiry, dash, signIn, errors`. U komponenti:

```jsx
import { de } from '../../i18n/de-AT';
<h1>{de.newInquiry.title}</h1>
```

Neke vrijednosti su **funkcije** jer tekst ovisi o podatku: `de.home.meda(age)`, `de.account.welcome(name)`.

`de.errors` je posebno važan: `errors.byCode` preslikava kodove grešaka s backenda (`email_not_verified`…) u njemačke poruke, a `errors.generic` i `errors.network` su zamjene.

**Zašto sve na jednom mjestu?** Promjena teksta ne traži lov po komponentama, a stil (npr. „Sie“-forma, austrijski izrazi) ostaje dosljedan.

### 9.2 Formatiranje: [`utils/format.js`](../src/utils/format.js)

| Funkcija | Primjer |
| -------- | ------- |
| `formatPrice(1800)` | `€ 18,00` (koristi `Intl`, de-AT) |
| `formatDate('2026-11-30')` | `30.11.2026` |
| `formatDateTime('2026-11-30 10:00:00')` | `30.11.2026, 10:00` |
| `formatMonth(date)` | `Jänner 2027` |
| `ageFromBirthYear(2019)` | tekuća godina − 2019 (uvijek točno bez ručnog ažuriranja) |
| `parseWpDate` | WordPress datum → `Date` u **lokalnoj** zoni |

**Zašto cijene u centima?** Decimalni brojevi u računalu zaokružuju neprecizno (`0.1 + 0.2`). Cijeli brojevi centi su točni; dijeli se sa 100 tek pri prikazu.

### 9.3 Tekst iz WordPressa: [`utils/text.js`](../src/utils/text.js)

WordPress vraća HTML i entitete (`&#038;`). `htmlToText` to pretvara u običan tekst preko `DOMParser`, a `toParagraphs` dijeli tekst u odlomke po praznom redu. **Zašto ne umetnuti HTML?** Sigurnost (poglavlje 5.4).

### 9.4 Slike: `Picture` i slotovi

Ideja: komponente ne znaju za datoteke, samo za **slot** („mjesto za sliku“).

```jsx
<Picture slot="hero" eager />      {/* eager = učitaj odmah; sve ostalo lijeno (lazy) */}
```

[`slots.js`](../src/assets/images/slots.js) svakom slotu daje `src`, `width`, `height`, `ratio` i `alt`. Slotovi: `logo, hero, meda, owner, service-<KLJUČ>` (npr. `service-WALK`), `empty-dogs, empty-inquiries`. `serviceSlot('WALK')` vraća ime slota ili `null`.

`Picture` postavlja `aspect-ratio` i `loading="lazy"`, pa se raspored **ne „trese“** dok se slika učitava, a fotografija bilo koje veličine ne lomi izgled (`object-fit: cover`). Alt tekst dolazi iz `de.images`; dekorativne slike imaju `alt=""`.

Trenutne slike su **SVG placeholderi** u `src/assets/images/placeholders/`. Kako ih zamijeniti: poglavlje 15.4.

---

## 10. Backend: WordPress i dodatak `dogsitter-core`

### 10.1 Docker Compose

[`docker-compose.yml`](../docker-compose.yml) pokreće tri kontejnera:

| Servis | Slika | Što |
| ------ | ----- | --- |
| `db` | `mariadb:11` | baza podataka (podaci u volumenu `db`) |
| `wordpress` | `wordpress:latest` | WordPress na portu `8080` (promjenjivo s `WP_PORT` u `.env`) |
| `wpcli` | `wordpress:cli` | **jednokratni pomoćnik**: izvrši [`init.sh`](../wordpress/bootstrap/init.sh) i završi (`exited`, to je normalno) |

**Što radi `wpcli`?** WP-CLI je naredbeni redak za WordPress (naredbe `wp ...`). Servis dijeli datoteke s kontejnerom `wordpress` (`volumes_from`) i pri svakom
`docker compose up -d` redom: čeka bazu → instalira WordPress ako još nije (korisnik `owner`, e-mail i lozinka iz `WP_ADMIN_EMAIL` / `WP_ADMIN_PASSWORD` u `.env`) →
postavi jezik de_AT → preuzme ACF i JWT dodatak i aktivira ih zajedno s `dogsitter-core` → postavi permalinks → sinkronizira ACF
([`sync-acf.php`](../wordpress/bootstrap/sync-acf.php)) → pokrene [`seed.php`](../wordpress/seed/seed.php). Svaki korak najprije provjeri postoji li već, pa je cijela
skripta **idempotentna** (sigurno je pokrenuti je opet). Zapisnik: `docker compose logs wpcli`.

WordPress dobiva env varijable (`JWT_AUTH_SECRET_KEY`, `DOGSITTER_FRONTEND_URL`, `WORDPRESS_DEBUG`…) i `WORDPRESS_CONFIG_EXTRA` (PHP linije u `wp-config`: `WP_ENVIRONMENT_TYPE = local`, `WP_DEBUG_LOG`, JWT konstante). **Montirane (bind) mape:** `./wordpress/plugins/dogsitter-core` i `./wordpress/acf-json` — uređuješ ih na svom računalu, a WordPress ih odmah vidi. Imenovani volumen `wp_content` čuva instalirane dodatke i nakon `docker compose down`.

Dodaci koje treba **ručno** instalirati u wp-adminu: **ACF** (≥ 6.1) i **JWT Authentication for WP REST API**; aktivirati i naš `dogsitter-core`.

### 10.2 Uloge

| Uloga | U WordPressu | Prava |
| ----- | ------------ | ----- |
| `owner` | `administrator` (jedan račun) | sve (preko `/wp/v2` s tokenom i u wp-adminu) |
| `customer` | vlastita uloga, samo `read` | ne smije u wp-admin; piše samo preko naših `dogsitter/v1` endpointa |

**Zašto?** Kupac koji ima samo `read` ne može ništa pokvariti standardnim API-jem; sve što smije prolazi kroz naše endpointe koji provjeravaju pravila.

### 10.3 Vrste sadržaja, taksonomije i ACF

| CPT | Svrha | Napomena |
| --- | ----- | -------- |
| `service` | usluge | javno čitljiv |
| `dog` | psi kupaca | nije javan, `show_in_rest` |
| `inquiry` | upiti | nije javan |
| `day_off` | slobodni dani | nije javan |

`dog`, `inquiry` i `day_off` se uvijek spremaju sa statusom **`private`** (filter `wp_insert_post_data` u `dogsitter-core.php`), jer WordPress inače sve objavljuje.

| Taksonomija | Vrijednosti |
| ----------- | ----------- |
| `price_unit` | Termin, Stunde, Tag, Nacht, Besuch |
| `dog_size` | klein, mittel, groß |
| `inquiry_status` | `neu`, `bestaetigt`, `abgelehnt`, `storniert`, `erledigt` |

**ACF grupe polja:**

| Grupa | Polja |
| ----- | ----- |
| Leistung – Details | `service_key`, `price_cents`, `unit_note`, `requires_meet_and_greet`, `sort_order`, `is_active` |
| Hund – Details | `birth_year`, `breed`, `sex`, `neutered`, `vaccinated_until`, `health_notes`, `behavior_notes`, `photo`; **samo vlasnica:** `meet_and_greet_done`, `compatible_with_meda` (`pending`/`yes`/`no`), `owner_notes` |
| Anfrage – Details | `dog`, `service`, `start_at`, `end_at`, `message`, `price_cents_snapshot`, `cancellation_fee_cents` (samo vlasnica), `owner_note` |
| Freier Tag | `date_from`, `date_to`, `note` |
| Startseite | `meda_birth_year` (dodijeljeno stranicama) |

**ACF Local JSON:** definicije su u [`wordpress/acf-json/`](../wordpress) kao `.json` datoteke, pa su dio gita. Dodatak postavlja `save_json` i `load_json` putanje. Na novom računalu otvori **ACF → Sync** i sinkroniziraj.

> ✅ `price_cents_snapshot` je „fotografija“ cijene u trenutku upita: kasnija promjena cijene usluge ne mijenja stare upite.

### 10.4 Dodatak `dogsitter-core`, datoteku po datoteku

| Datoteka | Što radi |
| -------- | -------- |
| [`dogsitter-core.php`](../wordpress/plugins/dogsitter-core/dogsitter-core.php) | Ulaz; učitava ostale datoteke; ACF putanje; prisiljava `private` status. |
| [`includes/security.php`](../wordpress/plugins/dogsitter-core/includes/security.php) | Uloga `customer`; zabrana wp-admina za kupce; pravila pristupa REST-u (`rest_pre_dispatch`); CORS samo prema adresi frontenda; kaskadno brisanje (brisanjem kupca nestaju psi/upiti, osim kad se u wp-adminu odabere „dodijeli sadržaj drugome“); XML-RPC potpuno isključen (`403`); ograničenja slanja (e-mailovi i upiti po 24 h); otkazan upit je konačan (`409 inquiry_cancelled`); upit za uslugu koja traži upoznavanje ne može se potvrditi za psa bez upoznavanja (`409 meet_and_greet_required`); opće (ne-otkrivajuće) poruke prijave. |
| [`includes/jwt.php`](../wordpress/plugins/dogsitter-core/includes/jwt.php) | U odgovor prijave dodaje `role` i `email_verified`; token vrijedi 7 dana; opoziv tokena preko `ds_tokens_valid_after`; neuspjela prijava → `403 invalid_credentials`. |
| [`includes/mail.php`](../wordpress/plugins/dogsitter-core/includes/mail.php) | E-mailovi: potvrda adrese, nova lozinka, novi upit i otkazivanje (vlasnici), promjena statusa (kupcu); pri kasnom otkazivanju e-mail vlasnici navodi Stornogebühr. **U lokalnom okruženju se e-mail NE šalje**, nego se upisuje u PHP log kontejnera. |
| [`includes/auth.php`](../wordpress/plugins/dogsitter-core/includes/auth.php) | `register` (ime, e-mail, **obavezan telefon**: `invalid_phone`), `verify-email`, `resend-verification`, `me`; token potvrde vrijedi 48 h. Polje `phone` na `/wp/v2/users` vidi i mijenja samo vlasnica. |
| [`includes/password.php`](../wordpress/plugins/dogsitter-core/includes/password.php) | `forgot-password`, `reset-password`; token vrijedi 1 h. |
| [`includes/customer-api.php`](../wordpress/plugins/dogsitter-core/includes/customer-api.php) | Psi, upiti, otkazivanje (do 24 h prije početka besplatno, kasnije naknada 50 % procjene; počeo termin: samo vlasnica), dostupnost. Ograničenja: 10 pasa, 10 otvorenih upita, raspon do 60 dana, tekst do 2000 znakova. |

### 10.5 Endpointi (namespace `dogsitter/v1`, osnova `/wp-json/dogsitter/v1`)

| Metoda i putanja | Tko | Što radi |
| ---------------- | --- | -------- |
| `POST /register` | javno | Stvara kupca (ime, e-mail, telefon, lozinka). Honeypot `website`. Isti odgovor i ako e-mail već postoji. |
| `POST /verify-email` | javno (token) | Potvrđuje e-mail. |
| `POST /resend-verification` | prijavljen | Ponovno šalje potvrdu; pauza 60 s (429). |
| `GET /me` | prijavljen | `id, display_name, email, role, email_verified`. |
| `POST /forgot-password` | javno | Uvijek ista poruka; samo za kupce; tiha pauza 60 s. |
| `POST /reset-password` | javno (token) | Nova lozinka; opoziva stare JWT-ove. |
| `GET /my/dogs`, `POST /my/dogs` | kupac | Moji psi / dodaj psa. |
| `PUT /my/dogs/{id}` | kupac | Izmijeni svog psa (polja koja su samo za vlasnicu se **ignoriraju**). Svaka stvarna izmjena poništava upoznavanje. |
| `GET /my/inquiries`, `POST /my/inquiries` | kupac | Moji upiti / novi upit. |
| `POST /my/inquiries/{id}/cancel` | kupac | Otkaži svoj upit; vlasnica dobiva e-mail, a otkazan upit više se ne može potvrditi. Potvrđeni termin za manje od 24 h: naknada 50 % (`cancellation_fee_cents`); tijelo nosi `expected_fee_cents` (iznos koji je kupac vidio), a viši stvarni iznos daje `409 cancel_fee_changed`. Već počeo: `409 appointment_past`. |
| `GET /availability?from&to` | javno | Samo datumi (slobodni dani i zauzeti), bez osobnih podataka. |

Vlasnica koristi **standardne** `/wp/v2/...` endpointe s admin tokenom.

> ⚠️ **Frontend trenutno ne koristi `/availability`.** Endpoint postoji i testiran je, ali nijedna stranica ga ne poziva.

### 10.6 Sigurnosne mjere (zašto kupac ne može zaobići React)

| Mjera | Detalj |
| ----- | ------ |
| Tokeni potvrde/lozinke | 32 nasumična bajta; u bazi **samo sha256 hash**; jednokratni. |
| Odvojenost uloga | `/wp/v2/users*` blokirano za ne-administratore; `/wp/v2/dog`, `inquiry`, `day_off` za njih daju samo `GET` kolekcije (prazno `[]`). |
| Poruke grešaka | prijava i „zaboravljena lozinka“ ne otkrivaju postoji li račun. |
| Vlasništvo | kupac vidi i mijenja samo **svoje** zapise (`dogsitter_get_own`). |
| Opoziv | nova lozinka poništava sve stare JWT-ove. |
| CORS | samo frontend adresa (`DOGSITTER_FRONTEND_URL`). |

### 10.7 `seed.php`

[`wordpress/seed/seed.php`](../wordpress/seed/seed.php) upisuje početne podatke i **idempotentan je** (smiješ ga pokrenuti više puta; ne dupla zapise):

- vrijednosti taksonomija;
- **šest usluga:** `MEET_AND_GREET` 0, `WALK` 1800, `DAY_CARE` 3500, `OVERNIGHT` 4500, `HOME_VISIT` 2000, `VET_VISIT` 3000 centi;
- stranice `startseite`, `impressum`, `datenschutz`, `agb`;
- `meda_birth_year` = 2019.

Ne stvara korisnike, pse ni upite. Pokreće ga automatski servis `wpcli` (poglavlje 10.1) **nakon** ACF sinkronizacije; redoslijed je važan jer seed upisuje u polja preko njihovih ACF ključeva (`field_service_key`…), a ti ključevi postoje tek nakon sinkronizacije. Ručno: `docker compose run --rm wpcli`.

---

## 11. `server.js`: kontakt obrazac

[`server.js`](../server.js) je mali **Express** server (Express je biblioteka za pisanje web-servera u Node.js-u). Port: `SERVER_PORT` (zadano `3001`).

**Što radi:**

1. **`POST /api/contact`**, redom:
   - honeypot `website` popunjen → tiho uspjeh bez slanja;
   - čišćenje unosa (uklanja kontrolne znakove, `trim`, ograničenja: ime 100, e-mail 200, poruka 2000);
   - jednostavna provjera e-mail adrese (inače `400 invalid_input`);
   - **ograničenje učestalosti:** 5 poruka po IP adresi na sat (`429`); čuva se u memoriji pa se **briše pri ponovnom pokretanju**;
   - treba `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_EMAIL`, inače `503 not_configured`;
   - poziva Resend (Bearer ključ, timeout 10 s, običan tekst, `reply_to` = posjetitelj); greška → `502 send_failed`.
2. **Sigurnosna zaglavlja** na svaki odgovor: CSP (`script-src 'self'`, `connect-src 'self'` + adresa WordPressa iz `VITE_WORDPRESS_URL`, `style-src 'unsafe-inline'` zbog FullCalendara, `frame-ancestors none`), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; HSTS samo u produkciji; `x-powered-by` isključen.
3. **U produkciji** poslužuje mapu `build/` i za svaki ne-`/api` `GET` vraća `build/index.html` (SPA „fallback“, da radi izravni ulaz na `/konto`).
4. Greške `/api` uvijek su JSON.

| Varijabla | Svrha |
| --------- | ----- |
| `NODE_ENV` | `production` uključuje poslužiteljski način i HSTS |
| `SERVER_PORT` | port (zadano 3001) |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `CONTACT_EMAIL` | slanje e-maila |
| `RESEND_API_URL` | samo za testove (lažni Resend) |
| `VITE_WORDPRESS_URL` | ulazi u CSP |
| `TRUST_PROXY` | postavi `1` kad je server iza obrnutog proxyja (da IP bude pravi) |

---

## 12. Pravilo upoznavanja od početka do kraja

**Pravilo:** vlasnica ima psa Medu. Svaki novi pas mora **prvo** proći besplatno upoznavanje (`MEET_AND_GREET`) i biti proglašen kompatibilnim s Medom, tek tada smije birati ostale usluge.

```
KUPAC                          FRONTEND                         BACKEND                       VLASNICA
  │ dodaje psa ───────────────▶ Dogs.jsx ─────────────────▶ POST /my/dogs
  │                             (meetAndGreetDone=false, compatibleWithMeda=pending)
  │ novi upit ────────────────▶ NewInquiry.jsx
  │                             vidi SAMO usluge bez
  │                             requiresMeetAndGreet
  │ bira MEET_AND_GREET ──────▶ createInquiry ────────────▶ provjere → status "neu" ─────▶ e-mail vlasnici
  │                                                                                         │ potvrdi upit (Inquiries)
  │                                                         … upoznavanje uživo …           │
  │                                                                                         │ Customers → DogRow:
  │                                                                                         │ meetAndGreetDone ✔,
  │                                                                                         │ compatibleWithMeda = yes
  │ novi upit (npr. WALK) ────▶ NewInquiry.jsx sada prikaže sve usluge
  │                             ─────────────────────────▶ POST /my/inquiries → prolazi
```

**Izmjena psa:** upoznavanje vrijedi samo za podatke koje je vlasnica vidjela. Čim kupac promijeni bilo koji podatak psa, `dogsitter_save_dog` postavlja `meet_and_greet_done = false` i vraća `compatible_with_meda = yes` na `pending` (ocjena `no` ostaje).

**Dva sloja istog pravila:**

1. **Frontend (UX):** u [`NewInquiry.jsx`](../src/pages/account/NewInquiry.jsx)

   ```jsx
   // Usluge koje traže upoznavanje vidljive su samo ako je upoznavanje obavljeno i pas je kompatibilan
   const mayBookAll = Boolean(dog?.meetAndGreetDone && dog?.compatibleWithMeda === 'yes');
   const services = data.services.filter((s) => !s.requiresMeetAndGreet || mayBookAll);
   ```

2. **Backend (stvarno pravilo):** u [`customer-api.php`](../wordpress/plugins/dogsitter-core/includes/customer-api.php), funkcija `dogsitter_create_inquiry`: ako usluga nije `MEET_AND_GREET`, a pas nema `meet_and_greet_done` ili `compatible_with_meda` nije `yes` → `409 meet_and_greet_required`. Isto pravilo vrijedi kad vlasnica potvrđuje upit (REST, [`security.php`](../wordpress/plugins/dogsitter-core/includes/security.php)), npr. nakon što je kupac izmijenio psa i upoznavanje je poništeno.

**Redoslijed provjera pri stvaranju upita** (prva koja ne prođe vraća grešku): `email_not_verified` (403) → `invalid_dog` (400) → `invalid_service` (400) → `meet_and_greet_required` (409) → `invalid_dates` / `dates_in_past` / `range_too_long` (400) → `day_off` (409) → `text_too_long` → `too_many_open_inquiries` (409). Ako sve prođe: upit se sprema kao `private`, status `neu`, uz `price_cents_snapshot`.

> ✅ **Zašto dvaput?** Frontend daje ugodno iskustvo (kupac ni ne vidi nedostupne usluge), a backend je jedini koji se ne može zaobići. **Uvijek se oslanjaj na backend.**

---

## 13. Lokalno pokretanje korak po korak

**Preduvjeti:** Node.js (LTS), Docker Desktop (pokrenut), git. Provjera:

```powershell
node --version; npm --version; docker --version; docker compose version; git --version
```

**Koraci (Windows PowerShell, u korijenu projekta):**

```powershell
# 1. Postavke: kopiraj predložak, pa u .env upiši vrijednosti.
#    Obavezno prije prvog pokretanja: JWT_AUTH_SECRET_KEY (dugi nasumični niz), WP_ADMIN_EMAIL, WP_ADMIN_PASSWORD
Copy-Item .env.example .env

# 2. WordPress + baza + automatska priprema (servis wpcli)
docker compose up -d

# 3. (opcionalno) prati pripremu; gotovo je kad se ispiše "[bootstrap] Gotovo."
docker compose logs -f wpcli

# 4. Front-end
npm install     # preuzme pakete u node_modules/
npm start       # Vite :3000 + server.js :3001 zajedno
```

5. Otvori **http://localhost:3000**. WordPress administracija: `http://localhost:8080/wp-admin`, korisnik `owner` (ili e-mail iz `.env`) i lozinka `WP_ADMIN_PASSWORD`.

Ništa od ovoga ne trebaš raditi ručno u pregledniku: instalaciju WordPressa, dodatke, permalinks, ACF Sync i seed obavlja `wpcli` (poglavlje 10.1). **Prvo pokretanje traje oko minute** jer se ACF i JWT dodatak preuzimaju s wordpress.org; kontejner `wpcli` na kraju ima stanje `exited`, to je normalno.

| Situacija | Što napraviti |
| --------- | ------------- |
| `wpcli` je završio s greškom | `docker compose logs wpcli`; najčešće nedostaju `WP_ADMIN_EMAIL` / `WP_ADMIN_PASSWORD` u `.env`. Popuni ih i ponovi `docker compose up -d`. |
| Želiš sve ispočetka (prazna baza) | `docker compose down -v` (briše i volumene!), pa `docker compose up -d` |
| Želiš samo ponovno pokrenuti pripremu / seed | `docker compose run --rm wpcli` |
| Port 8080 je zauzet | u `.env` postavi `WP_PORT=8081` **i** `VITE_WORDPRESS_URL=http://localhost:8081` |

> ✅ Provjera backenda: `curl.exe -s "http://localhost:8080/wp-json/wp/v2/service"` treba vratiti šest usluga. (U PowerShellu piši `curl.exe`, jer je `curl` alias za nešto drugo.)

> ⚠️ **E-mailovi se lokalno ne šalju.** Link za potvrdu e-maila / novu lozinku upisuje se u PHP log kontejnera (`/tmp/wp-debug.log`). Prikaz: `docker compose exec wordpress cat /tmp/wp-debug.log`.

> ⚠️ Za kontakt obrazac treba `RESEND_API_KEY`, `RESEND_FROM_EMAIL` i `CONTACT_EMAIL` u `.env`; bez njih `/api/contact` vraća `503 not_configured`, što je očekivano.

### npm skripte

| Naredba | Što radi |
| ------- | -------- |
| `npm start` | `concurrently`: `server.js` i Vite zajedno (razvoj) |
| `npm run web` | samo Vite dev server (:3000) |
| `npm run server` | samo `server.js` |
| `npm run build` | produkcijski build u `build/` |
| `npm run start:prod` | `server.js` poslužuje `build/` i `/api` (nakon builda) |
| `npm run lint` | ESLint provjera koda |

Skripte `test` **nema**; testovi se pokreću ručno (poglavlje 14).

**Produkcija (kratko):** `npm run build`, zatim `npm run start:prod` (uz `NODE_ENV=production`). Cijela lista za objavu: [`OBJAVA.md`](OBJAVA.md).

---

## 14. Testovi

Detalji i točne naredbe: [`tests/README.md`](../tests/README.md). Testovi koriste adrese `*@test.invalid` i na kraju brišu što su stvorili.

| Skripta | Što provjerava | Pokretanje |
| ------- | -------------- | ---------- |
| `test-api.ps1` | registracija, potvrda e-maila, JWT, pravila upita, zaštita REST-a, e-mailovi | `powershell -File tests\test-api.ps1` |
| `test-reset-password.ps1` | zaboravljena lozinka, opoziv starih JWT-ova | `powershell -File tests\test-reset-password.ps1` |
| `test-utils.mjs` | čiste funkcije (cijene, datumi, procjena, tekst) | `npm run test:unit` |
| `test-contact-server.mjs` | `server.js` uz lažni Resend (port 3011/4010) | `npm run build`, zatim `node tests/test-contact-server.mjs` |
| `browser-public.mjs`, `browser-auth.mjs` | javne stranice; zaštićene rute i prijava | pokrenuti `npm run web`, zatim `node tests/browser-public.mjs` |
| `browser-account.mjs`, `browser-dashboard.mjs` | cijeli tok kupca i vlasnice | isto, uz Docker i seed |
| `cleanup.mjs` | briše `*@test.invalid` korisnike (ako test pukne usred toka) | koriste ga drugi testovi |

Browser testovi upravljaju **headless Microsoft Edgeom** preko Chrome DevTools Protocola (bez Playwrighta); putanja se može promijeniti varijablom `EDGE_PATH`. Dev server mora raditi.

---

## 15. Kako napraviti uobičajene izmjene

### 15.1 Dodati novu stranicu (npr. „Über mich“ na `/ueber-mich`)

1. Napravi [`src/pages/public/About.jsx`](../src/pages/public) (kopiraj `Contact.jsx` ili `LegalPage.jsx` kao uzorak):

   ```jsx
   import { de } from '../../i18n/de-AT';

   // Nova javna stranica: tekstovi dolaze iz i18n
   export default function About() {
     return <h1>{de.about.title}</h1>;
   }
   ```

2. U `de-AT.js` dodaj odjeljak `about: { title: 'Über mich' }`.
3. U [`App.jsx`](../src/App.jsx): `import About from './pages/public/About';` i `<Route path="/ueber-mich" element={<About />} />` (unutar `<Route element={<Layout />}>`). Za zaštićenu stranicu omotaj s `customerPage(...)` ili `ownerPage(...)`.
4. Po želji dodaj vezu u izbornik u `Layout.jsx` (`<NavLink to="/ueber-mich">`).

### 15.2 Dodati novu uslugu

Najlakše **bez koda**: u wp-adminu dodaj novi zapis „Leistung“ i ispuni ACF polja (`service_key`, `price_cents`, `sort_order`, `is_active`, `requires_meet_and_greet`) te odaberi jedinicu cijene. Pojavit će se na `/leistungen` i u obrascu za upit. Vlasnica to može i u dashboardu (`/dashboard/leistungen`) za postojeće usluge.

Za **sliku** nove usluge: u [`slots.js`](../src/assets/images/slots.js) dodaj slot `'service-<NOVI_KLJUČ>'` (inače kartica nema sliku). Ako nova usluga treba imati i nove tekstove, dodaj ih u `de-AT.js`. Za početne podatke koji trebaju završiti u svakoj instalaciji, dodaj je i u [`seed.php`](../wordpress/seed/seed.php).

### 15.3 Promijeniti cijenu, boju ili tekst

| Što | Gdje |
| --- | ---- |
| **Cijena** | dashboard `/dashboard/leistungen` (ili ACF polje `price_cents` u wp-adminu; u **centima**). Početna vrijednost za nove instalacije: `seed.php`. |
| **Boja / font / zaobljenje** | [`_variables.scss`](../src/styles/_variables.scss) (npr. `$green`, `$terracotta`) |
| **Poseban izgled komponente** | [`_components.scss`](../src/styles/_components.scss) |
| **Tekst na sučelju** | [`de-AT.js`](../src/i18n/de-AT.js) |
| **Tekst pravnih stranica / priče na početnoj** | WordPress stranice (`impressum`, `datenschutz`, `agb`, `startseite`) u wp-adminu |
| **Godina rođenja Mede** | ACF polje `meda_birth_year` na stranici `startseite` |
| **Naknada za kilometre** | tekst u `de-AT.js` (vidi PLAN.md poglavlje 1) |

### 15.4 Zamijeniti sliku

1. Pripremi fotografiju (preporuka: približno isti omjer kao slot, npr. hero 4:3).
2. U `src/assets/images/` stavi datoteku i u [`slots.js`](../src/assets/images/slots.js) promijeni **jedan** `import` (ili zamijeni datoteku u `placeholders/` istim nazivom).
3. Ako se promijenio omjer ili dimenzije, ažuriraj `width`, `height` i `ratio` tog slota.
4. Ažuriraj alt tekst u `de.images` (za dekorativne slike ostavi `alt: ''` u `slots.js`).

Tablica slotova: [`PLAN.md`, poglavlje 6](PLAN.md).

### 15.5 Dodati novo polje psu (primjer razmišljanja)

Backend: dodaj polje u ACF grupu „Hund – Details“ (JSON u `acf-json/`) i u `customer-api.php` u mapiranje odgovora i u spremanje. Front-end: dodaj polje u `DogForm` u `Dogs.jsx` i tekst u `de-AT.js`. Ne zaboravi `snake_case` na backendu ↔ `camelCase` na frontendu: pretvorbu radi `mappers.js`.

---

## 16. Zamke i poznata ograničenja

| Tema | Što znati |
| ---- | --------- |
| Nema ograničenja po IP-u u WordPressu | Nema limita pokušaja prijave; postoje samo pauze (60 s) za ponovno slanje potvrde i zaboravljenu lozinku. Ograničenje 5/IP/sat postoji samo za kontakt obrazac na `server.js`. |
| Tihi limiti popisa | `/my/dogs` do 100, `/my/inquiries` do 200, popisi vlasnice do 100 zapisa: više se **tiho odreže**. |
| Rate limit u memoriji | Resetira se pri svakom ponovnom pokretanju `server.js`. |
| Lokalni e-mail | Ne šalje se; čitaj `/tmp/wp-debug.log` u kontejneru. |
| `useState` iz props-a | `DogRow` i `Row` u `ServicesAdmin` kopiraju props samo jednom (poglavlje 6.3). |
| StrictMode | Dvostruko izvođenje efekata u razvoju je namjerno. |
| Završni datumi u kalendaru | FullCalendar očekuje *isključiv* kraj; zato `nextDay()`. |
| Token u `localStorage` | Zato nikad `dangerouslySetInnerHTML`. |
| `/availability` | Postoji u backendu, frontend ga ne koristi. |
| Sass `@import` | Zastarjelo, upozorenja utišana; Bootstrap 5 to još traži. |
| ESLint 9 | Ostaje na 9 jer `eslint-plugin-react` još ne podržava 10. |
| Prisilni potpuni reload | Nevažeći token izaziva `window.location.assign('/anmelden')`: stranica se potpuno učita, što je namjerno (čisto stanje). |
| `VITE_` je javno | Nikad tajne u varijable s tim prefiksom. |
| CORS | WordPress mora dopustiti adresu frontenda (`DOGSITTER_FRONTEND_URL`); inače preglednik blokira pozive. |

---

## 17. Razlike u odnosu na PLAN.md

Kod je mjerodavniji od plana. Što se razlikuje:

| PLAN.md | Stvarno stanje |
| ------- | -------------- |
| `SignUp`, `MyDogs`, `MyInquiries` | `account/Register.jsx`, `Dogs.jsx`, `Inquiries.jsx` |
| dashboard `Services` | `dashboard/ServicesAdmin.jsx` |
| `ProtectedRoute.js` | `ProtectedRoute.jsx` |
| zasebni `Header`/`Footer` | oba su unutar `Layout.jsx` |
| `WpImage` | zamijenjen komponentom `Picture.jsx` + `slots.js` |
| servisi | uz `wordpress.js` i `api.js` postoje i `content.js`, `customer.js`, `owner.js` |
| tablica endpointa (2.3) | ne navodi `forgot-password` i `reset-password`, koji postoje |
| `photo` kupac može uređivati | kod ga **ne prihvaća** pri spremanju psa |
| JWT tajna u `wp-config`/`.htaccess` | postavlja se preko `WORDPRESS_CONFIG_EXTRA` u `docker-compose.yml` |
| ručni koraci: instalacija WordPressa, dodaci, Permalinks, ACF Sync, seed (2.5) | automatski: servis `wpcli` + `wordpress/bootstrap/init.sh` pri `docker compose up -d` |
| otvoreno pitanje o Create React Appu | projekt **već koristi Vite**; to pitanje je zastarjelo |

---

## 18. Što čitati dalje

| Dokument | Zašto |
| -------- | ----- |
| [`README.md`](../README.md) | Brzo pokretanje i naredbe. |
| [`PLAN.md`](PLAN.md) | Plan, odluke, cijene, tok rezervacije (poglavlje 5), dizajn (poglavlje 6). |
| [`KORACI.md`](KORACI.md) | Zapis svih faza izrade, s provjerama. Dobro za razumijevanje redoslijeda gradnje. |
| [`OBJAVA.md`](OBJAVA.md) | Lista za produkciju i pitanja za odvjetnika i poreznog savjetnika. |
| [`tests/README.md`](../tests/README.md) | Kako pokrenuti testove. |

> ✅ **Prva vježba za učenje:** u `de-AT.js` promijeni naslov na početnoj (`home.title`), pogledaj kako se stranica odmah osvježi. Zatim u `_variables.scss` promijeni `$green`. Tako vidiš razliku između *sadržaja* i *izgleda* bez ikakvog rizika.
