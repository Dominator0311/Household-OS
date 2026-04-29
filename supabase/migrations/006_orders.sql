CREATE TABLE orders (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id      UUID NOT NULL REFERENCES households(id),
  vendor_id         UUID NOT NULL REFERENCES vendors(id),
  vendor_name       TEXT NOT NULL,
  placed_by         UUID NOT NULL REFERENCES profiles(id),
  status            TEXT NOT NULL DEFAULT 'submitted',
  status_updated_at TIMESTAMPTZ DEFAULT now(),
  total_amount      NUMERIC(10,2),
  delivery_notes    TEXT,
  idempotency_key   TEXT UNIQUE,
  placed_at         TIMESTAMPTZ DEFAULT now(),
  updated_at        TIMESTAMPTZ DEFAULT now()
);
