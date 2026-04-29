-- Habit completions: one row per habit+date, immutable (insert/delete only)
CREATE TABLE habit_completions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  habit_id       UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  completed_date DATE NOT NULL,
  created_by     UUID NOT NULL REFERENCES profiles(id),
  created_at     TIMESTAMPTZ DEFAULT now()
);

-- Prevent duplicate completions for same habit+date
CREATE UNIQUE INDEX idx_habit_comp_unique ON habit_completions(habit_id, completed_date);
CREATE INDEX idx_habit_comp_date ON habit_completions(completed_date);
CREATE INDEX idx_habit_comp_created_by ON habit_completions(created_by);
