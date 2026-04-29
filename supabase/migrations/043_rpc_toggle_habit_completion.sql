-- Atomic toggle for habit completions: avoids TOCTOU race from client-side
-- check-then-act. Returns TRUE if now completed, FALSE if now uncompleted.
CREATE OR REPLACE FUNCTION rpc_toggle_habit_completion(
  p_habit_id UUID,
  p_date DATE
) RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller UUID := auth.uid();
BEGIN
  -- Auth tripwire (matches pattern from migration 036)
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '28000';
  END IF;

  -- Verify caller owns the habit
  IF NOT EXISTS (
    SELECT 1 FROM habits WHERE id = p_habit_id AND created_by = v_caller
  ) THEN
    RAISE EXCEPTION 'habit not found' USING ERRCODE = 'P0002';
  END IF;

  -- Atomic toggle: try delete first
  DELETE FROM habit_completions
  WHERE habit_id = p_habit_id
    AND completed_date = p_date
    AND created_by = v_caller;

  IF FOUND THEN
    RETURN FALSE; -- was completed, now uncompleted
  END IF;

  -- Did not exist — insert
  INSERT INTO habit_completions (habit_id, completed_date, created_by)
  VALUES (p_habit_id, p_date, v_caller);

  RETURN TRUE; -- now completed
END;
$$;
