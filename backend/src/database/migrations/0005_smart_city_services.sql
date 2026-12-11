-- 0005_smart_city_services.sql
-- Additive migration for Task 08 Smart City Services Platform (6 modules + categories).

CREATE TABLE IF NOT EXISTS nashik_service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  icon text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nashik_bus_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_code text NOT NULL UNIQUE,
  name text NOT NULL,
  source_stop text NOT NULL,
  destination_stop text NOT NULL,
  distance_km double precision,
  estimated_duration_min integer,
  service_status text NOT NULL DEFAULT 'static_schedule_only',
  source_attribution text NOT NULL DEFAULT 'Provisional / Sample Data',
  source_url text,
  verification_status text NOT NULL DEFAULT 'provisional',
  is_live boolean NOT NULL DEFAULT false,
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bus_routes_active_idx ON nashik_bus_routes(is_active);

CREATE TABLE IF NOT EXISTS nashik_bus_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  area text NOT NULL,
  address text,
  lat double precision,
  lng double precision,
  source_attribution text NOT NULL DEFAULT 'Provisional / Sample Data',
  source_url text,
  verification_status text NOT NULL DEFAULT 'provisional',
  is_live boolean NOT NULL DEFAULT false,
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bus_stops_area_idx ON nashik_bus_stops(area);

CREATE TABLE IF NOT EXISTS nashik_bus_route_stops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES nashik_bus_routes(id) ON DELETE CASCADE,
  stop_id uuid NOT NULL REFERENCES nashik_bus_stops(id) ON DELETE CASCADE,
  stop_order integer NOT NULL,
  arrival_offset_min integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bus_route_stops_route_idx ON nashik_bus_route_stops(route_id);

CREATE TABLE IF NOT EXISTS nashik_bus_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES nashik_bus_routes(id) ON DELETE CASCADE,
  direction text NOT NULL DEFAULT 'outbound',
  departure_time text NOT NULL,
  frequency_min integer,
  operating_days text NOT NULL DEFAULT 'Daily',
  source_attribution text NOT NULL DEFAULT 'Provisional / Sample Data',
  verification_status text NOT NULL DEFAULT 'provisional',
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bus_schedules_route_idx ON nashik_bus_schedules(route_id);

CREATE TABLE IF NOT EXISTS nashik_hotels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT 'standard',
  area text NOT NULL,
  address text NOT NULL,
  contact_phone text,
  amenities jsonb NOT NULL DEFAULT '[]'::jsonb,
  external_booking_url text,
  lat double precision,
  lng double precision,
  source_attribution text NOT NULL DEFAULT 'Provisional / Sample Data',
  source_url text,
  verification_status text NOT NULL DEFAULT 'provisional',
  is_live boolean NOT NULL DEFAULT false,
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hotels_area_cat_idx ON nashik_hotels(area, category);

CREATE TABLE IF NOT EXISTS nashik_parking_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  area text NOT NULL,
  address text NOT NULL,
  vehicle_types jsonb NOT NULL DEFAULT '[]'::jsonb,
  capacity integer,
  operating_hours text,
  fee_info text,
  contact_phone text,
  lat double precision,
  lng double precision,
  source_attribution text NOT NULL DEFAULT 'Provisional / Sample Data',
  source_url text,
  verification_status text NOT NULL DEFAULT 'provisional',
  is_live boolean NOT NULL DEFAULT false,
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS parking_area_idx ON nashik_parking_locations(area);

CREATE TABLE IF NOT EXISTS nashik_ev_charging_stations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  operator_name text,
  area text NOT NULL,
  address text NOT NULL,
  connector_types jsonb NOT NULL DEFAULT '[]'::jsonb,
  power_rating_kw double precision,
  connector_count integer,
  operating_hours text,
  contact_phone text,
  lat double precision,
  lng double precision,
  source_attribution text NOT NULL DEFAULT 'Provisional / Sample Data',
  source_url text,
  verification_status text NOT NULL DEFAULT 'provisional',
  is_live boolean NOT NULL DEFAULT false,
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ev_area_idx ON nashik_ev_charging_stations(area);

CREATE TABLE IF NOT EXISTS nashik_emergency_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  contact_number text NOT NULL,
  address text,
  area text NOT NULL DEFAULT 'Nashik',
  operating_info text,
  lat double precision,
  lng double precision,
  source_attribution text NOT NULL DEFAULT 'Government of India / Authoritative',
  source_url text,
  verification_status text NOT NULL DEFAULT 'verified',
  is_live boolean NOT NULL DEFAULT false,
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emergency_cat_idx ON nashik_emergency_services(category);

CREATE TABLE IF NOT EXISTS nashik_simhastha_info (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  details text,
  area text,
  address text,
  contact_number text,
  lat double precision,
  lng double precision,
  source_attribution text NOT NULL DEFAULT 'Provisional — Awaiting Official Simhastha 2027 Publication',
  source_url text,
  verification_status text NOT NULL DEFAULT 'provisional',
  is_live boolean NOT NULL DEFAULT false,
  last_verified_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS simhastha_cat_idx ON nashik_simhastha_info(category);

-- Seed authoritative national emergency helplines & service categories idempotently
INSERT INTO nashik_service_categories (slug, name, description, icon, sort_order) VALUES
  ('bus', 'Nashik Citilinc Bus', 'Public bus routes, stops, and schedule directory', 'fa-bus', 1),
  ('hotels', 'Hotels & Accommodation', 'Lodging directory across Nashik and pilgrimage zones', 'fa-hotel', 2),
  ('parking', 'Parking Management', 'Designated municipal & public parking locations', 'fa-parking', 3),
  ('ev-charging', 'EV Charging Stations', 'Electric vehicle charging locations and connector specs', 'fa-charging-station', 4),
  ('emergency', 'Emergency Services', 'Verified national & civic emergency helplines and stations', 'fa-ambulance', 5),
  ('simhastha', 'Simhastha 2027 Foundation', 'Provisional pilgrim readiness & visitor assistance categories', 'fa-om', 6)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO nashik_emergency_services (id, name, category, contact_number, address, area, operating_info, source_attribution, source_url, verification_status, last_verified_at)
SELECT 'e0000001-0000-4000-8000-000000000001', 'National Emergency Response (ERSS)', 'helpline', '112', 'Pan-India Emergency Dispatch', 'Nashik', '24x7', 'Ministry of Home Affairs, Govt. of India', 'https://112.gov.in/', 'verified', now()
WHERE NOT EXISTS (SELECT 1 FROM nashik_emergency_services WHERE id = 'e0000001-0000-4000-8000-000000000001');

INSERT INTO nashik_emergency_services (id, name, category, contact_number, address, area, operating_info, source_attribution, source_url, verification_status, last_verified_at)
SELECT 'e0000001-0000-4000-8000-000000000002', 'Police Emergency Helpline', 'police', '100', 'Nashik City & Rural Police Control', 'Nashik', '24x7', 'Government of India / Maharashtra Police', 'https://mahapolice.gov.in/', 'verified', now()
WHERE NOT EXISTS (SELECT 1 FROM nashik_emergency_services WHERE id = 'e0000001-0000-4000-8000-000000000002');

INSERT INTO nashik_emergency_services (id, name, category, contact_number, address, area, operating_info, source_attribution, source_url, verification_status, last_verified_at)
SELECT 'e0000001-0000-4000-8000-000000000003', 'Fire Brigade Emergency', 'fire', '101', 'Nashik Municipal Fire Services', 'Nashik', '24x7', 'Government of India / NMC Fire', NULL, 'verified', now()
WHERE NOT EXISTS (SELECT 1 FROM nashik_emergency_services WHERE id = 'e0000001-0000-4000-8000-000000000003');

INSERT INTO nashik_emergency_services (id, name, category, contact_number, address, area, operating_info, source_attribution, source_url, verification_status, last_verified_at)
SELECT 'e0000001-0000-4000-8000-000000000004', 'Medical Ambulance (108)', 'ambulance', '108', 'Maharashtra Emergency Medical Services', 'Nashik', '24x7', 'National Health Mission / Govt. of Maharashtra', NULL, 'verified', now()
WHERE NOT EXISTS (SELECT 1 FROM nashik_emergency_services WHERE id = 'e0000001-0000-4000-8000-000000000004');

INSERT INTO nashik_emergency_services (id, name, category, contact_number, address, area, operating_info, source_attribution, source_url, verification_status, last_verified_at)
SELECT 'e0000001-0000-4000-8000-000000000005', 'District Disaster Control Room', 'disaster', '1077', 'District Collectorate, Nashik', 'Nashik', '24x7', 'NDMA / District Disaster Management Authority', NULL, 'verified', now()
WHERE NOT EXISTS (SELECT 1 FROM nashik_emergency_services WHERE id = 'e0000001-0000-4000-8000-000000000005');

INSERT INTO nashik_emergency_services (id, name, category, contact_number, address, area, operating_info, source_attribution, source_url, verification_status, last_verified_at)
SELECT 'e0000001-0000-4000-8000-000000000006', 'Women Helpline', 'helpline', '1091', 'Pan-India Women Safety Helpline', 'Nashik', '24x7', 'Government of India', NULL, 'verified', now()
WHERE NOT EXISTS (SELECT 1 FROM nashik_emergency_services WHERE id = 'e0000001-0000-4000-8000-000000000006');
