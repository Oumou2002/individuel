"""Check actual scrape results and provisioned Grafana dashboard, without exposing passwords."""
import base64
import json
import sys
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def get(url, headers=None):
    with urlopen(Request(url, headers=headers or {}), timeout=5) as response:
        return json.load(response)


def wait_for(check):
    for _ in range(60):
        try:
            return check()
        except (OSError, ValueError, AssertionError, KeyError):
            time.sleep(3)
    raise RuntimeError("Observability check did not succeed")


def main():
    mode = sys.argv[1]
    prom = "http://127.0.0.1:" + ("9090" if mode == "compose" else "19090")
    grafana = "http://127.0.0.1:" + ("3000" if mode == "compose" else "13000")
    def query(expression):
        response = get(prom + "/api/v1/query?" + urlencode({"query": expression}))
        assert response["status"] == "success"
        return response["data"]["result"]
    def collect():
        targets = query("up")
        expected = {"commerce", "catalogue", "outbox", "notifications", "rabbitmq"}
        healthy = {r["metric"]["job"] for r in targets if float(r["value"][1]) == 1}
        assert expected <= healthy
        receipts = query("shop_notifications_stored")
        assert any(float(r["value"][1]) >= (4 if mode == "compose" else 1) for r in receipts)
        assert query("shop_http_requests_total")
        return {"healthy_jobs": sorted(healthy), "receipts": receipts, "metrics": "HTTP requests collected"}
    result = wait_for(collect)
    rules = wait_for(lambda: get(prom + "/api/v1/rules"))
    names = {rule["name"] for group in rules["data"]["groups"] for rule in group["rules"]}
    assert {"ShopTargetDown", "ShopHighErrorRate", "ShopHighLatency", "ShopOutboxFailures"} <= names
    result["alert_rules"] = sorted(names)
    result["grafana_health"] = wait_for(lambda: get(grafana + "/api/health"))
    if mode == "compose":
        password = next(line.split("=", 1)[1] for line in Path(".env").read_text().splitlines() if line.startswith("GRAFANA_ADMIN_PASSWORD="))
        auth = base64.b64encode(("admin:" + password).encode()).decode()
        dashboard = wait_for(lambda: get(grafana + "/api/dashboards/uid/shop-microservices", {"Authorization": "Basic " + auth}))
        assert len(dashboard["dashboard"]["panels"]) == 8
        result["dashboard"] = dashboard["dashboard"]["title"]
        result["panels"] = len(dashboard["dashboard"]["panels"])
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
