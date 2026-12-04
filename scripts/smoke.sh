#!/usr/bin/env bash
set -euo pipefail
base=https://localhost:8443
request() { curl --cacert certs/tls.crt --connect-timeout 3 --max-time 10 "$@"; }
for i in $(seq 1 60); do
  if request -fsS "$base/api/products" -o catalogue.json &&
     request -fsS "$base/auth/realms/petite-maison/.well-known/openid-configuration" -o oidc.json; then
    break
  fi
  sleep 5
done
request -fsS "$base/health"
request -fsS "$base/ready"
request -fsS "$base/docs" -o swagger-test.html
request -fsS "$base/openapi.json" -o openapi-test.json
grep -q "Swagger UI" swagger-test.html
request -fsS "$base/" -o index-test.html
request -fsS "$base/api/products" -o catalogue.json
request -fsS "$base/auth/realms/petite-maison/.well-known/openid-configuration" -o oidc.json
python - <<'PY'
import json
assert len(json.load(open("catalogue.json"))) >= 1
schema = json.load(open("openapi-test.json"))
assert "/api/products" in schema["paths"]
assert "post" in schema["paths"]["/api/orders"]
assert schema["paths"]["/api/cart"]["get"]["security"]
assert schema["paths"]["/api/orders/admin"]["get"]["security"]
assert json.load(open("oidc.json"))["issuer"] == "https://localhost:8443/auth/realms/petite-maison"
PY
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/api/cart")" = 401
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/api/orders")" = 401
test "$(request -sS -X POST -o /dev/null -w '%{http_code}' "$base/api/orders")" = 401
test "$(request -sS -o /dev/null -w '%{http_code}' "$base/api/orders/admin")" = 401
echo "HTTPS, catalogue, issuer OIDC and anonymous denial verified."
