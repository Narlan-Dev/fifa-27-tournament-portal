#!/usr/bin/env bash
# Run on the Ubuntu server, from the project's clone: updates it, builds and restarts the receipts service.
set -euo pipefail

# Everything inside main: git pull may rewrite this file while bash is still reading it.
main() {
  cd "$(dirname "$0")/.."
  export PATH="/opt/node24/bin:$PATH"

  [[ -f .env ]] || { echo "Erro: crie o .env (veja env.example)." >&2; exit 1; }
  ! grep -q '^VITE_APP_FIREBASE_USE_EMULATOR=true' .env || { echo "Erro: o .env aponta para o emulador." >&2; exit 1; }

  grep -q '^SIGNUP_SERVICE_PASSWORD=.' .env || { echo "Erro: falta SIGNUP_SERVICE_* no .env (yarn firebase:set-service)." >&2; exit 1; }

  git pull --ff-only
  corepack yarn install --immutable
  corepack yarn build
  sudo systemctl restart fifa-api
  sleep 2
  # A service that dies on start still "restarts" successfully.
  curl -fsS http://127.0.0.1:8787/health >/dev/null || { echo "Erro: o serviço não respondeu. Veja: journalctl -u fifa-api -n 30" >&2; exit 1; }
  echo "Publicado."
}

main
