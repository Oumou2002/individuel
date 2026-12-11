from unittest.mock import MagicMock

import os
import pytest
from fastapi import HTTPException

from app import database


def test_pool_is_shared_and_bounded(monkeypatch):
    monkeypatch.setattr(database, "_pool", None)
    monkeypatch.setenv("DATABASE_URL", "postgresql://test:test@localhost/lab")
    factory = MagicMock()
    monkeypatch.setattr(database, "ConnectionPool", factory)
    first = database.get_pool()
    assert database.get_pool() is first
    factory.assert_called_once()
    assert factory.call_args.kwargs["max_size"] == 8
    assert factory.call_args.kwargs["timeout"] == 3
    assert database.connect() is first.connection.return_value
    database.close_pool()
    first.close.assert_called_once()
    assert database._pool is None
    database.close_pool()


def test_missing_configuration(monkeypatch):
    monkeypatch.setattr(database, "_pool", None)
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with pytest.raises(HTTPException) as error:
        database.get_pool()
    assert error.value.status_code == 503


@pytest.mark.integration
@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="Requires PostgreSQL")
def test_pool_transaction_reuse():
    with database.connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT pg_backend_pid()")
        assert cur.fetchone()[0] > 0
    with pytest.raises(RuntimeError):
        with database.connect() as conn, conn.cursor() as cur:
            cur.execute("CREATE TEMP TABLE pool_rollback_probe(id integer)")
            raise RuntimeError("force rollback")
    with database.connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT to_regclass('pg_temp.pool_rollback_probe')")
        assert cur.fetchone()[0] is None
