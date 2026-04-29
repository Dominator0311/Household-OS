-- Habits table: creator-private in v1
CREATE TABLE habits (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id  UUID NOT NULL REFERENCES households(id),
  created_by    UUID NOT NULL REFERENCES profiles(id),
  name          TEXT NOT NULL,
  sort_order    SMALLINT NOT NULL DEFAULT 0,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE habits ADD CONSTRAINT chk_habit_name
  CHECK (char_length(trim(name)) > 0 AND char_length(name) <= 100);

CREATE INDEX idx_habits_created_by ON habits(created_by);
CREATE INDEX idx_habits_household ON habits(household_id);

CREATE TRIGGER trg_habits_updated BEFORE UPDATE ON habits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
