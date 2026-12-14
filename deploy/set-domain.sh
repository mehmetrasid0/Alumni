#!/usr/bin/env bash
# Switch the droplet from IP to a domain with automatic HTTPS.
# Run on the server AFTER the domain's A record points at this droplet:
#   bash /opt/alumni/deploy/set-domain.sh iuybsmezunagi.com.tr            (also serves www.iuybsmezunagi.com.tr)
#   bash /opt/alumni/deploy/set-domain.sh iuybsmezunagi.com.tr --no-www   (apex only)
set -euo pipefail

DOMAIN="${1:-}"
if [ -z "$DOMAIN" ] || ! printf '%s' "$DOMAIN" | grep -Eq '^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'; then
  echo "Usage: bash deploy/set-domain.sh iuybsmezunagi.com.tr [--no-www]" >&2
  exit 1
fi
DOMAIN=$(printf '%s' "$DOMAIN" | tr '[:upper:]' '[:lower:]')

cd /opt/alumni
[ -f .env ] || { echo ".env not found in /opt/alumni; run setup-droplet.sh first" >&2; exit 1; }

# DNS check: the domain must already resolve to this droplet, or Let's Encrypt will fail
MY_IP=$(curl -fsS http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address || hostname -I | awk '{print $1}')
DNS_IP=$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)
if [ "$DNS_IP" != "$MY_IP" ]; then
  echo "!! $DOMAIN resolves to '${DNS_IP:-nothing}', this droplet is $MY_IP." >&2
  echo "!! Fix the A record at your registrar and wait for DNS to update, then run this again." >&2
  exit 1
fi

SITE="$DOMAIN"
if [ "${2:-}" != "--no-www" ]; then
  WWW_IP=$(getent ahostsv4 "www.$DOMAIN" | awk 'NR==1{print $1}' || true)
  if [ "$WWW_IP" = "$MY_IP" ]; then
    SITE="$DOMAIN, www.$DOMAIN"
  else
    echo ">> www.$DOMAIN does not point here yet; serving $DOMAIN only (run again later to add www)."
  fi
fi

set_var() {
  if grep -q "^$1=" .env; then
    sed -i "s|^$1=.*|$1=$2|" .env
  else
    echo "$1=$2" >> .env
  fi
}

set_var SITE_ADDRESS "$SITE"
set_var APP_BASE_URL "https://$DOMAIN"
set_var GOOGLE_CALLBACK_URL "https://$DOMAIN/auth/google/callback"
set_var GITHUB_CALLBACK_URL "https://$DOMAIN/auth/github/callback"

docker compose -f docker-compose.prod.yml up -d
echo ">> Done. Caddy is requesting the certificate; open https://$DOMAIN/api/health in a minute."
echo ">> Update your OAuth apps' callback URLs to https://$DOMAIN/auth/google/callback and /auth/github/callback."
