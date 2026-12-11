-- 0003_ai_analysis.sql
-- Additive migration extending nashik_complaint_ai_analysis for Gemini AI intelligence & human review.

ALTER TABLE nashik_complaint_ai_analysis
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS recommended_department_id uuid REFERENCES nashik_departments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reasoning text,
  ADD COLUMN IF NOT EXISTS recommended_action text,
  ADD COLUMN IF NOT EXISTS requires_human_review boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS processing_status text NOT NULL DEFAULT 'completed',
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS reviewed_by_id uuid REFERENCES nashik_users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reviewed_category text,
  ADD COLUMN IF NOT EXISTS reviewed_severity text,
  ADD COLUMN IF NOT EXISTS reviewed_department_id uuid REFERENCES nashik_departments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS review_notes text,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS ai_analysis_complaint_id_idx ON nashik_complaint_ai_analysis(complaint_id);
CREATE INDEX IF NOT EXISTS ai_analysis_review_status_idx ON nashik_complaint_ai_analysis(review_status);
CREATE INDEX IF NOT EXISTS ai_analysis_created_at_idx ON nashik_complaint_ai_analysis(created_at);
