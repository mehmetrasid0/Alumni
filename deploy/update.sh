#!/usr/bin/env bash
# Pull latest code from GitHub and redeploy (plain droplet path)
set -euo pipefail
cd /opt/alumni
git pull
docker compose -f docker-compose.prod.yml up -d --build
docker image prune -f
