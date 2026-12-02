"""Database access shared by the API routes."""
import os
import psycopg
from fastapi import HTTPException


def connect():
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise HTTPException(503, "Database not configured")
    return psycopg.connect(url, connect_timeout=3)


def lock_cart(cur, user: str):
    """Serialize cart mutations and checkout for the same authenticated subject."""
    cur.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))", (user,))
