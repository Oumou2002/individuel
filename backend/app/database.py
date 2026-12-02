"""Database access shared by the API routes."""
import os
import psycopg
from fastapi import HTTPException


def connect():
    url = os.environ.get("DATABASE_URL")
    if not url:
        raise HTTPException(503, "Database not configured")
    return psycopg.connect(url, connect_timeout=3)
