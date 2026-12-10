#!/usr/bin/env bash
# Disposable CI only, after the real checkout and manager transitions.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
mkdir -p evidence
for attempt in $(seq 1 60); do
  if docker compose exec -T notifications python -c '
import sqlite3, json
with sqlite3.connect("/data/receipts.sqlite") as db:
    rows = db.execute("SELECT status, COUNT(*) FROM receipts GROUP BY status").fetchall()
result = dict(rows)
print(json.dumps(result))
assert set(result) == {"confirmed","preparing","shipped","delivered"}
assert all(value == 1 for value in result.values())
' > evidence/notification-status.json 2>/dev/null; then break; fi
  sleep 3
done
python - <<'PY'
import json
data=json.load(open("evidence/notification-status.json"))
assert data == dict(confirmed=1,preparing=1,shipped=1,delivered=1)
PY
# Every message should be marked published after the broker has confirmed it.
test "$(docker compose exec -T db psql -U app -d petite_maison -Atc 'SELECT count(*) FROM order_outbox WHERE published_at IS NULL' | tr -d '\r')" = 0
python scripts/verify_observability.py compose > evidence/observability.json
echo "RabbitMQ recovery: four distinct real order events stored exactly once; dashboards verified."
