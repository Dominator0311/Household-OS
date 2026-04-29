CREATE TABLE service_providers (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id  UUID NOT NULL REFERENCES households(id),
  name          TEXT NOT NULL,
  category      TEXT NOT NULL,
  phone         TEXT,
  description   TEXT,
  address       TEXT,
  rating        NUMERIC(2,1),
  notes         TEXT,
  icon          TEXT,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);
