#!/usr/bin/env bash
set -euo pipefail
base=https://localhost:8443
mode=${1:-compose}
case "$mode" in compose|kubernetes) ;; *) echo "Usage: $0 [compose|kubernetes]" >&2; exit 2 ;; esac
request() { curl --cacert certs/tls.crt --connect-timeout 3 --max-time 10 "$@"; }
ready=false
for i in $(seq 1 60); do
  if request -fsS "$base/api/products" -o catalogue.json &&
     request -fsS "$base/auth/realms/petite-maison/.well-known/openid-configuration" -o oidc.json; then
    ready=true
    break
  fi
  sleep 5
done
if [ "$ready" != true ]; then echo "Gateway or OIDC unavailable" >&2; exit 1; fi
request -fsS "$base/health"
request -fsS "$base/catalogue/health" -o catalogue-health.json
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/internal/inventory")" = 404
request -fsS "$base/" -o index-test.html
request -fsS "$base/api/products" -o catalogue.json
request -fsS "$base/auth/realms/petite-maison/.well-known/openid-configuration" -o oidc.json
if [ "$mode" = compose ]; then
  request -fsS "$base/ready" -o ready-test.json
  request -fsS "$base/docs" -o swagger-test.html
  request -fsS "$base/openapi.json" -o openapi-test.json
  grep -q "Swagger UI" swagger-test.html
  request -fsS "$base/catalogue/docs" -o catalogue-docs.html
  grep -q "Swagger UI" catalogue-docs.html
  request -fsS "$base/catalogue/openapi.json" -o catalogue-openapi.json
  python - <<'PY'
import json
assert json.load(open("ready-test.json"))["status"] == "ready"
schema = json.load(open("openapi-test.json"))
assert "/internal/inventory" not in schema["paths"]
assert "/api/products" in json.load(open("catalogue-openapi.json"))["paths"]
assert json.load(open("catalogue-health.json"))["service"] == "catalogue"
assert "post" in schema["paths"]["/api/orders"]
assert schema["paths"]["/api/cart"]["get"]["security"]
assert schema["paths"]["/api/orders/admin"]["get"]["security"]
PY
else
  # The cluster intentionally does not expose local documentation or readiness.
  request -fsS "$base/docs" -o no-docs-test.html
  if grep -q "Swagger UI" no-docs-test.html; then echo "Unexpected Swagger exposure" >&2; exit 1; fi
  request -fsS "$base/openapi.json" -o no-schema-test.html
  python - <<'PY'
import json
try:
    schema = json.load(open("no-schema-test.html"))
except json.JSONDecodeError:
    pass
else:
    assert not isinstance(schema, dict) or "openapi" not in schema
PY
fi
python - <<'PY'
import json
assert len(json.load(open("catalogue.json"))) >= 1
assert json.load(open("oidc.json"))["issuer"] == "https://localhost:8443/auth/realms/petite-maison"
PY
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/api/cart")" = 401
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/api/orders")" = 401
test "$(request -sS -X POST -o /dev/null -w '%{http_code}' "$base/api/orders")" = 401
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/api/orders/admin")" = 401
echo "HTTPS, catalogue, issuer OIDC and anonymous denial verified ($mode)."
