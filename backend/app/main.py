import json
import logging
import time

import psycopg
from fastapi import FastAPI, HTTPException, Request

from .database import connect
from .routes.cart import router as cart_router
from .routes.orders import router as orders_router
from .routes.products import router as products_router

app = FastAPI(title="Service Commerce — La Petite Maison", version="2.0.0")
logger = logging.getLogger("uvicorn.error")
app.include_router(products_router)
app.include_router(cart_router)
app.include_router(orders_router)


@app.middleware("http")
async def request_metrics(request: Request, call_next):
    start = time.perf_counter()
    status = 500
    try:
        response = await call_next(request)
        status = response.status_code
        return response
    finally:
        route = request.scope.get("route")
        logger.info(json.dumps({"service": "commerce", "event": "http_request", "method": request.method,
                                "route": getattr(route, "path", "unmatched"),
                                "status": status,
                                "duration_ms": round((time.perf_counter()-start)*1000, 2)}))


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/ready")
def readiness():
    try:
        with connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT 1 FROM cart_items LIMIT 1")
            cur.execute("SELECT 1 FROM order_items LIMIT 1")
        return {"status": "ready"}
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc
