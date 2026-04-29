CREATE TABLE vendor_products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id   UUID NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  category    TEXT,
  price       NUMERIC(10,2) NOT NULL,
  unit        TEXT,
  icon        TEXT,
  badge       TEXT,
  description TEXT,
  is_active   BOOLEAN DEFAULT true,
  sort_order  INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now()
);
