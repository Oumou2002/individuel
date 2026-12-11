"""Internal commerce inventory contract."""
import psycopg
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..database import connect

router = APIRouter(prefix="/internal/inventory", include_in_schema=False)


class InventoryItem(BaseModel):
    id: int
    name: str
    price: float
    stock: int


@router.get("", response_model=list[InventoryItem])
def get_products():
    try:
        with connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT id, name, price, stock FROM products ORDER BY id")
            rows = cur.fetchall()
        return [InventoryItem(id=r[0], name=r[1], price=float(r[2]), stock=r[3])
                for r in rows]
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc
