-- Fix #22: Allow user deletion by changing FK to SET NULL
ALTER TABLE households ALTER COLUMN created_by DROP NOT NULL;
ALTER TABLE households DROP CONSTRAINT IF EXISTS households_created_by_fkey;
ALTER TABLE households ADD CONSTRAINT households_created_by_fkey
  FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL;
