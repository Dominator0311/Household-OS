-- Fix: expenses UPDATE/DELETE policies only checked created_by without
-- verifying household membership. Add household_id check to prevent
-- cross-household modification if expense ID is guessed.

DROP POLICY IF EXISTS "expenses_update" ON expenses;
DROP POLICY IF EXISTS "expenses_delete" ON expenses;

CREATE POLICY "expenses_update" ON expenses FOR UPDATE
  USING (created_by = auth.uid()
    AND household_id IN (SELECT user_household_ids()));

CREATE POLICY "expenses_delete" ON expenses FOR DELETE
  USING (created_by = auth.uid()
    AND household_id IN (SELECT user_household_ids()));
