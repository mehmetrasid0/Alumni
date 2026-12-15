#!/usr/bin/env bash
# Configure "Sign in with Google / GitHub" on the server.
# Create the OAuth apps first, with these callback URLs (APP_BASE_URL from .env):
#   Google  (console.cloud.google.com > APIs & Services > Credentials > OAuth client ID, Web application)
#           Authorized redirect URI: https://iuybsmezunagi.com.tr/auth/google/callback
#   GitHub  (github.com/settings/developers > New OAuth App)
#           Authorization callback URL: https://iuybsmezunagi.com.tr/auth/github/callback
# Run on the server:  bash /opt/alumni/deploy/set-oauth.sh
# Leave a provider's answers empty to keep its current values. Secrets are typed hidden
# and written only to /opt/alumni/.env.
set -euo pipefail
cd "${ALUMNI_DIR:-/opt/alumni}"
[ -f .env ] || { echo ".env not found; run setup-droplet.sh first" >&2; exit 1; }

BASE=$(grep -E '^APP_BASE_URL=' .env | tail -1 | cut -d= -f2-)
BASE=${BASE:-https://iuybsmezunagi.com.tr}

# Keep printable ASCII only and drop bracketed-paste markers ([200~ / [201~) that the
# DigitalOcean web console adds when a value is pasted into a hidden prompt
clean() { printf '%s' "$1" | LC_ALL=C tr -cd '\041-\176' | sed 's/\[20[01]~//g'; }

set_var() {
  local key="$1" val="$2" tmp
  tmp=$(mktemp)
  grep -v "^$key=" .env > "$tmp" || true
  printf '%s=%s\n' "$key" "$val" >> "$tmp"
  cat "$tmp" > .env
  rm -f "$tmp"
}

for P in GOOGLE GITHUB; do
  read -rp "$P client ID (Enter to skip): " ID
  ID=$(clean "$ID")
  [ -n "$ID" ] || continue
  read -rsp "$P client secret (hidden): " SECRET; echo
  SECRET=$(clean "$SECRET")
  [ -n "$SECRET" ] || { echo "Secret is required for $P" >&2; exit 1; }
  CB="$BASE/auth/$(printf '%s' "$P" | tr '[:upper:]' '[:lower:]')/callback"
  set_var "${P}_CLIENT_ID" "$ID"
  set_var "${P}_CLIENT_SECRET" "$SECRET"
  set_var "${P}_CALLBACK_URL" "$CB"
  echo ">> $P configured (callback $CB)"
done
chmod 600 .env

[ -n "${SKIP_RESTART:-}" ] || docker compose -f docker-compose.prod.yml up -d
echo ">> Done. Buttons for configured providers now show on /login and /register."
