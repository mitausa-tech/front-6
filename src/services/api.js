import { de } from '../i18n/de-AT';
import { fromWp, toWp } from './mappers';

const STORAGE_KEY = 'dogsitter.auth';

// Token se sprema u localStorage (kao u front-6). Zato nikad dangerouslySetInnerHTML za unos korisnika.
export function loadAuth() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}
export const saveAuth = (auth) => localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
export const clearAuth = () => localStorage.removeItem(STORAGE_KEY);

// AuthContext se ovdje prijavljuje, da api.js ne ovisi o Reactu (nema kružne ovisnosti).
let onInvalidToken = () => {};
export const setInvalidTokenHandler = (fn) => {
  onInvalidToken = fn;
};

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * Zahtjev prema WordPressu. `url` je puni URL (iz services/wordpress.js).
 * - token se uzima iz localStorage-a (osim ako je `auth: false`),
 * - tijelo se šalje kao JSON (camelCase -> snake_case), odgovor se vraća kao camelCase,
 * - na 401/403 s kodom jwt_auth_invalid_token (ili sličnim) poziva se odjava.
 * Greške su ApiError s običnim tekstom: nikad ih ne prikazivati kao HTML.
 */
export async function wpRequest(url, { method = 'GET', body, auth = true, raw = false } = {}) {
  const headers = { Accept: 'application/json' };
  const stored = auth ? loadAuth() : null;
  if (stored?.token) {
    headers.Authorization = `Bearer ${stored.token}`;
  }
  const options = { method, headers };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(raw ? body : toWp(body));
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new ApiError(0, 'network_error', de.errors.network);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    /* prazno tijelo */
  }

  if (!response.ok) {
    const code = data?.code || 'unknown_error';
    if ((response.status === 401 || response.status === 403) && /jwt_auth_(invalid_token|bad_auth_header|no_auth_header)/.test(code)) {
      onInvalidToken();
    }
    // Poruke koje dolaze s poslužitelja ne prikazujemo izravno: koristimo naše tekstove, a poslužiteljsku poruku samo ako je poznata.
    throw new ApiError(response.status, code, de.errors.byCode[code] || de.errors.generic);
  }
  return raw ? data : fromWp(data);
}
