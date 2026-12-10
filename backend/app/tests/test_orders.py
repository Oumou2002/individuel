import os
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import psycopg
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.database import connect
from app.main import app
from app.models.orders import checkout_total, previous_status
from app.routes import orders
from app.routes.auth import current_user, verify_jwt

client = TestClient(app)


def test_order_validation():
    assert str(checkout_total([(1, "X", "19.95", 2, 5)])) == "39.90"
    with pytest.raises(ValueError, match="Panier vide"):
        checkout_total([])
    with pytest.raises(ValueError, match="Stock insuffisant"):
        checkout_total([(1, "X", "19.95", 2, 1)])
    assert previous_status("shipped") == "preparing"
    assert previous_status("confirmed") is None


def test_order_authorization():
    assert client.get("/api/orders").status_code == 401
    assert client.post("/api/orders").status_code == 401
    assert client.get("/api/orders/admin").status_code == 401
    app.dependency_overrides[verify_jwt] = lambda: {"sub": "client"}
    try:
        assert client.get("/api/orders/admin").status_code == 403
        assert client.patch("/api/orders/admin/1", json={"status": "shipped"}).status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_order_manager():
    assert orders.order_manager({"realm_access": {"roles": ["order-manager"]}}) is None
    with pytest.raises(HTTPException):
        orders.order_manager({"realm_access": {"roles": ["other"]}})


def test_order_database_failure(monkeypatch):
    def fail():
        raise psycopg.OperationalError("offline")
    monkeypatch.setattr(orders, "connect", fail)
    app.dependency_overrides[current_user] = lambda: "client"
    app.dependency_overrides[verify_jwt] = lambda: {"realm_access": {"roles": ["order-manager"]}}
    try:
        assert client.get("/api/orders").status_code == 503
        assert client.post("/api/orders").status_code == 503
        assert client.get("/api/orders/admin").status_code == 503
        assert client.patch("/api/orders/admin/1", json={"status": "preparing"}).status_code == 503
        assert client.patch("/api/orders/admin/1", json={"status": "confirmed"}).status_code == 409
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def scenario():
    user = str(uuid4())
    other = str(uuid4())
    with connect() as conn, conn.cursor() as cur:
        cur.execute("INSERT INTO products(name,price,category,stock) VALUES ('Test',19.95,'Test',3) RETURNING id")
        pid = cur.fetchone()[0]
    try:
        yield user, other, pid
    finally:
        app.dependency_overrides.clear()
        with connect() as conn, conn.cursor() as cur:
            cur.execute("DELETE FROM cart_items WHERE user_sub IN (%s,%s)", (user, other))
            cur.execute("DELETE FROM order_outbox WHERE order_id IN (SELECT id FROM orders WHERE user_sub IN (%s,%s))", (user, other))
            cur.execute("DELETE FROM orders WHERE user_sub IN (%s,%s)", (user, other))
            cur.execute("DELETE FROM products WHERE id=%s", (pid,))


@pytest.mark.integration
@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="Requires PostgreSQL")
def test_checkout_history_stock_and_permissions(scenario):
    user, other, pid = scenario
    app.dependency_overrides[current_user] = lambda: user
    assert client.post("/api/orders").status_code == 409
    assert client.put(f"/api/cart/{pid}", json={"quantity": 2}).status_code == 204
    result = client.post("/api/orders")
    assert result.status_code == 201
    order = result.json()
    oid = order["id"]
    assert order["total"] == 39.9 and order["status"] == "confirmed"
    assert order["items"][0]["quantity"] == 2
    assert client.get("/api/cart").json()["items"] == []
    assert client.post("/api/orders").status_code == 409
    assert client.get("/api/orders").json() == [order]
    assert next(p for p in client.get("/internal/inventory").json() if p["id"] == pid)["stock"] == 1
    app.dependency_overrides[current_user] = lambda: other
    assert client.get("/api/orders").json() == []
    assert client.put(f"/api/cart/{pid}", json={"quantity": 2}).status_code == 409
    app.dependency_overrides[verify_jwt] = lambda: {"realm_access": {"roles": ["order-manager"]}}
    assert any(o["id"] == oid for o in client.get("/api/orders/admin").json())
    assert client.patch(f"/api/orders/admin/{oid}", json={"status": "shipped"}).status_code == 409
    for status in ("preparing", "shipped", "delivered"):
        assert client.patch(f"/api/orders/admin/{oid}", json={"status": status}).status_code == 204
    app.dependency_overrides[current_user] = lambda: user
    assert client.get("/api/orders").json()[0]["status"] == "delivered"
    with connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT status FROM order_outbox WHERE order_id=%s ORDER BY created_at", (oid,))
        assert [r[0] for r in cur.fetchall()] == ["confirmed", "preparing", "shipped", "delivered"]


@pytest.mark.integration
@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="Requires PostgreSQL")
def test_checkout_concurrent_and_stock_rollback(scenario):
    user, other, pid = scenario
    app.dependency_overrides[current_user] = lambda: other
    assert client.put(f"/api/cart/{pid}", json={"quantity": 2}).status_code == 204
    app.dependency_overrides[current_user] = lambda: user
    assert client.put(f"/api/cart/{pid}", json={"quantity": 2}).status_code == 204
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda _: client.post("/api/orders").status_code, range(2)))
    assert sorted(results) == [201, 409]
    app.dependency_overrides[current_user] = lambda: other
    assert client.post("/api/orders").status_code == 409
    assert client.get("/api/orders").json() == []
    assert client.get("/api/cart").json()["items"][0]["quantity"] == 2
