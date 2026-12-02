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

## Pokretanje (Windows, PowerShell)

```powershell
Copy-Item .env.example .env      # popuniti vrijednosti (tajne nikad u git)
docker compose up -d             # WordPress na http://localhost:8080
npm install
npm start                        # Vite :3000 + server.js :3001 (/api se proxyja)
```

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
