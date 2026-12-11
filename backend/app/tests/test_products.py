import os
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.models.cart import quantity_available, total_price
from app.routes.auth import current_user

client = TestClient(app)


def test_health():
    assert client.get("/health").json() == {"status": "ok"}


@pytest.mark.parametrize("quantity,stock,expected", [(1, 1, True), (2, 1, False), (0, 5, False), (100, 100, False)])
def test_quantity(quantity, stock, expected):
    assert quantity_available(quantity, stock) is expected


def test_total():
    assert str(total_price([(1, "test", "19.95", 3, 10)])) == "59.85"


def test_cart_requires_token():
    assert client.get("/api/cart").status_code == 401


def test_cart_rejects_bad_token():
    assert client.get("/api/cart", headers={"Authorization": "Bearer invalid"}).status_code == 401


@pytest.mark.integration
@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="Requires PostgreSQL")
def test_catalogue_and_cart():
    products = client.get("/internal/inventory")
    assert products.status_code == 200
    product = next(p for p in products.json() if p["stock"] > 0)
    pid = product["id"]
    try:
        app.dependency_overrides[current_user] = lambda: "integration-a"
        assert client.delete(f"/api/cart/{pid}").status_code == 204
        assert client.put(f"/api/cart/{pid}", json={"quantity": 1}).status_code == 204
        assert client.get("/api/cart").json()["items"][0]["product_id"] == pid
        assert client.put(f"/api/cart/{pid}", json={"quantity": 0}).status_code == 422
        if product["stock"] < 99:
            assert client.put(f"/api/cart/{pid}", json={"quantity": product["stock"] + 1}).status_code == 409
        app.dependency_overrides[current_user] = lambda: "integration-b"
        assert client.get("/api/cart").json()["items"] == []
        assert client.delete(f"/api/cart/{pid}").status_code == 204
        app.dependency_overrides[current_user] = lambda: "integration-a"
        assert len(client.get("/api/cart").json()["items"]) == 1
        assert client.delete(f"/api/cart/{pid}").status_code == 204
        assert client.get("/api/cart").json()["items"] == []
    finally:
        app.dependency_overrides.clear()
