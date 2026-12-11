from fastapi.testclient import TestClient
from app.main import app


def test_metrics():
    with TestClient(app) as client:
        client.get("/health")
        assert "shop_http_requests_total" in client.get("/metrics").text
