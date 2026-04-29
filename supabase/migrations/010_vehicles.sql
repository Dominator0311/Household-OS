CREATE TABLE vehicles (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id  UUID NOT NULL REFERENCES households(id),
  name          TEXT NOT NULL,
  registration  TEXT,
  vehicle_type  TEXT,
  fuel_type     TEXT,
  icon          TEXT DEFAULT '🚗',
  created_at    TIMESTAMPTZ DEFAULT now()
);
