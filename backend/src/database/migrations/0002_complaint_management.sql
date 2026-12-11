-- Nashik One — Non-destructive Complaint Management Schema Migration
-- Adds department assignment, severity/priority, resolution timestamp,
-- previous_status history tracking, and lookup indexes.

ALTER TABLE IF EXISTS nashik_complaints
  ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES nashik_departments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS severity TEXT NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'medium',
  ADD COLUMN IF NOT EXISTS resolved_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS complaints_department_idx ON nashik_complaints (department_id);
CREATE INDEX IF NOT EXISTS complaints_assigned_to_idx ON nashik_complaints (assigned_to_id);

ALTER TABLE IF EXISTS nashik_complaint_updates
  ADD COLUMN IF NOT EXISTS previous_status nashik_complaint_status;

CREATE INDEX IF NOT EXISTS complaint_updates_complaint_id_idx ON nashik_complaint_updates (complaint_id);
CREATE INDEX IF NOT EXISTS complaint_updates_created_at_idx ON nashik_complaint_updates (created_at);
