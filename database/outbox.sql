CREATE TABLE IF NOT EXISTS order_outbox (
    id UUID PRIMARY KEY,
    order_id BIGINT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('confirmed','preparing','shipped','delivered')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS order_outbox_pending_idx ON order_outbox(created_at) WHERE published_at IS NULL;
