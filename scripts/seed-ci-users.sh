#!/usr/bin/env bash
# Disposable GitHub Actions Compose environment only.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
set -a
source .env
set +a
password=$(openssl rand -hex 18)
echo "::add-mask::$password"
echo "LAB_BROWSER_PASSWORD=$password" >> "$GITHUB_ENV"
# The next Python command runs in the same step, so also supply a file through an env wrapper.
umask 077
printf '%s' "$password" > "${RUNNER_TEMP}/lab-browser-password"
kc() { docker compose exec -T keycloak /opt/keycloak/bin/kcadm.sh "$@" --config /tmp/ci-kcadm.config; }
kc config credentials --server http://localhost:8080/auth --realm master --user "$KEYCLOAK_ADMIN" --password "$KEYCLOAK_ADMIN_PASSWORD"
for username in buyer-a buyer-b manager-ci; do
  kc create users -r petite-maison -s "username=$username" -s enabled=true -s "email=$username@example.invalid" -s emailVerified=true -s firstName=Test -s lastName=CI
  kc set-password -r petite-maison --username "$username" --new-password "$password"
done
kc add-roles -r petite-maison --uusername manager-ci --rolename order-manager
docker compose exec -T keycloak rm -f /tmp/ci-kcadm.config
