from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health():
    """Vérifie que l'API est en ligne."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"

def test_get_products():
    """Vérifie la récupération de la liste des produits."""
    response = client.get("/api/products")
    assert response.status_code == 200
    
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0  # Vérifie qu'il y a au moins un produit

def test_product_structure():
    """Vérifie la présence des champs obligatoires sur le premier produit."""
    response = client.get("/api/products")
    data = response.json()
    
    first_product = data[0]
    assert "id" in first_product
    assert "name" in first_product
    assert "price" in first_product
    assert "category" in first_product