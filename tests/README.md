# Testovi (ručno pokretanje, lokalni stack)

Preduvjeti: `docker compose up -d` (servis `wpcli` sam instalira WordPress i upiše seed; pričekaj da `docker compose logs wpcli` ispiše „Gotovo.“), `.env` popunjen. Testovi koriste e-mail adrese `*@test.invalid`
i na kraju brišu sve što su stvorili. Prijavljuju se kao `owner` (korisnik kojeg stvara `wpcli`); lozinka se čita iz `.env` (nikad se ne ispisuje).
Ako je lokalni WordPress ranije instaliran ručno s drugim korisničkim imenom, treba u njemu dodati administratora `owner` s istom lozinkom.

| Skripta | Što provjerava | Pokretanje |
| ------- | -------------- | ---------- |
| `test-api.ps1` | faza 5: registracija, potvrda e-maila, JWT, pravila upita, zaštita REST-a, e-mailovi, poništavanje upoznavanja, otkazivanje | `powershell -File tests\test-api.ps1` |
| `test-reset-password.ps1` | „Passwort vergessen“, opoziv starih JWT-ova | `powershell -File tests\test-reset-password.ps1` |
| `test-utils.mjs` | jedinični testovi čistih funkcija (cijene, datumi, procjena, tekst) | `npm run test:unit` |
| `test-contact-server.mjs` | `server.js` (`/api/contact`) uz lažni Resend | `node tests/test-contact-server.mjs` (treba `npm run build`) |
| `browser-public.mjs` | faza 7.1: javne stranice | dev server (`npm run web`), zatim `node tests/browser-public.mjs` |
| `browser-auth.mjs` | faza 6: zaštićene rute, prijava, pokvaren token | isto |
| `browser-account.mjs` | faza 7.2: registracija → upit → nova lozinka | isto |
| `browser-dashboard.mjs` | faza 7.3 / kontrolna točka 7: cijeli tok kupac + vlasnica + kalendar | isto |

Svi testovi završavaju s kodom izlaza 1 ako je ijedna provjera pala (0 inače), pa ih se može vezati u skripte. Ne pretpostavljaju praznu bazu:
dira se samo vlastite zapise (testni kupac, pas `Rex<broj>`, dani s bilješkom `...-<broj>`), a cijena usluge koju test privremeno mijenja uvijek se vraća.
Browser testovi dijele `tests/lib/browser.mjs` (pokretanje Edgea, čekanje na uvjet umjesto fiksnog „spavanja“, traženje kartice/retka po tekstu).

Na Forgejou (`.forgejo/workflows/ci.yml`) se vrte samo provjere bez WordPressa i preglednika: lint, build, jedinični testovi, test kontakt servera i sintaksa PHP-a.

Browser testovi koriste Edge (`EDGE_PATH` za drugu putanju) preko Chrome DevTools protokola i Vite dev server na `:3000`
(StrictMode je namjerno uključen).

Čišćenje ako test pukne usred toka (briše testne korisnike i njihove pse/upite):

```powershell
docker run --rm --volumes-from atsiladidogsitter-wordpress-1 --network atsiladidogsitter_default --user 33:33 `
  -v "${PWD}\tests:/seed" -e WORDPRESS_DB_HOST=db -e WORDPRESS_DB_USER=wordpress `
  -e WORDPRESS_DB_PASSWORD=wordpress -e WORDPRESS_DB_NAME=wordpress wordpress:cli wp eval-file /seed/cleanup-test-users.php
```

Browser testovi rade i protiv produkcijskog poslužitelja (`npm run build`, zatim `$env:SERVER_PORT=3000; npm run start:prod`), što provjerava i CSP iz `server.js`.
