-- Remove 'dropped' from task status enum.
-- First update any existing dropped tasks to cancelled.
UPDATE tasks SET status = 'cancelled' WHERE status = 'dropped';

-- Replace the check constraint
ALTER TABLE tasks DROP CONSTRAINT chk_task_status;
ALTER TABLE tasks ADD CONSTRAINT chk_task_status
  CHECK (status IN ('due','done','cancelled'));

-- Add description validation constraints
ALTER TABLE tasks ADD CONSTRAINT chk_task_description_length
  CHECK (char_length(description) <= 500);
ALTER TABLE tasks ADD CONSTRAINT chk_task_description_not_empty
  CHECK (char_length(trim(description)) > 0);
