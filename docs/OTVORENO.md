# Što je otvoreno (stanje 9.12.2026.)

Popis nakon pregleda projekta i popravaka od 8. i 9.12.2026. Oznaka **(K)**: utvrđeno čitanjem koda.

Sve što se moglo riješiti bez odluke vlasnice ili stručnjaka riješeno je 9.12.2026.: greške iz pregleda (poništavanje prijava pri promjeni lozinke, brisanje korisnika s „dodijeli sadržaj“,
otkazivanje prošlog termina, datumi slobodnih dana iz wp-admina, povratak na traženu stranicu, fokus tipkovnice, provjera imena i ograničenja slanja, unos cijene, popisi dulji od 100 zapisa,
pravne stranice, XML-RPC), zatim ono što je plan tražio, a nedostajalo je (zauzeti dani i procjena cijene u obrascu za upit, priča na početnoj, opisi usluga, popisi nadolazećih termina,
status upoznavanja i dob psa, podaci o psu i napomena uz upit u dashboardu), testovi (kod izlaza, bez pretpostavke o praznoj bazi, čekanje na uvjet, Forgejo CI) i pravila projekta.
Pojedinosti su u [PLAN.md](PLAN.md), poglavlje 5.

## 1. Pitanja koja su otvorili popravci (odlučuje vlasnica)

- Kad pas izgubi upoznavanje, njegovi postojeći upiti ostaju: otvoreni se i dalje mogu potvrditi, potvrđeni ostaju potvrđeni. (K)
- Vlasnica ne dobiva obavijest da je upoznavanje poništeno; vidi se samo u dashboardu. (K)
- Poništava i svakodnevna izmjena (npr. produljeno cijepljenje). Ako neka polja to ne trebaju, treba ih navesti.
- Na starije otvorenoj stranici „Kunden“ vlasnica koja sama označi kvačicu može odobriti podatke koje još nije vidjela. (K)
- `storniert` je konačan i za vlasnicu, i kad je u wp-adminu otkazan greškom.
- Potvrđeni termin koji je već počeo kupac ne može otkazati (`appointment_past`). Treba li iznimka? ★
- Ograničenja dodana 9.12.2026. (★, izmislio ih je model): ime do 80 znakova bez poveznica, najviše 5 e-mailova dnevno po računu i vrsti (potvrda, nova lozinka), najviše 20 upita u 24 sata.

## 2. Treba pregled vlasnice

- **Opisi usluga** (`/leistungen`) su nacrti iz `seed.php` i upisuju se samo dok je sadržaj usluge prazan. Vlasnica ih treba pročitati i prepisati svojim riječima u wp-adminu (Leistungen → sadržaj).
- **Priča na početnoj** (`startseite`): tekst piše vlasnica u wp-adminu (stranica Startseite); dok je prazan, ispod Medinih podataka ne prikazuje se ništa.
- Dob Mede računa se iz godine rođenja na stranici `startseite` (2019, potvrđeno 2.12.2026.).

## 3. Planirano, a još nedostaje

- **Fotografije pasa:** prije toga odlučiti o privatnosti medija u WordPressu (zadano su slike u `uploads` javno dostupne, a psi su privatni podaci).

## 4. Čeka odluke

- **Hosting:** domena, slanje e-maila (SMTP; bez toga nitko ne može potvrditi račun), produkcijske postavke WordPressa, lokalni „mail catcher“.
- **Odvjetnik i porezni savjetnik:** Impressum, Datenschutz, AGB, privola uz obrasce, rokovi čuvanja, brisanje računa, djelatnost bez obrta ([OBJAVA.md](OBJAVA.md), dio B).
- **Vlasnica:** ograničenja označena ★ u PLAN.md; rok za otkazivanje.
- **Nije u planu, ali vrijedi pitati:** zabraniti dvostruke rezervacije (sada samo upozorenje)? Treba li adresa i telefon kupca? Obavijest kupcu kad je pas odobren? Brisanje psa i izmjena profila?
