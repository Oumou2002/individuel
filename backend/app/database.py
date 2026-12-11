"""Bounded, process-local PostgreSQL pool; preserve commit and rollback semantics."""
import atexit
import os
from threading import Lock

from fastapi import HTTPException
from psycopg_pool import ConnectionPool

_pool = None
_pool_lock = Lock()


def get_pool():
    global _pool
    with _pool_lock:
        if _pool is None:
            url = os.environ.get("DATABASE_URL")
            if not url:
                raise HTTPException(503, "Database not configured")
            _pool = ConnectionPool(
                conninfo=url, kwargs={"connect_timeout": 3},
                min_size=1, max_size=8, timeout=3,
                max_waiting=32, max_idle=60, open=True,
            )
        return _pool


def connect():
    """Lease a connection; commit on success, roll back on exception, return to pool."""
    return get_pool().connection()


def close_pool():
    global _pool
    with _pool_lock:
        if _pool is not None:
            _pool.close()
            _pool = None


atexit.register(close_pool)


def lock_cart(cur, user: str):
    """Serialize cart mutations and checkout for the same authenticated subject."""
    cur.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))", (user,))
