from decimal import Decimal
from pydantic import BaseModel, Field


class CartQuantity(BaseModel):
    quantity: int = Field(strict=True, ge=1, le=99)


class CartItem(BaseModel):
    product_id: int
    name: str
    price: float
    quantity: int
    stock: int


class Cart(BaseModel):
    items: list[CartItem]
    total: float


def total_price(rows):
    """Use decimal arithmetic for the server-side calculation."""
    return sum((Decimal(str(r[2])) * r[3] for r in rows), Decimal("0.00"))


def quantity_available(quantity: int, stock: int) -> bool:
    return 1 <= quantity <= min(stock, 99)
