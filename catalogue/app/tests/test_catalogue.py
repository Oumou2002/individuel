import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import app

INVENTORY = [
    {"id": 1, "name": "Figurine L’Orc", "price": 39.9, "stock": 12},
    {"id": 2, "name": "Blu-ray", "price": 24.9, "stock": 8},
    {"id": 99, "name": "Nouveau", "price": 5, "stock": 0},
]


@pytest.fixture
def client():
    with TestClient(app) as test:
        yield test


def mock_inventory(monkeypatch, response):
    def get(path):
        assert path == "/internal/inventory"
        if isinstance(response, Exception):
            raise response
        return response
    monkeypatch.setattr(app.state.commerce, "get", get)


def reply(status=200, payload=INVENTORY):
    return httpx.Response(status, json=payload, request=httpx.Request("GET", "http://backend/internal/inventory"))


def test_catalogue_owns_editorial_content(client, monkeypatch):
    mock_inventory(monkeypatch, reply())
    data = client.get("/api/products").json()
    assert data[0]["category"] == "Figurines"
    assert data[0]["description"] == "Figurine exclusive Evil Ed."
    assert data[0]["stock"] == 12 and data[0]["price"] == 39.9
    assert data[2]["category"] == "Autres"
    assert data[2]["stock"] == 0


def test_filters(client, monkeypatch):
    mock_inventory(monkeypatch, reply())
    assert len(client.get("/api/products", params={"q": "figurine"}).json()) == 1
    assert len(client.get("/api/products", params={"category": "Blu-ray"}).json()) == 1
    assert client.get("/api/products", params={"q": "absent"}).json() == []


@pytest.mark.parametrize("response", [reply(503), reply(payload=[{"id": 1}]), httpx.ReadTimeout("timeout")])
def test_inventory_failure(client, monkeypatch, response):
    mock_inventory(monkeypatch, response)
    assert client.get("/api/products").status_code == 503
    assert client.get("/health").json() == {"status": "ok", "service": "catalogue"}


def test_schema(client):
    assert "/api/products" in client.get("/catalogue/openapi.json").json()["paths"]
