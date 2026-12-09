# Što je otvoreno (stanje 8.12.2026.)

Popis nakon pregleda projekta i popravaka od 8.12.2026. Oznaka **(R)**: reproducirano na lokalnom stacku; **(K)**: utvrđeno čitanjem koda.

Taj dan popravljeno: testovi se prijavljuju kao `owner`; izmjena psa više ne prebrisuje drugog psa; svaka izmjena psa poništava upoznavanje;
kad kupac otkaže, vlasnica dobiva e-mail, a otkazan upit više se ne može potvrditi (vidi [PLAN.md](PLAN.md), poglavlje 5).

## 1. Pitanja koja su otvorili ovi popravci (odlučuje vlasnica)

- Kad pas izgubi upoznavanje, njegovi postojeći upiti ostaju: otvoreni se i dalje mogu potvrditi, potvrđeni ostaju potvrđeni. (K)
- Vlasnica ne dobiva obavijest da je upoznavanje poništeno; vidi se samo u dashboardu. (K)
- Poništava i svakodnevna izmjena (npr. produljeno cijepljenje). Ako neka polja to ne trebaju, treba ih navesti.
- Na starije otvorenoj stranici „Kunden“ vlasnica koja sama označi kvačicu može odobriti podatke koje još nije vidjela. (K)
- `storniert` je konačan i za vlasnicu, i kad je u wp-adminu otkazan greškom.

## 2. Greške

- Promjena lozinke u samom WordPressu ne poništava stare prijave (JWT vrijedi do 7 dana). (R)
- Brisanje korisnika s opcijom „sadržaj dodijeli drugome“ ipak briše njegove upite. (R)
- Vremenska zona stranice je UTC, a ne `Europe/Vienna`. (R)
- Znak `&` prikazuje se kao `&amp;` (sučelje i e-mailovi, osim novog e-maila o otkazivanju). (R)
- E-mail „Neue Anfrage“ ispisuje datume kao `2027-04-12 10:00:00`. (R)
- Kupac može otkazati i termin koji je već prošao. (R)
- Brisanje neobaveznog polja psa (godina, cijepljenje, veličina) ne sprema se. (R)
- Slobodni dani spremljeni onako kako ih sprema wp-admin u popisu dashboarda nemaju datume. (R)
- Nakon prijave korisnik ne dolazi na stranicu koju je tražio. (R)
- Gumbi nemaju vidljiv fokus tipkovnice (PLAN 6.1). (R)
- U ime pri registraciji može se upisati bilo koji tekst, i poveznica, koji zatim ide u e-mail; broj ponovnih slanja nije ograničen. (R/K)
- Slanje i otkazivanje upita može se ponavljati bez ograničenja, a vlasnica svaki put dobiva dva e-maila. (K)
- Cijena upisana kao `1.800,00` spremila bi se kao € 1,80. (K)
- Popisi u dashboardu tiho staju na 100 zapisa. (K)
- Pravne stranice gube prijelome redaka; ako WordPress nije dostupan, prikazuju „wird noch ergänzt“. (K)
- XML-RPC i dalje odgovara (isključene su samo metode s prijavom), iako OBJAVA.md kaže da je isključen. (R)

## 3. Planirano, a nedostaje ili je nepotpuno

- Zauzeti dani u odabiru datuma (`/availability` frontend ne koristi).
- Procjena cijene u obrascu za upit.
- Priča sa stranice `startseite` (tekst na početnoj je upisan u kod).
- Opisi usluga.
- Fotografije pasa (prije toga odlučiti o privatnosti medija u WordPressu).
- Popis nadolazećih termina poredan po datumu.
- Status upoznavanja na `/konto`; dob psa umjesto godine rođenja.
- U dashboardu: cijepljenje, veličina, spol i kastracija psa; napomena vlasnice uz upit.

## 4. Testovi

- Browser testovi i `test-contact-server.mjs` završavaju s kodom 0 i kad provjere padnu.
- Testovi pretpostavljaju praznu bazu: `test-api.ps1` očekuje da nema nijednog psa, upita ni slobodnog dana, a `browser-dashboard.mjs` bira prvog psa i prvi slobodni dan na popisu.
- Ostali browser testovi čekaju fiksno vrijeme, pa na sporom računalu mogu pasti (`browser-dashboard.mjs` od 8.12.2026. čeka i da se stranica učita).
- Nema CI-ja.

## 5. Čeka odluke

- **Hosting:** domena, slanje e-maila (SMTP; bez toga nitko ne može potvrditi račun), produkcijske postavke WordPressa, lokalni „mail catcher“.
- **Odvjetnik i porezni savjetnik:** Impressum, Datenschutz, AGB, privola uz obrasce, rokovi čuvanja, brisanje računa, djelatnost bez obrta ([OBJAVA.md](OBJAVA.md), dio B).
- **Vlasnica:** ograničenja označena ★ u PLAN.md; rok za otkazivanje.
- **Nije u planu, ali vrijedi pitati:** zabraniti dvostruke rezervacije? Treba li adresa i telefon kupca? Obavijest kupcu kad je pas odobren? Brisanje psa i izmjena profila?

## 6. Pravila projekta i dokumentacija

- Nekoliko hrvatskih imena varijabli u PHP-u, nekoliko njemačkih komentara, nekoliko tekstova izvan `de-AT.js`, četiri inline stila i jedna ručno formatirana cijena.
- Provjera tajni prije objave (OBJAVA.md, KORACI.md) pretražuje `build\static\js`, koje više ne postoji; treba `build\assets`.
- Odlučena pitanja još se vode kao otvorena, neki nazivi datoteka u PLAN.md ne postoje, a poveznica na izvore ne radi.
