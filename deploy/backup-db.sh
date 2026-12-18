#!/bin/sh
# Nightly PostgreSQL dump of the Alumni database; keeps the last 7 days.
# Installed on the droplet as /root/backup-db.sh with this cron entry
# (/etc/cron.d/alumni-backup, 03:30 UTC = 06:30 Türkiye):
#   30 3 * * * root /root/backup-db.sh
# Restore:  gunzip -c /root/backups/alumni-YYYY-MM-DD.sql.gz | \
#   docker compose -f docker-compose.prod.yml exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
cd /opt/alumni || exit 1
mkdir -p /root/backups
docker compose -f docker-compose.prod.yml exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > /root/backups/alumni-$(date +%F).sql.gz
find /root/backups -name 'alumni-*.sql.gz' -mtime +7 -delete
