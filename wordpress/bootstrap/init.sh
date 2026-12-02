#!/bin/sh
# Priprema lokalni WordPress pri "docker compose up -d" (servis wpcli u docker-compose.yml).
# Idempotentno: svaki korak provjerava što već postoji, pa se smije pokretati koliko god puta.
set -eu

cd /var/www/html
log() { echo "[bootstrap] $*"; }

# 1) Čekanje: WordPress kontejner mora prvo kopirati datoteke i napraviti wp-config.php, a baza prihvaćati veze.
log "Čekam WordPress i bazu..."
tries=0
until [ -f wp-config.php ] && wp db query 'SELECT 1' >/dev/null 2>&1; do
  tries=$((tries + 1))
  if [ "$tries" -gt 90 ]; then
    log "GREŠKA: baza nije postala dostupna u 3 minute. Pogledaj: docker compose logs db wordpress"
    exit 1
  fi
  sleep 2
done

# 2) Instalacija WordPressa (samo ako još nije instaliran).
if wp core is-installed >/dev/null 2>&1; then
  log "WordPress je već instaliran, preskačem instalaciju."
else
  if [ -z "${WP_ADMIN_EMAIL:-}" ] || [ -z "${WP_ADMIN_PASSWORD:-}" ]; then
    log "GREŠKA: u .env nedostaju WP_ADMIN_EMAIL i/ili WP_ADMIN_PASSWORD (vidi .env.example)."
    log "Popuni ih i pokreni ponovno: docker compose up -d"
    exit 1
  fi
  log "Instaliram WordPress na ${WP_SITE_URL}..."
  wp core install \
    --url="${WP_SITE_URL}" \
    --title="Dog Sitter" \
    --admin_user="owner" \
    --admin_email="${WP_ADMIN_EMAIL}" \
    --admin_password="${WP_ADMIN_PASSWORD}" \
    --skip-email
  # Uklanja WordPressov početni sadržaj (u ovom trenutku jezik je još engleski, pa su slugovi poznati).
  for slug in hello-world sample-page privacy-policy; do
    id=$(wp post list --post_type=post,page --post_status=any --name="$slug" --field=ID 2>/dev/null || true)
    if [ -n "$id" ]; then
      wp post delete $id --force >/dev/null
    fi
  done
fi

# 3) Jezik: njemački (Austrija). Nije presudno ako preuzimanje ne uspije (npr. nema interneta).
if [ "$(wp option get WPLANG 2>/dev/null || true)" != "de_AT" ]; then
  wp language core install de_AT >/dev/null 2>&1 \
    && wp site switch-language de_AT >/dev/null 2>&1 \
    && log "Jezik: de_AT." \
    || log "UPOZORENJE: jezik de_AT nije postavljen (preuzimanje nije uspjelo)."
fi

# 4) Dodaci: ACF i JWT se preuzimaju s wordpress.org (jednom, ostaju u volumenu wp_content), dogsitter-core je montiran.
for plugin in advanced-custom-fields jwt-authentication-for-wp-rest-api; do
  if ! wp plugin is-installed "$plugin" >/dev/null 2>&1; then
    log "Instaliram dodatak $plugin..."
    wp plugin install "$plugin"
  fi
done
wp plugin activate advanced-custom-fields jwt-authentication-for-wp-rest-api dogsitter-core

# 5) Trajne poveznice "Beitragsname" (bez toga /wp-json/... ne radi). Postojeći odabir se ne mijenja.
if [ -z "$(wp option get permalink_structure 2>/dev/null || true)" ]; then
  log "Postavljam trajne poveznice na /%postname%/."
  wp rewrite structure '/%postname%/' --hard
fi

# 6) ACF: učitaj vrste sadržaja, taksonomije i polja iz wordpress/acf-json (isto što i ACF → Sync u wp-adminu).
wp eval-file /bootstrap/sync-acf.php

# 7) Početni podaci: usluge, vrijednosti taksonomija, stranice (idempotentno).
wp eval-file /seed/seed.php

log "Gotovo. Stranica: ${WP_SITE_URL}  |  wp-admin: ${WP_SITE_URL}/wp-admin (korisnik: owner)"
