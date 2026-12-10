"""Durable, idempotent simulated notification receipts; no actual email is sent."""
import json
import logging
import os
import sqlite3
import time
from pathlib import Path
from uuid import UUID

import pika
from prometheus_client import Counter, Gauge, start_http_server

logger = logging.getLogger(__name__)
STORED = Gauge("shop_notifications_stored", "Unique notifications stored")
REJECTED = Counter("shop_notifications_rejected", "Invalid notifications rejected")
QUEUE = "notifications.orders"
STATUSES = {"confirmed", "preparing", "shipped", "delivered"}


def database():
    path = Path(os.environ.get("RECEIPTS_DB", "/data/receipts.sqlite"))
    return sqlite3.connect(path, timeout=5)


def initialize():
    with database() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS receipts (
            event_id TEXT PRIMARY KEY, order_id INTEGER NOT NULL,
            status TEXT NOT NULL, occurred_at TEXT NOT NULL)""")
        STORED.set(conn.execute("SELECT COUNT(*) FROM receipts").fetchone()[0])


def decode(body):
    event = json.loads(body)
    if not isinstance(event, dict) or event.get("schema_version") != 1:
        raise ValueError("Invalid version")
    event_id = str(UUID(event["event_id"]))
    order_id = event["order_id"]
    status = event["status"]
    occurred = event["occurred_at"]
    if type(order_id) is not int or order_id < 1 or status not in STATUSES or not isinstance(occurred, str):
        raise ValueError("Invalid event")
    return event_id, order_id, status, occurred


def save(event):
    with database() as conn:
        conn.execute("INSERT OR IGNORE INTO receipts VALUES (?,?,?,?)", event)
        count = conn.execute("SELECT COUNT(*) FROM receipts").fetchone()[0]
    STORED.set(count)


def handle(channel, method, body):
    try:
        event = decode(body)
    except (ValueError, KeyError, TypeError):
        REJECTED.inc()
        channel.basic_reject(delivery_tag=method.delivery_tag, requeue=False)
        return
    try:
        save(event)
    except sqlite3.Error:
        channel.basic_nack(delivery_tag=method.delivery_tag, requeue=True)
        raise
    channel.basic_ack(delivery_tag=method.delivery_tag)


def session():
    parameters = pika.ConnectionParameters(
        host=os.environ.get("RABBITMQ_HOST", "rabbitmq"),
        credentials=pika.PlainCredentials(os.environ["RABBITMQ_USER"], os.environ["RABBITMQ_PASSWORD"]),
        heartbeat=30, socket_timeout=5, blocked_connection_timeout=5)
    with pika.BlockingConnection(parameters) as connection:
        channel = connection.channel()
        # Relay declares topology; reconnect until it is available.
        channel.queue_declare(queue=QUEUE, passive=True)
        channel.basic_qos(prefetch_count=1)
        while True:
            method, _, body = channel.basic_get(QUEUE, auto_ack=False)
            if method is None:
                connection.process_data_events(time_limit=0.5)
            else:
                handle(channel, method, body)


def run():
    logging.basicConfig(level=logging.INFO)
    initialize()
    start_http_server(9100)
    while True:
        try:
            session()
        except (pika.exceptions.AMQPError, OSError, sqlite3.Error) as exc:
            logger.warning("Notification retry: %s", type(exc).__name__)
            time.sleep(3)


if __name__ == "__main__":
    run()
