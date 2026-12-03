#!/bin/sh
# Copia de seguridad diaria de Pondus, cifrada, con retención de 14 días.
#   Manual: ./scripts/backup.sh
#   Cron:   15 4 * * * /ruta/a/pondus/scripts/backup.sh
# Variables opcionales: PONDUS_BACKUP_DIR (por defecto ~/pondus-backups) y PONDUS_BACKUP_DAYS (14).
# La copia está cifrada: para restaurarla hace falta la misma DB_ENCRYPTION_KEY.
set -eu

cd "$(dirname "$0")/.."
DEST="${PONDUS_BACKUP_DIR:-$HOME/pondus-backups}"
KEEP_DAYS="${PONDUS_BACKUP_DAYS:-14}"

umask 077
mkdir -p "$DEST"
chmod 700 "$DEST"
# Desde cron (sin terminal) todo va a un log dentro de la carpeta de copias.
[ -t 1 ] || exec >>"$DEST/backup.log" 2>&1

FILE="$DEST/pondus-$(date +%F).db"
TMP="$FILE.part"
trap 'rm -f "$TMP"' EXIT

if ! docker compose exec -T -u node pondus node src/backup.js >"$TMP"; then
  echo "$(date '+%F %T') ERROR: falló la copia (¿está arrancado el contenedor pondus?)"
  exit 1
fi
if [ ! -s "$TMP" ]; then
  echo "$(date '+%F %T') ERROR: la copia está vacía"
  exit 1
fi
if [ "$(head -c 15 "$TMP")" = "SQLite format 3" ]; then
  echo "$(date '+%F %T') ERROR: la copia NO está cifrada; no se guarda"
  exit 1
fi

chmod 600 "$TMP"
mv -f "$TMP" "$FILE"
find "$DEST" -maxdepth 1 -type f -name 'pondus-????-??-??.db' -mtime +"$((KEEP_DAYS - 1))" -delete

echo "$(date '+%F %T') OK $(basename "$FILE") ($(du -h "$FILE" | cut -f1)) · copias guardadas: $(find "$DEST" -maxdepth 1 -name 'pondus-????-??-??.db' | wc -l)"
