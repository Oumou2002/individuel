import psycopg
from fastapi.testclient import TestClient
from app.main import app
from app.routes import products, cart
from app.routes.auth import current_user

client = TestClient(app)


def fail_connection():
    raise psycopg.OperationalError("unavailable")


def test_catalogue_db_failure(monkeypatch):
    monkeypatch.setattr(products, "connect", fail_connection)
    assert client.get("/internal/inventory").status_code == 503


def test_cart_db_failure(monkeypatch):
    monkeypatch.setattr(cart, "connect", fail_connection)
    app.dependency_overrides[current_user] = lambda: "alice"
    try:
        assert client.get("/api/cart").status_code == 503
        assert client.put("/api/cart/1", json={"quantity": 1}).status_code == 503
        assert client.delete("/api/cart/1").status_code == 503
    finally:
        app.dependency_overrides.clear()
