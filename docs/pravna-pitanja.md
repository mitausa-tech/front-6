# Pravna pitanja (za odvjetnika i poreznog savjetnika)

> **Ovo nije pravni savjet.** Dokument sabire pitanja i činjenice o tome što aplikacija radi, da ih odvjetnik i porezni
> savjetnik mogu brzo ocijeniti. Model (Claude) **ne piše i ne odobrava** pravne tekstove (Impressum, Datenschutz, AGB).
> Stranice `/impressum`, `/datenschutz` i `/agb` zasad prikazuju samo „Dieser Text wird noch ergänzt.“ i **ne smiju na
> produkciju s tom napomenom** bez odluke vlasnice.

> Navedeni paragrafi (ECG, TKG, BAO, FAGG, Gewerbeordnung) napisani su po sjećanju kao **polazna točka za savjetnika**; nisu provjereni i ne smiju se citirati u tekstovima.

## 1. Što aplikacija radi (činjenice za savjetnika)

- Privatna osoba nudi plaćeno čuvanje pasa (šetnja, dnevna skrb, noćenje, posjet kod kupca, pratnja veterinaru) **bez obrta i bez UID-broja** (odluka 1.12.2026., PLAN 2.3). Cijene se prikazuju bez napomene o PDV-u.
- Kupci se registriraju (ime, e-mail, lozinka) i unose podatke o psu (ime, pasmina, godina rođenja, spol, kastracija, veličina, cijepljenje, zdravstvene napomene, napomene o ponašanju) te šalju upite s datumima i porukom.
- Vlasnica interno bilježi: je li upoznavanje obavljeno, slaže li se pas s Medom, privatne napomene (kupac ih ne vidi).
- Obavijesti e-mailom (potvrda adrese, nova lozinka, promjena statusa upita, novi upit). Kontakt obrazac šalje poruke preko **Resenda** (izvršitelj obrade).
- Prijava: JWT token u `localStorage` preglednika (valjan 7 dana). Nema kolačića za praćenje, nema analitike, nema vanjskih fontova ni skripti (CSP to provodi).
- Plaćanje se **ne** provodi u aplikaciji.
- Brisanje korisnika (u WordPressu) briše i njegove pse i upite. Kupac to **ne može sam** zatražiti kroz sučelje (vidi 3.).

## 2. Pitanja za odvjetnika

1. **Dopuštenost bez obrta:** smije li se plaćeno čuvanje pasa nuditi privatno (Gewerbeordnung: „Gewerbsmäßigkeit“ = samostalno, u namjeri ostvarivanja dobiti, ponavljano)? Gdje je granica, i treba li ograničiti opseg (broj kupaca, godišnji prihod)?
2. **Impressum:** je li obavezan (ECG § 5, Mediengesetz § 25) za privatnu osobu bez obrta, i što točno mora sadržavati (ime, adresa, kontakt e-mail)? Smije li se navesti privatna adresa?
3. **Datenschutz (DSGVO / DSG):** pravna osnova (ugovor, privola), svrha, rokovi čuvanja, prava ispitanika. Što s podacima o psu (nisu osobni podaci sami po sebi, ali jesu uz vlasnika)? Treba li evidencija aktivnosti obrade?
4. **Izvršitelji obrade:** Resend (SAD; standardne ugovorne klauzule / DPA?), hosting za WordPress i Node.js, davatelj e-pošte. Treba li ugovor o obradi s hostingom?
5. **Token u `localStorage`:** je li „strogo nužan“ pa ne treba banner za kolačiće/privolu (TKG 2021 § 165)? Vrijedi li to i za budući Resend (nema kolačića)?
6. **AGB:** što mora sadržavati (otkaz, odgovornost za štetu i bolest psa, cijepljenje, osiguranje, Kennenlernen kao uvjet, otkazni rokovi, zaštita potrošača: pravo na odustanak od ugovora na daljinu, FAGG)?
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
| Prijenos | HTTPS tek na produkciji (vidi `docs/PRODUKCIJA.md`) |

## 5. Redoslijed prije objave

1. Odgovori savjetnika na 2. i 3.
2. Tekstovi Impressum, Datenschutz, AGB u WordPressu (stranice `impressum`, `datenschutz`, `agb`). Frontend trenutno prikazuje običan tekst odlomaka; ako tekstovi trebaju naslove/popise/poveznice, treba dodati strukturirani prikaz.
3. Odluka o samostalnom brisanju računa i o rokovima čuvanja.
4. Tek tada javna objava.
