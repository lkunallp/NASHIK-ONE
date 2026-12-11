-- 0004_notifications.sql
-- Additive migration extending nashik_notifications and adding nashik_notification_preferences.

ALTER TABLE nashik_notifications
  ADD COLUMN IF NOT EXISTS event_key text,
  ADD COLUMN IF NOT EXISTS complaint_id uuid REFERENCES nashik_complaints(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS metadata jsonb,
  ADD COLUMN IF NOT EXISTS dedupe_key text,
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

CREATE INDEX IF NOT EXISTS notifications_created_at_idx ON nashik_notifications(created_at);
CREATE INDEX IF NOT EXISTS notifications_complaint_id_idx ON nashik_notifications(complaint_id);
CREATE INDEX IF NOT EXISTS notifications_dedupe_key_idx ON nashik_notifications(dedupe_key);

CREATE TABLE IF NOT EXISTS nashik_notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES nashik_users(id) ON DELETE CASCADE,
  complaint_updates boolean NOT NULL DEFAULT true,
  assignment_alerts boolean NOT NULL DEFAULT true,
  ai_critical_alerts boolean NOT NULL DEFAULT true,
  in_app_enabled boolean NOT NULL DEFAULT true,
  email_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
