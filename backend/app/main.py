import json
import logging
import time

import psycopg
from fastapi import FastAPI, HTTPException, Request, Response
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

from .database import connect
from .routes.cart import router as cart_router
from .routes.orders import router as orders_router
from .routes.products import router as products_router

app = FastAPI(title="Service Commerce — La Petite Maison", version="2.0.0")
logger = logging.getLogger("uvicorn.error")
REQUESTS = Counter("shop_http_requests", "HTTP requests", ["method", "route", "status"])
LATENCY = Histogram("shop_http_duration_seconds", "HTTP request latency", ["route"])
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
        route_name = getattr(route, "path", "unmatched")
        if route_name != "/metrics":
            REQUESTS.labels(request.method, route_name, str(status)).inc()
            LATENCY.labels(route_name).observe(time.perf_counter() - start)
        if route_name != "/metrics":
            logger.info(json.dumps({"service": "commerce", "event": "http_request", "method": request.method,
                                "route": getattr(route, "path", "unmatched"),
                                "status": status,
                                "duration_ms": round((time.perf_counter()-start)*1000, 2)}))


@app.get("/metrics", include_in_schema=False)
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/ready")
def readiness():
    try:
        with connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT 1 FROM cart_items LIMIT 1")
            cur.execute("SELECT 1 FROM order_items LIMIT 1")
            cur.execute("SELECT 1 FROM order_outbox LIMIT 1")
        return {"status": "ready"}
    except psycopg.Error as exc:
        raise HTTPException(503, "Database unavailable") from exc
