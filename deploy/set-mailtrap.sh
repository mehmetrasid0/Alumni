#!/usr/bin/env bash
# Configure outgoing e-mail through the Mailtrap Email API (HTTPS, port 443).
# Use this on DigitalOcean: droplets block outbound SMTP ports, so set-mail.sh times out.
#  1. mailtrap.io > Sending Domains: add your domain and put its DNS records at the registrar
#     (until it is verified, the demo domain demomailtrap.co sends only to your own address)
#  2. Sending Domains > Integration > API: copy the API token
# Run on the server:  bash /opt/alumni/deploy/set-mailtrap.sh
# The token is typed here, hidden, and written only to /opt/alumni/.env.
set -euo pipefail
cd "${ALUMNI_DIR:-/opt/alumni}"
[ -f .env ] || { echo ".env not found; run setup-droplet.sh first" >&2; exit 1; }

read -rp "Sender e-mail [noreply@iuybsmezunagi.com.tr]: " FROM; FROM=${FROM:-noreply@iuybsmezunagi.com.tr}
read -rsp "Mailtrap API token (hidden): " TOKEN; echo
# keep printable ASCII only and drop bracketed-paste markers ([200~ / [201~) the web console adds
TOKEN=$(printf '%s' "$TOKEN" | LC_ALL=C tr -cd '\041-\176' | sed 's/\[20[01]~//g')
[ -n "$TOKEN" ] || { echo "API token is required" >&2; exit 1; }

# set_var KEY VALUE writes KEY=VALUE; an empty VALUE removes the key
set_var() {
  local key="$1" val="$2" tmp
  tmp=$(mktemp)
  grep -v "^$key=" .env > "$tmp" || true
  if [ -n "$val" ]; then printf '%s=%s\n' "$key" "$val" >> "$tmp"; fi
  cat "$tmp" > .env
  rm -f "$tmp"
}
set_var MAILTRAP_MODE live
set_var MAILTRAP_API_TOKEN "$TOKEN"
set_var MAILTRAP_INBOX_ID ""
set_var MAIL_FROM_EMAIL "$FROM"
# SMTP would take precedence over Mailtrap and cannot connect from a droplet
for k in SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS; do set_var "$k" ""; done
chmod 600 .env

[ -n "${SKIP_RESTART:-}" ] || docker compose -f docker-compose.prod.yml up -d
echo ">> Mailtrap configured. Test: request a verification code on the /register page."
