from datetime import datetime
from typing import Literal

from pydantic import BaseModel

from .cart import quantity_available, total_price

Status = Literal["confirmed", "preparing", "shipped", "delivered"]
NEXT_STATUS = {"confirmed": "preparing", "preparing": "shipped", "shipped": "delivered"}


class OrderItem(BaseModel):
    product_id: int
    name: str
    price: float
    quantity: int


class Order(BaseModel):
    id: int
    created_at: datetime
    status: Status
    total: float
    items: list[OrderItem]


class StatusUpdate(BaseModel):
    status: Status


def checkout_total(rows):
    if not rows:
        raise ValueError("Panier vide")
    if any(not quantity_available(row[3], row[4]) for row in rows):
        raise ValueError("Stock insuffisant : actualisez votre panier")
    return total_price(rows)


def previous_status(target: str):
    return next((source for source, status in NEXT_STATUS.items() if status == target), None)
