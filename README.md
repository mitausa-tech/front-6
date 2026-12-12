# Dog Sitter

Web-stranica i aplikacija za čuvanje pasa (Österreich, de-AT): javne stranice, korisnički račun s psima i upitima,
dashboard za vlasnicu. **WordPress** (Docker, ACF, JWT, dodatak `dogsitter-core`) je backend, **React + Vite** frontend,
**Express** (`server.js`) poslužuje build i `/api/contact` (Resend).

## Dokumentacija

| Dokument | Sadržaj |
| -------- | ------- |
| [docs/PLAN.md](docs/PLAN.md) | Plan, odluke, API, tok rezervacije (poglavlje 5) |
| [docs/PLAN.md#6](docs/PLAN.md) | Poglavlje 6: vizualni dizajn, paleta, fontovi, tablica za zamjenu slika |
| [docs/KORACI.md](docs/KORACI.md) | Zapis provedenih koraka po fazama i otvorene odluke |
| [docs/OBJAVA.md](docs/OBJAVA.md) | A: kontrolna lista za produkciju. B: pitanja za odvjetnika i poreznog savjetnika |
| [tests/README.md](tests/README.md) | Testovi i kako ih pokrenuti |
| [docs/OTVORENO.md](docs/OTVORENO.md) | Što je otvoreno: pitanja, greške, nedostajuće funkcije |

## Pokretanje (Windows, PowerShell)

```powershell
Copy-Item .env.example .env      # popuniti vrijednosti (tajne nikad u git), obavezno JWT_AUTH_SECRET_KEY, WP_ADMIN_EMAIL, WP_ADMIN_PASSWORD
docker compose up -d             # WordPress na http://localhost:8080, sam se priprema (vidi dolje)
docker compose logs -f wpcli     # (opcionalno) prati pripremu; gotovo je kad piše "Gotovo."
npm install
npm start                        # Vite :3000 + server.js :3001 (/api se proxyja)
```

**Što `docker compose up -d` radi sam** (servis `wpcli`, skripta [`wordpress/bootstrap/init.sh`](wordpress/bootstrap/init.sh)): pri prvom pokretanju instalira WordPress
(jezik de_AT, admin korisnik `owner` s podacima iz `.env`), preuzme i aktivira ACF i JWT dodatke, aktivira `dogsitter-core`, postavi trajne poveznice,
sinkronizira ACF definicije iz `wordpress/acf-json/` i upiše početne podatke (`wordpress/seed/seed.php`: usluge, stranice). Sve je idempotentno, pa
ponovno pokretanje ništa ne dupla. Prva priprema traje oko minute (preuzimanje dodataka). Prijava u wp-admin: `http://localhost:8080/wp-admin`,
korisnik `owner` ili `WP_ADMIN_EMAIL`. Ako nešto pođe po zlu: `docker compose logs wpcli`. Potpuno ispočetka: `docker compose down -v`, pa `up -d`.

| Naredba | Što radi |
| ------- | -------- |
| `npm run web` | samo Vite dev server (:3000) |
| `npm run lint` | ESLint (React, react-hooks) |
| `npm run build` | produkcijski build u `build/` |
| `npm run start:prod` | `server.js` poslužuje `build/` i `/api` (`NODE_ENV=production`) |

Napomene: `VITE_WORDPRESS_URL` ulazi u build i u CSP; sve s prefiksom `VITE_` je javno. Ovisnosti: ESLint je na verziji 9
jer `eslint-plugin-react` još ne podržava 10. `npm audit`: 0 ranjivosti.

## Izgled (kratko)

Bootstrap 5 preoblikovan Sass varijablama: stilovi su u `src/styles/` (`_variables.scss`, `_components.scss`, `main.scss`), fontovi Fredoka + Nunito dolaze lokalno (`@fontsource-variable`, bez CDN-a zbog CSP-a).
Slike su privremeni SVG placeholderi u `src/assets/images/placeholders/`; zamjena pravim fotografijama i tablica slotova: [docs/PLAN.md, poglavlje 6](docs/PLAN.md).
