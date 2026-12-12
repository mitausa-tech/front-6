# Što je otvoreno (stanje 10.12.2026.)

Odluke vlasnika projekta i vlasnice od 10.12.2026. unesene su u [PLAN.md](PLAN.md) (poglavlje 5), [OBJAVA.md](OBJAVA.md) i [KORACI.md](KORACI.md).
Provedeno 10.12.2026.: rok otkazivanja od 24 sata s naknadom od 50 %, zabrana potvrde upita za psa bez upoznavanja, telefon kupca (obavezan pri registraciji, mijenja ga samo vlasnica),
„Stornieren“ za vlasnicu u dashboardu, uklonjen CI. Pojedinosti i testovi: vidi povijest u gitu.

## 1. Treba obaviti ili provjeriti (nitko to ne radi sam)

- **Objava (go-live):** provodi vlasnik projekta ručno prema [OBJAVA.md](OBJAVA.md), dio A. Hosting i domena još nisu odabrani.
- **E-mail preko sendmaila:** prije objave provjeriti da potvrda adrese stiže na vanjske adrese (Gmail i sl.) i ne završava u spamu; domena treba SPF (po mogućnosti DKIM). Bez potvrde adrese kupac ne može slati upite.
  Ako poruke ne stižu, jedini je izlaz SMTP dodatak ili usluga za slanje.
- **Fotografije Mede:** objava je dopuštena. Slike su placeholderi u `src/assets/images/placeholders/`; zamijeniti datoteke (isti naziv ili jedan uvoz u `slots.js`). Fotografije tuđih pasa se ne predviđaju.
- **Tekstovi:** opisi usluga su nacrti iz `seed.php` (vlasnica ih može ostaviti za prikaz ili prepisati u wp-adminu); priču na početnoj piše vlasnica u wp-adminu (stranica Startseite), dok je prazna ne prikazuje se ništa.

## 2. Stručnjaci (odvjetnik, porezni savjetnik)

Impressum, Datenschutz (sad uključuje i telefonski broj kupca), AGB (mora sadržavati rok otkazivanja i Stornogebühr: besplatno do 24 sata, kasnije 50 %), privola uz obrasce,
rokovi čuvanja, brisanje računa, djelatnost bez obrta, osiguranje ([OBJAVA.md](OBJAVA.md), dio B).

## 3. Poznata ograničenja (prihvaćena, bez daljnje odluke)

- Naknada za kasno otkazivanje računa se kao 50 % procjene cijene (sati, dani, noći; bez puta) i samo je zapis: naplaćuje se osobno. Vlasnica je može izmijeniti na upitu (wp-admin, polje „Stornogebühr“).
- Već potvrđeni termin kupca čiji je pas kasnije izgubio upoznavanje ne otkazuje se sam; označen je upozorenjem u dashboardu. Zabrana potvrde provodi se na REST-u (dashboard), ne i pri ručnoj promjeni statusa u wp-adminu.
- Kupci registrirani prije 10.12.2026. nemaju telefon; vlasnica ga može upisati na stranici „Kunden & Hunde“.
- Nakon poništenog upoznavanja vlasnica ne dobiva e-mail (samo dashboard); kupca o odobrenju psa vlasnica obavještava sama (poziv).
- `storniert` je konačan i za vlasnicu. Dvostruka rezervacija je samo upozorenje. Kupac ne mijenja profil (samo svoje pse) i ne briše psa.
- Napomena uz „Stornieren“ za kupca: potvrda i iznos naknade pokazuju se prema vremenu učitavanja stranice; ako granica od 24 sata prođe dok je stranica otvorena, poslužitelj traži novu potvrdu (`cancel_fee_changed`).
