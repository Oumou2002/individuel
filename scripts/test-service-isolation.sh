#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
base=https://localhost:8443
request() { curl --cacert certs/tls.crt --connect-timeout 3 --max-time 10 "$@"; }
trap 'docker compose start catalogue >/dev/null' EXIT
docker compose stop catalogue
code=$(request -sS -o /dev/null -w '%{http_code}' "$base/api/products" || true)
case "$code" in 000|502|503|504) ;; *) echo "Unexpected status $code"; exit 1 ;; esac
request -fsS "$base/health"
request -fsS "$base/ready"
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/api/orders")" = 401
docker compose start catalogue
docker compose restart gateway
bash scripts/smoke.sh compose
echo 'Catalogue failure isolated from commerce; catalogue recovered.'
