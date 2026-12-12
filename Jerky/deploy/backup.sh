#!/bin/bash
# Dumps the database and the private uploads into storage/backups and keeps the last 14 of each.
# Used before every migration (remote-update.sh) and once a day by jerky-backup.timer.
set -euo pipefail

app=/usr/src/Jerky_web/Jerky_APP/Jerky
cd "$app"
backups="$app/storage/backups"
mkdir -p "$backups"
umask 077

set -a
# shellcheck disable=SC1091
. ./.env
set +a

if ! command -v mysqldump >/dev/null 2>&1; then
  echo "mysqldump is not installed: no database backup was made."
  exit 0
fi

stamp=$(date -u +%Y%m%d-%H%M%S)
reason="${1:-daily}"

MYSQL_PWD="$DATABASE_PASSWORD" mysqldump \
  --host="${DATABASE_HOST:-127.0.0.1}" --port="${DATABASE_PORT:-3306}" --user="$DATABASE_USER" \
  --single-transaction --routines --no-tablespaces "$DATABASE_NAME" \
  | gzip > "$backups/db-$stamp-$reason.sql.gz"

if [ -d storage/uploads ]; then
  tar -czf "$backups/uploads-$stamp-$reason.tar.gz" -C storage uploads
fi

ls -1t "$backups"/db-*.sql.gz 2>/dev/null | tail -n +15 | xargs -r rm -f
ls -1t "$backups"/uploads-*.tar.gz 2>/dev/null | tail -n +15 | xargs -r rm -f

echo "Backup written: $backups/db-$stamp-$reason.sql.gz"
