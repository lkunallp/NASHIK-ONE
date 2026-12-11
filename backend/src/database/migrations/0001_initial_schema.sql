-- Nashik One — Initial PostgreSQL Schema (Idempotent)
-- Mirrors backend/src/database/schema/index.js exactly.

DO $$ BEGIN
  CREATE TYPE nashik_user_role AS ENUM ('citizen', 'tourist', 'department_operator', 'department_admin', 'super_admin');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_complaint_status AS ENUM ('pending', 'in_progress', 'resolved', 'rejected', 'closed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_complaint_category AS ENUM ('roads', 'water', 'electricity', 'sanitation', 'parks', 'drainage', 'streetlights', 'encroachment', 'noise', 'other');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_complaint_event_type AS ENUM ('STATUS_CHANGE', 'COMMENT', 'INTERNAL_NOTE', 'AI_EVENT', 'SYSTEM_EVENT');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_complaint_visibility AS ENUM ('PUBLIC', 'STAFF', 'ADMIN');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_verification_status AS ENUM ('pending', 'verified', 'failed');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_notification_type AS ENUM ('complaint', 'announcement', 'system');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_dept_member_role AS ENUM ('head', 'staff');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE nashik_complaint_media_type AS ENUM ('image', 'video', 'document');
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS nashik_users (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  ward TEXT,
  bio TEXT,
  avatar_url TEXT,
  role nashik_user_role NOT NULL DEFAULT 'citizen',
  language TEXT NOT NULL DEFAULT 'en',
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS users_role_idx ON nashik_users (role);
CREATE INDEX IF NOT EXISTS users_ward_idx ON nashik_users (ward);

CREATE TABLE IF NOT EXISTS nashik_user_credentials (
  user_id UUID PRIMARY KEY REFERENCES nashik_users(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  refresh_token_hash TEXT,
  refresh_token_expires_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nashik_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  head_id UUID REFERENCES nashik_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nashik_department_members (
  department_id UUID NOT NULL REFERENCES nashik_departments(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES nashik_users(id) ON DELETE CASCADE,
  role nashik_dept_member_role NOT NULL DEFAULT 'staff',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (department_id, user_id)
);

CREATE TABLE IF NOT EXISTS nashik_complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category nashik_complaint_category NOT NULL,
  sub_category TEXT,
  status nashik_complaint_status NOT NULL DEFAULT 'pending',
  ward TEXT NOT NULL,
  address TEXT NOT NULL,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  image_urls TEXT[] DEFAULT ARRAY[]::TEXT[],
  submitted_by_id UUID NOT NULL REFERENCES nashik_users(id) ON DELETE CASCADE,
  assigned_to_id UUID REFERENCES nashik_users(id) ON DELETE SET NULL,
  upvote_count INTEGER NOT NULL DEFAULT 0,
  is_draft BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS complaints_status_idx ON nashik_complaints (status);
CREATE INDEX IF NOT EXISTS complaints_submitted_by_idx ON nashik_complaints (submitted_by_id);
CREATE INDEX IF NOT EXISTS complaints_category_idx ON nashik_complaints (category);

CREATE TABLE IF NOT EXISTS nashik_complaint_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES nashik_complaints(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  type nashik_complaint_media_type NOT NULL DEFAULT 'image',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nashik_complaint_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES nashik_complaints(id) ON DELETE CASCADE,
  event_type nashik_complaint_event_type NOT NULL,
  visibility nashik_complaint_visibility NOT NULL DEFAULT 'PUBLIC',
  message TEXT NOT NULL,
  status nashik_complaint_status,
  updated_by_id UUID REFERENCES nashik_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nashik_complaint_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES nashik_complaints(id) ON DELETE CASCADE,
  department_id UUID REFERENCES nashik_departments(id) ON DELETE SET NULL,
  operator_id UUID REFERENCES nashik_users(id) ON DELETE SET NULL,
  assigned_by_id UUID NOT NULL REFERENCES nashik_users(id) ON DELETE SET NULL,
  assignment_type TEXT,
  assigned_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nashik_complaint_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES nashik_complaints(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  status nashik_verification_status NOT NULL DEFAULT 'pending',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nashik_complaint_ai_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id UUID NOT NULL REFERENCES nashik_complaints(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  summary TEXT,
  category TEXT,
  subcategory TEXT,
  priority TEXT,
  severity TEXT,
  department TEXT,
  confidence DOUBLE PRECISION,
  processing_time INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS nashik_complaint_upvotes (
  complaint_id UUID NOT NULL REFERENCES nashik_complaints(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES nashik_users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (complaint_id, user_id)
);

CREATE TABLE IF NOT EXISTS nashik_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES nashik_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  type nashik_notification_type NOT NULL,
  reference_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON nashik_notifications (user_id);
CREATE INDEX IF NOT EXISTS notifications_is_read_idx ON nashik_notifications (is_read);
