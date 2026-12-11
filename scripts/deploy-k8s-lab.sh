#!/usr/bin/env bash
# Run from repository root with kubectl pointed at the intended local cluster.
set -euo pipefail
ns=petite-maison-lab
if [ "$(kubectl config current-context)" != minikube ]; then
  echo 'Refusing to deploy outside the minikube context.' >&2
  exit 1
fi
if kubectl get namespace "$ns" >/dev/null 2>&1; then
  echo "Namespace already exists. Existing data and credentials are preserved."
  echo "Use kubectl -n $ns apply -f kubernetes/lab.yaml -f kubernetes/app.yaml for updates."
  exit 1
fi
kubectl create namespace "$ns"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
chmod 700 "$tmp"
umask 077
db_pass=$(openssl rand -hex 24)
kc_pass=$(openssl rand -hex 24)
rabbit_pass=$(openssl rand -hex 24)
grafana_pass=$(openssl rand -hex 24)
printf 'POSTGRES_DB=petite_maison\nPOSTGRES_USER=app\nPOSTGRES_PASSWORD=%s\n' "$db_pass" > "$tmp/db"
printf 'DATABASE_URL=postgresql://app:%s@db:5432/petite_maison\nOIDC_ISSUER=https://localhost:8443/auth/realms/petite-maison\nOIDC_JWKS_URL=http://keycloak:8080/auth/realms/petite-maison/protocol/openid-connect/certs\nOIDC_AUDIENCE=petite-maison-api\n' "$db_pass" > "$tmp/api"
printf 'KC_BOOTSTRAP_ADMIN_USERNAME=admin\nKC_BOOTSTRAP_ADMIN_PASSWORD=%s\n' "$kc_pass" > "$tmp/kc"
printf 'RABBITMQ_DEFAULT_USER=shop\nRABBITMQ_DEFAULT_PASS=%s\nRABBITMQ_USER=shop\nRABBITMQ_PASSWORD=%s\n' "$rabbit_pass" "$rabbit_pass" > "$tmp/rabbit"
printf 'GF_SECURITY_ADMIN_PASSWORD=%s\n' "$grafana_pass" > "$tmp/grafana"
kubectl -n "$ns" create secret generic rabbitmq-config --from-env-file="$tmp/rabbit"
kubectl -n "$ns" create secret generic grafana-config --from-env-file="$tmp/grafana"
kubectl -n "$ns" create secret generic postgres-config --from-env-file="$tmp/db"
kubectl -n "$ns" create secret generic backend-config --from-env-file="$tmp/api"
kubectl -n "$ns" create secret generic keycloak-config --from-env-file="$tmp/kc"
mkdir -p certs
if [ ! -f certs/tls.key ] || [ ! -f certs/tls.crt ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 30 -keyout certs/tls.key -out certs/tls.crt -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost"
fi
kubectl -n "$ns" create secret tls lab-tls --cert=certs/tls.crt --key=certs/tls.key
kubectl -n "$ns" create configmap db-init --from-file=01-products.sql=database/init.sql --from-file=02-cart.sql=database/cart.sql --from-file=03-orders.sql=database/orders.sql --from-file=04-outbox.sql=database/outbox.sql
kubectl -n "$ns" create configmap keycloak-realm --from-file=realm.json=keycloak/realm.json
kubectl -n "$ns" create configmap keycloak-theme --from-file=theme.properties=keycloak/themes/petite-maison/login/theme.properties --from-file=petite-maison.css=keycloak/themes/petite-maison/login/resources/css/petite-maison.css
kubectl -n "$ns" create configmap gateway-conf --from-file=default.conf=gateway/nginx.conf
kubectl -n "$ns" create configmap rabbitmq-plugins --from-file=enabled_plugins=monitoring/rabbitmq-plugins
kubectl -n "$ns" create configmap prometheus-config --from-file=prometheus.yml=monitoring/prometheus-k8s.yml --from-file=alerts.yml=monitoring/alerts.yml
kubectl -n "$ns" create configmap grafana-datasource --from-file=prometheus.yml=monitoring/grafana/provisioning/datasources/prometheus.yml
kubectl -n "$ns" create configmap grafana-provider --from-file=shop.yml=monitoring/grafana/provisioning/dashboards/shop.yml
kubectl -n "$ns" create configmap grafana-dashboard --from-file=shop.json=monitoring/grafana/dashboards/shop.json
kubectl -n "$ns" apply -f kubernetes/lab.yaml -f kubernetes/app.yaml -f kubernetes/events-monitoring.yaml
for app in db keycloak backend catalogue frontend gateway rabbitmq outbox notifications prometheus grafana; do
  kubectl -n "$ns" rollout status deployment/"$app" --timeout=300s
done
kubectl -n "$ns" get pods,svc,pvc,hpa
echo "Forward TLS: kubectl -n $ns port-forward svc/gateway 8443:8443"
