#!/usr/bin/env bash
# One-time setup for a fresh Ubuntu droplet ($4 / 512 MB plan, no Coolify).
# Run as root:  bash setup-droplet.sh
set -euo pipefail

# 1) 2 GB swap — 512 MB RAM is not enough to build the image without it
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
  sysctl vm.swappiness=10
  echo 'vm.swappiness=10' >> /etc/sysctl.conf
fi

# 2) Docker + compose plugin
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

# 3) Firewall: SSH + HTTP(S) only
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# 4) Code
if [ ! -d /opt/alumni ]; then
  git clone https://github.com/mehmetrasid0/Alumni.git /opt/alumni
fi

cd /opt/alumni
if [ ! -f .env ]; then
  cp deploy/.env.production.example .env
  sed -i "s/CHANGE_ME_long_random_password/$(openssl rand -hex 16)/" .env
  sed -i "s/CHANGE_ME_generate_with_openssl_rand_hex_32/$(openssl rand -hex 32)/" .env
  IP=$(curl -fsS http://169.254.169.254/metadata/v1/interfaces/public/0/ipv4/address || hostname -I | awk '{print $1}')
  sed -i "s/YOUR_DROPLET_IP/$IP/g" .env
  echo ">> .env created with random secrets. Edit it for Mailtrap/Cloudinary/OAuth keys: nano /opt/alumni/.env"
fi

docker compose -f docker-compose.prod.yml up -d --build
echo ">> Done. Open http://$(hostname -I | awk '{print $1}')/api/health"
echo ">> When your domain's A record points here:  bash /opt/alumni/deploy/set-domain.sh iuybsmezunagi.com.tr"
