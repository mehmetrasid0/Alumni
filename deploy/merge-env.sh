#!/usr/bin/env bash
# Merge KEY=VALUE lines from stdin into /opt/alumni/.env and restart the app.
# Called by push-secrets.ps1; only the integration keys below are accepted.
set -euo pipefail
cd "${ALUMNI_DIR:-/opt/alumni}"
[ -f .env ] || { echo ".env not found; run setup-droplet.sh first" >&2; exit 1; }

allowed='^(MAILTRAP_MODE|MAILTRAP_API_TOKEN|MAILTRAP_INBOX_ID|MAIL_FROM_EMAIL|GOOGLE_CLIENT_ID|GOOGLE_CLIENT_SECRET|GITHUB_CLIENT_ID|GITHUB_CLIENT_SECRET|GITHUB_TOKEN|CLOUDINARY_CLOUD_NAME|CLOUDINARY_API_KEY|CLOUDINARY_API_SECRET)=.+'
umask 077
new=$(mktemp); tmp=$(mktemp)
trap 'rm -f "$new" "$tmp"' EXIT
tr -d '\r' | grep -E "$allowed" > "$new" || { echo "No known keys received; nothing changed" >&2; exit 1; }

cp -p .env .env.bak
cp .env "$tmp"
while IFS= read -r line; do
  key=${line%%=*}
  grep -v "^$key=" "$tmp" > "$tmp.2" || true
  mv "$tmp.2" "$tmp"
  printf '%s\n' "$line" >> "$tmp"
  echo "  set $key"
done < "$new"

# SMTP takes precedence over Mailtrap, and DigitalOcean blocks outbound SMTP ports
if grep -q '^MAILTRAP_API_TOKEN=' "$new"; then
  grep -vE '^SMTP_(HOST|PORT|USER|PASS)=' "$tmp" > "$tmp.2" || true
  mv "$tmp.2" "$tmp"
  echo "  removed SMTP_* (blocked on DigitalOcean)"
fi
cat "$tmp" > .env
chmod 600 .env

[ -n "${SKIP_RESTART:-}" ] || docker compose -f docker-compose.prod.yml up -d
echo ">> Done. Previous settings are in .env.bak"
