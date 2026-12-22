#!/usr/bin/env bash
set -eu
[ "${CODESPACES:-}" = true ] || exit 0
mkdir -p storage
if curl -fsS http://127.0.0.1:3000/health >/dev/null 2>&1; then exit 0; fi
export PORT=3000 BIND_HOST=127.0.0.1 NEX_PRIVATE_CODESPACE=yes
export BASE_URL="https://${CODESPACE_NAME}-3000.${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}"
nohup node server.mjs >storage/server.log 2>&1 </dev/null &
for i in {1..20}; do
  sleep .3
  if curl -fsS http://127.0.0.1:3000/health >/dev/null; then
    echo "$BASE_URL"
    exit 0
  fi
done
cat storage/server.log
exit 1
