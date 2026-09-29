import os
import psycopg
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/products", tags=["products"])
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://app:change_me@localhost:5432/petite_maison"
)

class Product(BaseModel):
    id: int
    name: str
    description: str | None
    price: float
    category: str
    image_url: str | None
    stock: int

@router.get("", response_model=list[Product])
def get_products():
    try:
        with psycopg.connect(DATABASE_URL) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT id, name, description, price, category, image_url, stock "
                    "FROM products ORDER BY id"
                )
                rows = cur.fetchall()
        return [
            Product(id=r[0], name=r[1], description=r[2], price=float(r[3]),
                    category=r[4], image_url=r[5], stock=r[6])
            for r in rows
        ]
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
