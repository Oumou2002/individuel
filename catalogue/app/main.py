"""Catalogue owns editorial content; commerce owns prices, stock and transactions."""
import os
from contextlib import asynccontextmanager
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, TypeAdapter, ValidationError


class Editorial(BaseModel):
    description: str | None = None
    category: str = "Autres"
    image_url: str | None = None


class InventoryItem(BaseModel):
    id: int
    name: str
    price: float
    stock: int


class Product(InventoryItem, Editorial):
    pass


inventory_schema = TypeAdapter(list[InventoryItem])
editorial_schema = TypeAdapter(dict[str, Editorial])


@asynccontextmanager
async def lifespan(app: FastAPI):
    path = Path(__file__).with_name("editorial.json")
    app.state.editorial = editorial_schema.validate_json(path.read_text(encoding="utf-8"))
    with httpx.Client(
        base_url=os.getenv("COMMERCE_URL", "http://backend:8000"),
        timeout=httpx.Timeout(3.0, connect=1.0),
        limits=httpx.Limits(max_connections=40, max_keepalive_connections=20),
        trust_env=False,
    ) as client:
        app.state.commerce = client
        yield


app = FastAPI(title="Service Catalogue — La Petite Maison", version="2.0.0",
              lifespan=lifespan, docs_url="/catalogue/docs",
              openapi_url="/catalogue/openapi.json", redoc_url=None)


@app.get("/health")
def health():
    return {"status": "ok", "service": "catalogue"}


@app.get("/api/products", response_model=list[Product])
def products(request: Request, q: str = "", category: str = ""):
    try:
        response = request.app.state.commerce.get("/internal/inventory")
        response.raise_for_status()
        inventory = inventory_schema.validate_python(response.json())
    except (httpx.HTTPError, ValidationError, ValueError) as exc:
        raise HTTPException(503, "Inventaire temporairement indisponible") from exc
    result = []
    term = q.casefold().strip()
    for item in inventory:
        editorial = request.app.state.editorial.get(str(item.id), Editorial())
        product = Product(**item.model_dump(), **editorial.model_dump())
        if category and product.category != category:
            continue
        if term and term not in (product.name + " " + (product.description or "")).casefold():
            continue
        result.append(product)
    return result
