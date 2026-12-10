import json
import sqlite3
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
import pika
from app import worker


@pytest.fixture
def payload(tmp_path, monkeypatch):
    monkeypatch.setenv("RECEIPTS_DB", str(tmp_path / "test.sqlite"))
    worker.initialize()
    return json.dumps(dict(event_id=str(uuid4()), order_id=7, status="confirmed",
                           occurred_at="2026-12-10T00:00:00Z", schema_version=1)).encode()


def test_ack_and_duplicate(payload):
    channel = MagicMock()
    method = SimpleNamespace(delivery_tag=1)
    worker.handle(channel, method, payload)
    worker.handle(channel, method, payload)
    assert channel.basic_ack.call_count == 2
    with worker.database() as conn:
        assert conn.execute("SELECT COUNT(*) FROM receipts").fetchone()[0] == 1


@pytest.mark.parametrize("body", [b"{}", b"[]", b"not-json",
    b'{"schema_version":1,"event_id":"bad"}'])
def test_invalid(body):
    channel = MagicMock()
    worker.handle(channel, SimpleNamespace(delivery_tag=1), body)
    channel.basic_reject.assert_called_once_with(delivery_tag=1, requeue=False)


def test_invalid_status(payload):
    event = json.loads(payload)
    event["status"] = "bad"
    with pytest.raises(ValueError):
        worker.decode(json.dumps(event))


def test_storage_failure(payload, monkeypatch):
    channel = MagicMock()
    monkeypatch.setattr(worker, "save", MagicMock(side_effect=sqlite3.OperationalError()))
    with pytest.raises(sqlite3.Error):
        worker.handle(channel, SimpleNamespace(delivery_tag=2), payload)
    channel.basic_nack.assert_called_once_with(delivery_tag=2, requeue=True)


def test_session(payload, monkeypatch):
    monkeypatch.setenv("RABBITMQ_USER", "lab")
    monkeypatch.setenv("RABBITMQ_PASSWORD", "test-only")
    connection = MagicMock()
    channel = connection.__enter__.return_value.channel.return_value
    channel.basic_get.side_effect = [(None, None, None), (SimpleNamespace(delivery_tag=1), None, payload), KeyboardInterrupt()]
    monkeypatch.setattr(worker.pika, "BlockingConnection", lambda _: connection)
    with pytest.raises(KeyboardInterrupt):
        worker.session()
    channel.basic_ack.assert_called_once_with(delivery_tag=1)


def test_run(payload, monkeypatch):
    monkeypatch.setattr(worker, "start_http_server", MagicMock())
    monkeypatch.setattr(worker, "session", MagicMock(side_effect=pika.exceptions.AMQPConnectionError()))
    monkeypatch.setattr(worker.time, "sleep", MagicMock(side_effect=KeyboardInterrupt))
    with pytest.raises(KeyboardInterrupt):
        worker.run()
