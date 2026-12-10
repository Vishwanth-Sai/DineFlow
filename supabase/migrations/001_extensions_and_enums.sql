-- ============================================================================
-- Migration 001: Extensions & PostgreSQL Enums
-- ============================================================================
-- Why enums?
-- PostgreSQL ENUMs enforce valid status/role values at the database level,
-- preventing invalid strings (like 'waitingg' or 'super_hacker') from ever
-- being stored, regardless of which client or script writes to the database.
-- ============================================================================

-- Required for UUID generation and GiST exclusion constraints on (uuid, tstzrange)
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Platform-wide user roles
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM (
    'customer',
    'receptionist',
    'manager',
    'admin'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Staff roles scoped to a specific restaurant
DO $$ BEGIN
  CREATE TYPE public.staff_role AS ENUM (
    'receptionist',
    'manager'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Restaurant operational status
DO $$ BEGIN
  CREATE TYPE public.restaurant_status AS ENUM (
    'open',
    'closed',
    'busy',
    'temporarily_closed'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Physical table availability status
DO $$ BEGIN
  CREATE TYPE public.table_status AS ENUM (
    'available',
    'occupied',
    'reserved',
    'maintenance'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Virtual queue lifecycle
DO $$ BEGIN
  CREATE TYPE public.queue_status AS ENUM (
    'waiting',
    'notified',
    'seated',
    'cancelled',
    'no_show'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Reservation lifecycle
DO $$ BEGIN
  CREATE TYPE public.reservation_status AS ENUM (
    'pending',
    'confirmed',
    'checked_in',
    'seated',
    'completed',
    'cancelled',
    'no_show'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Table allocation lifecycle
DO $$ BEGIN
  CREATE TYPE public.allocation_status AS ENUM (
    'reserved',
    'active',
    'released',
    'cancelled'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Notification categories
DO $$ BEGIN
  CREATE TYPE public.notification_type AS ENUM (
    'queue_confirmed',
    'queue_position_updated',
    'queue_ready',
    'table_assigned',
    'reservation_confirmed',
    'reservation_reminder',
    'reservation_cancelled',
    'no_show_marked',
    'system'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

