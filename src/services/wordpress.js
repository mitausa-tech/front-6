// Jedino mjesto u frontendu koje čita varijable okruženja (olakšava kasniji prelazak na Vite).
// Sve s REACT_APP_ završava u pregledniku: ovdje nikad tajne.
const BASE = (process.env.REACT_APP_WORDPRESS_URL || 'http://localhost:8080').replace(/\/+$/, '');

export const WP_URL = `${BASE}/wp-json`;
export const WP_V2_URL = `${WP_URL}/wp/v2`; // standardni WordPress REST (javni sadržaj)
export const WP_JWT_URL = `${WP_URL}/jwt-auth/v1`; // prijava
export const WP_CUSTOM_URL = `${WP_URL}/dogsitter/v1`; // naš dodatak dogsitter-core
