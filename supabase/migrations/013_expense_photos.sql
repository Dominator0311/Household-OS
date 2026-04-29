CREATE TABLE expense_photos (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id    UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  storage_path  TEXT NOT NULL,
  photo_type    TEXT DEFAULT 'receipt',
  created_at    TIMESTAMPTZ DEFAULT now()
);
