-- Add energy_level, tags, and subtasks columns to tasks table
ALTER TABLE tasks
  ADD COLUMN energy_level TEXT NOT NULL DEFAULT 'medium',
  ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN subtasks JSONB NOT NULL DEFAULT '[]';

-- Constraints
ALTER TABLE tasks ADD CONSTRAINT chk_task_energy_level
  CHECK (energy_level IN ('high', 'medium', 'low'));

ALTER TABLE tasks ADD CONSTRAINT chk_subtasks_is_array
  CHECK (jsonb_typeof(subtasks) = 'array');

ALTER TABLE tasks ADD CONSTRAINT chk_subtasks_max_length
  CHECK (jsonb_array_length(subtasks) <= 20);

ALTER TABLE tasks ADD CONSTRAINT chk_tags_max_count
  CHECK (array_length(tags, 1) IS NULL OR array_length(tags, 1) <= 20);

-- Indexes
CREATE INDEX idx_tasks_tags ON tasks USING GIN (tags);
CREATE INDEX idx_tasks_due_date ON tasks(due_date) WHERE status = 'due';
