#!/usr/bin/env bash
# Configure outgoing e-mail (verification codes, password reset) over SMTP.
# Default: Gmail with an App Password (https://myaccount.google.com/apppasswords).
# Run on the server:  bash /opt/alumni/deploy/set-mail.sh
# The password is typed here, hidden, and written only to /opt/alumni/.env.
set -euo pipefail
cd /opt/alumni
[ -f .env ] || { echo ".env not found in /opt/alumni; run setup-droplet.sh first" >&2; exit 1; }

read -rp "SMTP host [smtp.gmail.com]: " HOST; HOST=${HOST:-smtp.gmail.com}
read -rp "SMTP port [465]: " PORT; PORT=${PORT:-465}
read -rp "E-mail address (SMTP user): " USER_EMAIL
read -rsp "App password (hidden): " PASS; echo
PASS=$(printf '%s' "$PASS" | tr -d '[:space:]')
[ -n "$USER_EMAIL" ] && [ -n "$PASS" ] || { echo "E-mail and password are required" >&2; exit 1; }

set_var() {
  local key="$1" val="$2" tmp
  tmp=$(mktemp)
  grep -v "^$key=" .env > "$tmp" || true
  printf '%s=%s\n' "$key" "$val" >> "$tmp"
  cat "$tmp" > .env && rm -f "$tmp"
}
set_var SMTP_HOST "$HOST"
set_var SMTP_PORT "$PORT"
set_var SMTP_USER "$USER_EMAIL"
set_var SMTP_PASS "$PASS"
chmod 600 .env

docker compose -f docker-compose.prod.yml up -d
echo ">> Mail configured. Test: request a verification code on the /register page."
