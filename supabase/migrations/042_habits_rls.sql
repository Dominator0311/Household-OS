-- Habits: creator-private in v1
-- household_id is stored for future household-sharing but is not
-- used in select/update/delete policies yet.
ALTER TABLE habits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "habits_select" ON habits FOR SELECT
  USING (created_by = (SELECT auth.uid()));

CREATE POLICY "habits_insert" ON habits FOR INSERT
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND household_id IN (SELECT user_household_ids())
  );

CREATE POLICY "habits_update" ON habits FOR UPDATE
  USING (created_by = (SELECT auth.uid()));

CREATE POLICY "habits_delete" ON habits FOR DELETE
  USING (created_by = (SELECT auth.uid()));

-- Habit completions: creator-private with parent ownership check
ALTER TABLE habit_completions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "hc_select" ON habit_completions FOR SELECT
  USING (created_by = (SELECT auth.uid()));

CREATE POLICY "hc_insert" ON habit_completions FOR INSERT
  WITH CHECK (
    created_by = (SELECT auth.uid())
    AND habit_id IN (
      SELECT id FROM habits WHERE created_by = (SELECT auth.uid())
    )
  );

CREATE POLICY "hc_delete" ON habit_completions FOR DELETE
  USING (
    created_by = (SELECT auth.uid())
    AND habit_id IN (
      SELECT id FROM habits WHERE created_by = (SELECT auth.uid())
    )
  );
