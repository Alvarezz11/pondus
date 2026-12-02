#!/bin/sh
# Arranca como root solo para ajustar permisos de /data y después baja a un usuario sin privilegios.
set -e
if [ "$(id -u)" = "0" ]; then
  mkdir -p "$DATA_DIR"
  chown -R node:node "$DATA_DIR"
  chmod 700 "$DATA_DIR"
  exec setpriv --reuid=node --regid=node --clear-groups --no-new-privs "$@"
fi
exec "$@"
