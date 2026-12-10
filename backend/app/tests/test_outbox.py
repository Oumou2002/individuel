from datetime import datetime, timezone
from unittest.mock import MagicMock
from uuid import uuid4
import json

import pytest
import pika
from fastapi.testclient import TestClient

from app import outbox
from app.main import app


def test_relay(monkeypatch):
    connection = MagicMock()
    cursor = connection.__enter__.return_value.cursor.return_value.__enter__.return_value
    monkeypatch.setattr(outbox, "connect", lambda: connection)
    channel = MagicMock()
    cursor.fetchone.return_value = None
    assert outbox.relay_once(channel) is False
    channel.basic_publish.assert_not_called()
    cursor.fetchone.return_value = (uuid4(), 7, "confirmed", datetime.now(timezone.utc))
    assert outbox.relay_once(channel)
    event = json.loads(channel.basic_publish.call_args.kwargs["body"])
    assert event["order_id"] == 7 and event["status"] == "confirmed"
    assert channel.basic_publish.call_args.kwargs["mandatory"]
    assert "published_at" in cursor.execute.call_args.args[0]
    channel.basic_publish.side_effect = pika.exceptions.AMQPConnectionError()
    with pytest.raises(pika.exceptions.AMQPConnectionError):
        outbox.relay_once(channel)
    assert "SELECT" in cursor.execute.call_args.args[0]


def test_topology(monkeypatch):
    monkeypatch.setenv("RABBITMQ_USER", "lab")
    monkeypatch.setenv("RABBITMQ_PASSWORD", "test-only")
    assert outbox.broker_parameters().host == "rabbitmq"
    channel = MagicMock()
    outbox.declare(channel)
    assert channel.queue_bind.call_count == 2


def test_relay_session(monkeypatch):
    connection = MagicMock()
    monkeypatch.setattr(outbox, "broker_parameters", lambda: None)
    monkeypatch.setattr(outbox.pika, "BlockingConnection", lambda _: connection)
    monkeypatch.setattr(outbox, "relay_once", MagicMock(side_effect=[False, RuntimeError("stop")]))
    with pytest.raises(RuntimeError):
        outbox.run_session()
    connection.__enter__.return_value.process_data_events.assert_called_once_with(time_limit=1)


def test_retry(monkeypatch):
    monkeypatch.setattr(outbox, "start_http_server", MagicMock())
    monkeypatch.setattr(outbox, "run_session", MagicMock(side_effect=pika.exceptions.AMQPConnectionError()))
    monkeypatch.setattr(outbox.time, "sleep", MagicMock(side_effect=KeyboardInterrupt))
    with pytest.raises(KeyboardInterrupt):
        outbox.run()


def test_metrics():
    client = TestClient(app)
    client.get("/health")
    assert "shop_http_requests_total" in client.get("/metrics").text
