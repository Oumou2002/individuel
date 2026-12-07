#!/usr/bin/env bash
set -euo pipefail
ns=petite-maison-lab
mkdir -p evidence
kubectl -n "$ns" get pods,svc,pvc,hpa -o wide | tee evidence/k8s-before.txt
kubectl -n "$ns" port-forward svc/gateway 8443:8443 > evidence/port-forward.log 2>&1 &
forward=$!
trap 'kill "$forward" 2>/dev/null || true' EXIT
bash scripts/smoke.sh kubernetes
victim=$(kubectl -n "$ns" get pods -l app=backend -o jsonpath='{.items[0].metadata.name}')
printf 'timestamp,http_status\n' > evidence/availability.csv
kubectl -n "$ns" delete pod "$victim" --wait=false | tee evidence/pod-deletion.txt
for i in $(seq 1 30); do
  code=$(curl --cacert certs/tls.crt -s -o /dev/null --connect-timeout 2 --max-time 4 -w '%{http_code}' https://localhost:8443/api/products || true)
  printf '%s,%s\n' "$(date -u +%FT%TZ)" "${code:-000}" >> evidence/availability.csv
  sleep 1
done
kubectl -n "$ns" rollout status deployment/backend --timeout=180s
kubectl -n "$ns" get pods -l app=backend -o wide | tee evidence/k8s-after.txt
if kubectl -n "$ns" get pod "$victim" >/dev/null 2>&1; then echo 'Old pod still exists'; exit 1; fi
curl --cacert certs/tls.crt -fsS https://localhost:8443/api/products >/dev/null
kubectl -n "$ns" get hpa | tee evidence/hpa-before.txt
# Verify metrics availability before the experiment, not merely the existence of the HPA.
for i in $(seq 1 30); do
  if kubectl -n "$ns" top pods -l app=backend > evidence/metrics-before.txt 2>&1; then break; fi
  sleep 5
done
kubectl -n "$ns" top pods -l app=backend | tee evidence/metrics-before.txt

keytool -importcert -noprompt -alias lab -file certs/tls.crt -keystore "$RUNNER_TEMP/jmeter-trust.p12" -storetype PKCS12 -storepass changeit
for users in 10 25 50 100; do
  (while true; do date -u +%FT%TZ; kubectl -n "$ns" get hpa backend; sleep 10; done) > "evidence/hpa-during-$users.txt" 2>&1 &
  monitor=$!
  jmeter -n -t jmeter/catalogue.jmx -Jusers="$users" -Jramp=20 -Jduration=120 -Jjmeter.save.saveservice.output_format=csv -Jjmeter.save.saveservice.print_field_names=true -Djavax.net.ssl.trustStore="$RUNNER_TEMP/jmeter-trust.p12" -Djavax.net.ssl.trustStorePassword=changeit -l "evidence/$users.jtl" -j "evidence/jmeter-$users.log" -e -o "evidence/report-$users"
  kill "$monitor" 2>/dev/null || true
  wait "$monitor" 2>/dev/null || true
  kubectl -n "$ns" get hpa | tee "evidence/hpa-$users.txt"
  kubectl -n "$ns" top pods > "evidence/metrics-$users.txt" || true
done
python scripts/summarize_load.py evidence | tee evidence/load-summary.md
