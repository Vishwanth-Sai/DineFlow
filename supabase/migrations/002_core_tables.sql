-- ============================================================================
-- Migration 002: Core Identity & Restaurant Structure Tables
-- ============================================================================
-- Tables created here:
--   1. profiles
--   2. restaurants
--   3. restaurant_staff
--   4. restaurant_operating_hours
--   5. restaurant_tables
--   6. platform_settings
-- ============================================================================

-- 1. User Profiles (1-to-1 with Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email text NOT NULL UNIQUE,
  phone text,
  avatar_url text,
  role public.user_role NOT NULL DEFAULT 'customer',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- 2. Restaurants & Configurable Operational Policies
CREATE TABLE IF NOT EXISTS public.restaurants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug text NOT NULL UNIQUE,
  description text,
  cuisine_type text,
  address text NOT NULL,
  city text NOT NULL,
  state text,
  postal_code text,
  phone text,
  email text,
  image_url text,
  status public.restaurant_status NOT NULL DEFAULT 'open',

  -- Manager-configurable policies (used by Queue, Reservation & Allocation engines)
  default_dining_duration_minutes integer NOT NULL DEFAULT 90
    CHECK (default_dining_duration_minutes BETWEEN 15 AND 480),
  reservation_buffer_minutes integer NOT NULL DEFAULT 15
    CHECK (reservation_buffer_minutes BETWEEN 0 AND 120),
  no_show_grace_minutes integer NOT NULL DEFAULT 15
    CHECK (no_show_grace_minutes BETWEEN 5 AND 120),
  max_party_size integer NOT NULL DEFAULT 12
    CHECK (max_party_size BETWEEN 1 AND 50),
  allow_table_combining boolean NOT NULL DEFAULT false,
  queue_priority_mode text NOT NULL DEFAULT 'fifo'
    CHECK (queue_priority_mode IN ('fifo', 'reservation_first', 'party_fit')),

  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_restaurants_city ON public.restaurants(city);
CREATE INDEX IF NOT EXISTS idx_restaurants_status ON public.restaurants(status);

-- 3. Restaurant Staff Assignment (links staff users to specific restaurants)
CREATE TABLE IF NOT EXISTS public.restaurant_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  staff_role public.staff_role NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- One active role mapping per user per restaurant
  CONSTRAINT uq_restaurant_staff_user UNIQUE (restaurant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_restaurant_staff_user ON public.restaurant_staff(user_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_staff_restaurant ON public.restaurant_staff(restaurant_id);

-- 4. Operating Hours (0 = Sunday ... 6 = Saturday)
CREATE TABLE IF NOT EXISTS public.restaurant_operating_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  open_time time,
  close_time time,
  is_closed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT uq_restaurant_day UNIQUE (restaurant_id, day_of_week),
  CONSTRAINT chk_operating_hours_valid CHECK (
    is_closed = true
    OR (open_time IS NOT NULL AND close_time IS NOT NULL AND close_time > open_time)
  )
);

-- 5. Restaurant Tables
CREATE TABLE IF NOT EXISTS public.restaurant_tables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_number text NOT NULL,
  capacity integer NOT NULL CHECK (capacity BETWEEN 1 AND 30),
  min_capacity integer NOT NULL DEFAULT 1
    CHECK (min_capacity >= 1 AND min_capacity <= capacity),
  zone text NOT NULL DEFAULT 'Main Dining',
  is_combinable boolean NOT NULL DEFAULT false,
  status public.table_status NOT NULL DEFAULT 'available',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT uq_restaurant_table_number UNIQUE (restaurant_id, table_number)
);

CREATE INDEX IF NOT EXISTS idx_tables_restaurant_status
  ON public.restaurant_tables(restaurant_id, status)
  WHERE is_active = true;

-- 6. Platform Settings (managed by System Administrators)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

