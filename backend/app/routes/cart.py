"""A persisted shopping cart scoped exclusively to the authenticated subject."""
import psycopg
from fastapi import APIRouter, Depends, HTTPException, Response

from ..database import connect, lock_cart
from ..models.cart import Cart, CartItem, CartQuantity, quantity_available, total_price
from .auth import current_user

router = APIRouter(prefix="/api/cart", tags=["cart"])


@router.get("", response_model=Cart)
def get_cart(user: str = Depends(current_user)):
    try:
        with connect() as conn, conn.cursor() as cur:
            cur.execute(
                "SELECT p.id, p.name, p.price, c.quantity, p.stock "
                "FROM cart_items c JOIN products p ON p.id=c.product_id "
                "WHERE c.user_sub=%s ORDER BY p.id", (user,)
            )
            rows = cur.fetchall()
        return Cart(items=[CartItem(product_id=r[0], name=r[1], price=float(r[2]),
                                    quantity=r[3], stock=r[4]) for r in rows],
                    total=float(total_price(rows)))
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc


@router.put("/{product_id}", status_code=204)
def set_quantity(product_id: int, body: CartQuantity, user: str = Depends(current_user)):
    try:
        with connect() as conn, conn.cursor() as cur:
            lock_cart(cur, user)
            cur.execute("SELECT stock FROM products WHERE id=%s FOR SHARE", (product_id,))
            row = cur.fetchone()
            if row is None:
                raise HTTPException(404, "Produit introuvable")
            if not quantity_available(body.quantity, row[0]):
                raise HTTPException(409, "Stock insuffisant")
            cur.execute(
                "INSERT INTO cart_items(user_sub, product_id, quantity) VALUES (%s,%s,%s) "
                "ON CONFLICT(user_sub, product_id) DO UPDATE SET quantity=EXCLUDED.quantity",
                (user, product_id, body.quantity)
            )
        return Response(status_code=204)
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc


@router.delete("/{product_id}", status_code=204)
def remove_item(product_id: int, user: str = Depends(current_user)):
    try:
        with connect() as conn, conn.cursor() as cur:
            lock_cart(cur, user)
            cur.execute("DELETE FROM cart_items WHERE user_sub=%s AND product_id=%s",
                        (user, product_id))
        return Response(status_code=204)
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc
