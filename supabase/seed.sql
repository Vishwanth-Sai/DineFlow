-- ============================================================================
-- Seed Data for Local & Development Testing (Idempotent)
-- ============================================================================
-- Run AFTER migrations 001 through 005.
-- Note: User accounts (profiles) are linked to Supabase Auth (auth.users).
-- Once you sign up test users in Phase 3, you can promote one to 'admin'
-- or assign staff rows in restaurant_staff via the SQL Editor.
-- ============================================================================

-- 1. Default Platform Settings
INSERT INTO public.platform_settings (key, value, description)
VALUES
  ('default_reservation_slot_minutes', '30'::jsonb, 'Time interval between bookable reservation slots'),
  ('max_advance_booking_days', '30'::jsonb, 'How many days in advance customers can book'),
  ('maintenance_mode', 'false'::jsonb, 'Global platform maintenance toggle')
ON CONFLICT (key) DO NOTHING;

-- 2. Sample Restaurants (deterministic UUIDs so re-running seed.sql is safe)
INSERT INTO public.restaurants (
  id, name, slug, description, cuisine_type,
  address, city, state, postal_code, phone, email, status,
  default_dining_duration_minutes, reservation_buffer_minutes,
  no_show_grace_minutes, max_party_size, allow_table_combining, queue_priority_mode
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Saffron & Ember',
    'saffron-and-ember',
    'Wood-fired contemporary dining with seasonal farm-to-table plates.',
    'Contemporary',
    '245 Market Street',
    'San Francisco',
    'CA',
    '94105',
    '+1-415-555-0142',
    'hello@saffronember.example',
    'open',
    90, 15, 15, 10, true, 'fifo'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Harbor Noodle House',
    'harbor-noodle-house',
    'Fast-casual artisan ramen, hand-pulled noodles, and small plates.',
    'Asian Fusion',
    '88 Pier Avenue',
    'San Francisco',
    'CA',
    '94111',
    '+1-415-555-0198',
    'contact@harbornoodle.example',
    'open',
    60, 10, 10, 8, false, 'party_fit'
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Operating Hours (Sunday = 0 ... Saturday = 6)
INSERT INTO public.restaurant_operating_hours (restaurant_id, day_of_week, open_time, close_time, is_closed)
SELECT
  '11111111-1111-4111-8111-111111111101',
  d.day_num,
  CASE WHEN d.day_num = 1 THEN NULL ELSE TIME '11:30' END,
  CASE WHEN d.day_num = 1 THEN NULL ELSE TIME '22:30' END,
  (d.day_num = 1) -- Closed Mondays
FROM generate_series(0, 6) AS d(day_num)
ON CONFLICT (restaurant_id, day_of_week) DO NOTHING;

INSERT INTO public.restaurant_operating_hours (restaurant_id, day_of_week, open_time, close_time, is_closed)
SELECT
  '11111111-1111-4111-8111-111111111102',
  d.day_num,
  TIME '11:00',
  TIME '23:00',
  false -- Open every day
FROM generate_series(0, 6) AS d(day_num)
ON CONFLICT (restaurant_id, day_of_week) DO NOTHING;

-- 4. Tables for Saffron & Ember
INSERT INTO public.restaurant_tables (restaurant_id, table_number, capacity, min_capacity, zone, is_combinable, status)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'T1', 2, 1, 'Main Dining', true,  'available'),
  ('11111111-1111-4111-8111-111111111101', 'T2', 2, 1, 'Main Dining', true,  'available'),
  ('11111111-1111-4111-8111-111111111101', 'T3', 4, 2, 'Main Dining', true,  'available'),
  ('11111111-1111-4111-8111-111111111101', 'T4', 4, 2, 'Main Dining', true,  'available'),
  ('11111111-1111-4111-8111-111111111101', 'T5', 6, 4, 'Patio',       false, 'available'),
  ('11111111-1111-4111-8111-111111111101', 'T6', 8, 5, 'Private Room',false, 'available'),
  -- Tables for Harbor Noodle House
  ('11111111-1111-4111-8111-111111111102', 'N1', 2, 1, 'Counter',     false, 'available'),
  ('11111111-1111-4111-8111-111111111102', 'N2', 2, 1, 'Main Dining', false, 'available'),
  ('11111111-1111-4111-8111-111111111102', 'N3', 4, 2, 'Main Dining', false, 'available'),
  ('11111111-1111-4111-8111-111111111102', 'N4', 4, 2, 'Main Dining', false, 'available'),
  ('11111111-1111-4111-8111-111111111102', 'N5', 6, 4, 'Window',      false, 'available')
ON CONFLICT (restaurant_id, table_number) DO NOTHING;

