#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
ns=petite-maison-lab
mkdir -p evidence
# A synthetic laboratory event exercises the real DB-outbox-AMQP-receipt chain.
kubectl -n "$ns" exec deployment/outbox -- python -c '
from app.database import connect
from app.outbox import enqueue
with connect() as conn, conn.cursor() as cur:
    enqueue(cur, 999999, "confirmed")
'
for i in $(seq 1 60); do
  if kubectl -n "$ns" exec deployment/notifications -- python -c '
import sqlite3
with sqlite3.connect("/data/receipts.sqlite") as db:
    assert db.execute("SELECT COUNT(*) FROM receipts WHERE order_id=999999 AND status=?", ("confirmed",)).fetchone()[0] == 1
' >/dev/null 2>&1; then break; fi
  sleep 3
done
kubectl -n "$ns" exec deployment/notifications -- python -c '
import sqlite3
with sqlite3.connect("/data/receipts.sqlite") as db:
    assert db.execute("SELECT COUNT(*) FROM receipts WHERE order_id=999999").fetchone()[0] == 1
'
kubectl -n "$ns" port-forward svc/prometheus 19090:9090 > evidence/prometheus-forward.log 2>&1 &
p=$!
kubectl -n "$ns" port-forward svc/grafana 13000:3000 > evidence/grafana-forward.log 2>&1 &
g=$!
trap 'kill "$p" "$g" 2>/dev/null || true' EXIT
python scripts/verify_observability.py kubernetes > evidence/observability.json
kubectl -n "$ns" get pods,svc,pvc,hpa -o wide > evidence/events-monitoring.txt
