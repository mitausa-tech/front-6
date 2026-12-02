// snake_case (WordPress) <-> camelCase (React). Pretvaranje se radi samo ovdje.
const toCamel = (key) => key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
const toSnake = (key) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function convertKeys(value, fn) {
  if (Array.isArray(value)) {
    return value.map((item) => convertKeys(item, fn));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [fn(k), convertKeys(v, fn)]));
  }
  return value;
}

/** Odgovor API-ja (snake_case) -> objekt za React (camelCase). */
export const fromWp = (data) => convertKeys(data, toCamel);

/** Objekt iz Reacta (camelCase) -> tijelo zahtjeva za API (snake_case). */
export const toWp = (data) => convertKeys(data, toSnake);
