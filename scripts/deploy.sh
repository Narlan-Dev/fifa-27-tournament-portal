#!/usr/bin/env bash
# Builds and copies the site (dist/) and the receipts service (dist-server/) to the Ubuntu server, then restarts the service.
# Extra arguments go to rsync (e.g. --dry-run, which also skips the restart).
set -euo pipefail
cd "$(dirname "$0")/.."

# Environment variables win over .env.
from_env_file() { [[ -f .env ]] && sed -n "s/^$1=//p" .env | tail -n 1; }
host="${DEPLOY_HOST:-$(from_env_file DEPLOY_HOST || true)}"
target="${DEPLOY_PATH:-$(from_env_file DEPLOY_PATH || true)}"
api_target="${API_DEPLOY_PATH:-$(from_env_file API_DEPLOY_PATH || true)}"
api_target="${api_target:-/opt/fifa-api}"

[[ -n "$host" ]] || { echo "Erro: defina DEPLOY_HOST no .env (ex.: usuario@servidor)." >&2; exit 1; }
# rsync --delete removes what is not in dist/: refuse anything that looks like a root or home folder.
[[ "$target" =~ ^/var/www/[^/]+ ]] || { echo "Erro: DEPLOY_PATH deve ser uma pasta dentro de /var/www/." >&2; exit 1; }
[[ "$api_target" =~ ^/opt/[^/]+ ]] || { echo "Erro: API_DEPLOY_PATH deve ser uma pasta dentro de /opt/." >&2; exit 1; }
[[ "$(from_env_file VITE_APP_FIREBASE_USE_EMULATOR || true)" != "true" ]] || { echo "Erro: o .env aponta para o emulador." >&2; exit 1; }

yarn test
yarn build
rsync -avz --delete --exclude '*.map' "$@" dist-server/ "$host:${api_target%/}/"
rsync -avz --delete --exclude '*.map' "$@" dist/ "$host:${target%/}/"

for argument in "$@"; do
  [[ "$argument" != "--dry-run" && "$argument" != "-n" ]] || { echo "Simulação: nada foi publicado."; exit 0; }
done
# -t lets sudo ask for the password.
ssh -t "$host" sudo systemctl restart fifa-api
echo "Publicado em $host: site em $target, serviço em $api_target"
