#!/usr/bin/env bash
# Nightly MySQL backup for shared hosting. Add in cPanel → Cron Jobs (once a day):
#   30 2 * * * /bin/bash /home/USER/afterparty-api/scripts/backup.sh >> /home/USER/afterparty-api/storage/logs/backup.log 2>&1
# Reads DB settings from the app's .env, writes a gzipped dump to ~/backups (outside public_html),
# keeps 14 days. Download the newest file to your own machine once a week.
set -euo pipefail
APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"

env_get() { grep -E "^$1=" "$APP_DIR/.env" | tail -1 | cut -d= -f2- | sed -e 's/^"//' -e 's/"$//'; }
DB_HOST="$(env_get DB_HOST)"; DB_PORT="$(env_get DB_PORT)"; DB_NAME="$(env_get DB_DATABASE)"
DB_USER="$(env_get DB_USERNAME)"; DB_PASS="$(env_get DB_PASSWORD)"

mkdir -p "$BACKUP_DIR"; chmod 700 "$BACKUP_DIR"
STAMP="$(date +%Y-%m-%d_%H%M)"
CNF="$(mktemp)"; trap 'rm -f "$CNF"' EXIT
# Password goes in a temp options file so it never shows in the process list.
printf '[client]\nuser=%s\npassword=%s\nhost=%s\nport=%s\n' "$DB_USER" "$DB_PASS" "${DB_HOST:-localhost}" "${DB_PORT:-3306}" > "$CNF"

mysqldump --defaults-extra-file="$CNF" --single-transaction --quick --routines --no-tablespaces "$DB_NAME" | gzip > "$BACKUP_DIR/db_$STAMP.sql.gz"
# Uploaded photos: weekly (Sundays) archive of storage/app/private.
if [ "$(date +%u)" = "7" ]; then
  tar -czf "$BACKUP_DIR/files_$STAMP.tar.gz" -C "$APP_DIR/storage/app" private
fi
find "$BACKUP_DIR" -name 'db_*.sql.gz' -mtime +"$KEEP_DAYS" -delete
find "$BACKUP_DIR" -name 'files_*.tar.gz' -mtime +35 -delete
echo "$(date -Is) backup ok: db_$STAMP.sql.gz"
