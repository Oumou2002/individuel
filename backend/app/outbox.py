"""Transactional outbox; RabbitMQ delivery is at least once."""
import json
import logging
import os
import time
from uuid import uuid4

import pika
import psycopg
from prometheus_client import Counter, start_http_server

from .database import connect

logger = logging.getLogger(__name__)
PUBLISHED = Counter("shop_events_published", "Confirmed order events published")
FAILURES = Counter("shop_outbox_failures", "Failed relay attempts")
EXCHANGE = "shop.orders"
QUEUE = "notifications.orders"


def enqueue(cur, order_id, status):
    cur.execute("INSERT INTO order_outbox(id,order_id,status) VALUES (%s,%s,%s)",
                (uuid4(), order_id, status))


def broker_parameters():
    return pika.ConnectionParameters(
        host=os.environ.get("RABBITMQ_HOST", "rabbitmq"),
        credentials=pika.PlainCredentials(os.environ["RABBITMQ_USER"], os.environ["RABBITMQ_PASSWORD"]),
        heartbeat=30, blocked_connection_timeout=5, socket_timeout=5,
        connection_attempts=1)


def declare(channel):
    channel.exchange_declare(exchange=EXCHANGE, exchange_type="topic", durable=True)
    channel.exchange_declare(exchange="shop.dead", exchange_type="fanout", durable=True)
    channel.queue_declare(queue="notifications.dead", durable=True)
    channel.queue_bind(exchange="shop.dead", queue="notifications.dead")
    channel.queue_declare(queue=QUEUE, durable=True, arguments={"x-dead-letter-exchange": "shop.dead"})
    channel.queue_bind(exchange=EXCHANGE, queue=QUEUE, routing_key="order.*")


def relay_once(channel):
    with connect() as conn, conn.cursor() as cur:
        cur.execute("""SELECT id,order_id,status,created_at FROM order_outbox
                       WHERE published_at IS NULL ORDER BY created_at,id
                       LIMIT 1 FOR UPDATE SKIP LOCKED""")
        row = cur.fetchone()
        if row is None:
            return False
        event_id, order_id, status, created = row
        body = json.dumps({"event_id": str(event_id), "order_id": order_id,
                           "status": status, "occurred_at": created.isoformat(),
                           "schema_version": 1})
        channel.basic_publish(exchange=EXCHANGE, routing_key="order." + status,
                              body=body, mandatory=True,
                              properties=pika.BasicProperties(delivery_mode=2,
                                                              content_type="application/json",
                                                              message_id=str(event_id)))
        cur.execute("UPDATE order_outbox SET published_at=now() WHERE id=%s", (event_id,))
    PUBLISHED.inc()
    return True


def run_session():
    with pika.BlockingConnection(broker_parameters()) as connection:
        channel = connection.channel()
        declare(channel)
        channel.confirm_delivery()
        while True:
            if not relay_once(channel):
                connection.process_data_events(time_limit=1)


def run():
    logging.basicConfig(level=logging.INFO)
    start_http_server(9100)
    while True:
        try:
            run_session()
        except (pika.exceptions.AMQPError, psycopg.Error, OSError) as exc:
            # Do not log credentials or payload; pending events remain in PostgreSQL.
            FAILURES.inc()
            logger.warning("Relay retry: %s", type(exc).__name__)
            time.sleep(3)


if __name__ == "__main__":
    run()
