"""Checkout and order history; all price and stock decisions are server-side."""
import psycopg
from fastapi import APIRouter, Depends, HTTPException, Response

from ..database import connect, lock_cart
from ..outbox import enqueue
from ..models.orders import Order, StatusUpdate, checkout_total, previous_status
from .auth import current_user, verify_jwt

router = APIRouter(prefix="/api/orders", tags=["orders"])


def order_manager(payload: dict = Depends(verify_jwt)):
    if "order-manager" not in payload.get("realm_access", {}).get("roles", []):
        raise HTTPException(403, "Rôle gestionnaire requis")


def read_orders(cur, user, all_orders=False):
    cur.execute(
        """SELECT o.id, o.created_at, o.status, o.total,
           jsonb_agg(jsonb_build_object('product_id', i.product_id, 'name', i.name,
           'price', i.price, 'quantity', i.quantity) ORDER BY i.product_id)
           FROM orders o JOIN order_items i ON i.order_id=o.id
           WHERE o.user_sub=%s OR %s
           GROUP BY o.id ORDER BY o.id DESC LIMIT 100""",
        (user, all_orders)
    )
    return [Order(id=r[0], created_at=r[1], status=r[2], total=r[3], items=r[4])
            for r in cur.fetchall()]


@router.get("", response_model=list[Order])
def history(user: str = Depends(current_user)):
    try:
        with connect() as conn, conn.cursor() as cur:
            return read_orders(cur, user)
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc


@router.post("", status_code=201, response_model=Order)
def checkout(user: str = Depends(current_user)):
    try:
        with connect() as conn, conn.cursor() as cur:
            lock_cart(cur, user)
            cur.execute(
                """SELECT p.id, p.name, p.price, c.quantity, p.stock
                   FROM cart_items c JOIN products p ON p.id=c.product_id
                   WHERE c.user_sub=%s ORDER BY p.id FOR UPDATE OF p""", (user,)
            )
            rows = cur.fetchall()
            try:
                total = checkout_total(rows)
            except ValueError as exc:
                raise HTTPException(409, str(exc)) from exc
            cur.execute("INSERT INTO orders(user_sub,total) VALUES (%s,%s) "
                        "RETURNING id,created_at,status", (user, total))
            order_id, created, status = cur.fetchone()
            for pid, name, price, quantity, _ in rows:
                cur.execute("INSERT INTO order_items(order_id,product_id,name,price,quantity) "
                            "VALUES (%s,%s,%s,%s,%s)", (order_id, pid, name, price, quantity))
                cur.execute("UPDATE products SET stock=stock-%s WHERE id=%s", (quantity, pid))
            cur.execute("DELETE FROM cart_items WHERE user_sub=%s", (user,))
            enqueue(cur, order_id, status)
            return Order(id=order_id, created_at=created, status=status, total=total,
                         items=[dict(product_id=r[0], name=r[1], price=r[2], quantity=r[3])
                                for r in rows])
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc


@router.get("/admin", response_model=list[Order], dependencies=[Depends(order_manager)])
def admin_history():
    try:
        with connect() as conn, conn.cursor() as cur:
            return read_orders(cur, "", True)
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc


@router.patch("/admin/{order_id}", status_code=204, dependencies=[Depends(order_manager)])
def update_status(order_id: int, body: StatusUpdate):
    previous = previous_status(body.status)
    if previous is None:
        raise HTTPException(409, "Transition de statut interdite")
    try:
        with connect() as conn, conn.cursor() as cur:
            cur.execute("UPDATE orders SET status=%s WHERE id=%s AND status=%s RETURNING id",
                        (body.status, order_id, previous))
            if cur.fetchone() is None:
                raise HTTPException(409, "Commande absente ou transition interdite")
            enqueue(cur, order_id, body.status)
        return Response(status_code=204)
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc
