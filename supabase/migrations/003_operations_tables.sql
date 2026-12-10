-- ============================================================================
-- Migration 003: Queue, Reservations, Allocations, Notifications & Audit Logs
-- ============================================================================
-- Tables created here:
--   7.  queue_entries
--   8.  reservations
--   9.  table_allocations (with GiST exclusion constraint against double-booking)
--   10. notifications
--   11. audit_logs
-- ============================================================================

-- 7. Virtual Queue Entries (both online customers & walk-ins)
CREATE TABLE IF NOT EXISTS public.queue_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  -- Nullable so receptionists can register walk-in guests who don't have an account
  customer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_name text NOT NULL CHECK (char_length(trim(guest_name)) >= 1),
  guest_phone text,
  party_size integer NOT NULL CHECK (party_size BETWEEN 1 AND 50),
  queue_number integer NOT NULL CHECK (queue_number > 0),
  queue_date date NOT NULL DEFAULT CURRENT_DATE,
  queue_position integer CHECK (queue_position IS NULL OR queue_position > 0),
  estimated_wait_minutes integer CHECK (estimated_wait_minutes IS NULL OR estimated_wait_minutes >= 0),
  status public.queue_status NOT NULL DEFAULT 'waiting',
  priority_score integer NOT NULL DEFAULT 0,
  notes text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  notified_at timestamptz,
  seated_at timestamptz,
  completed_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Queue numbers reset per restaurant per day
  CONSTRAINT uq_queue_number_per_day UNIQUE (restaurant_id, queue_date, queue_number)
);

-- Prevent a logged-in customer from joining the same restaurant queue twice simultaneously
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_customer_queue
  ON public.queue_entries(restaurant_id, customer_id)
  WHERE customer_id IS NOT NULL AND status IN ('waiting', 'notified');

CREATE INDEX IF NOT EXISTS idx_queue_restaurant_active
  ON public.queue_entries(restaurant_id, queue_position, joined_at)
  WHERE status IN ('waiting', 'notified');

CREATE INDEX IF NOT EXISTS idx_queue_customer
  ON public.queue_entries(customer_id, joined_at DESC)
  WHERE customer_id IS NOT NULL;

-- 8. Reservations
CREATE TABLE IF NOT EXISTS public.reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_name text NOT NULL CHECK (char_length(trim(guest_name)) >= 1),
  guest_phone text,
  party_size integer NOT NULL CHECK (party_size BETWEEN 1 AND 50),
  reservation_date date NOT NULL,
  reservation_time time NOT NULL,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  status public.reservation_status NOT NULL DEFAULT 'pending',
  special_requests text,
  checked_in_at timestamptz,
  seated_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT chk_reservation_window CHECK (end_at > start_at)
);

CREATE INDEX IF NOT EXISTS idx_reservations_restaurant_date
  ON public.reservations(restaurant_id, reservation_date, status);

CREATE INDEX IF NOT EXISTS idx_reservations_restaurant_window
  ON public.reservations(restaurant_id, start_at, end_at)
  WHERE status IN ('pending', 'confirmed', 'checked_in', 'seated');

CREATE INDEX IF NOT EXISTS idx_reservations_customer
  ON public.reservations(customer_id, start_at DESC);

-- 9. Table Allocations (supports single or combined tables, and walk-ins or reservations)
CREATE TABLE IF NOT EXISTS public.table_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  table_id uuid NOT NULL REFERENCES public.restaurant_tables(id) ON DELETE CASCADE,
  queue_entry_id uuid REFERENCES public.queue_entries(id) ON DELETE CASCADE,
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE CASCADE,
  allocated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  allocated_from timestamptz NOT NULL DEFAULT now(),
  allocated_until timestamptz NOT NULL,
  actual_released_at timestamptz,
  status public.allocation_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Exactly ONE source: either a queue entry OR a reservation
  CONSTRAINT chk_allocation_source CHECK (
    (queue_entry_id IS NOT NULL AND reservation_id IS NULL)
    OR (queue_entry_id IS NULL AND reservation_id IS NOT NULL)
  ),
  CONSTRAINT chk_allocation_window CHECK (allocated_until > allocated_from),

  -- CRITICAL CONCURRENCY GUARD:
  -- PostgreSQL itself guarantees two active/reserved allocations on the same table
  -- can NEVER overlap in time, even under concurrent transactions.
  CONSTRAINT no_overlapping_table_allocations
    EXCLUDE USING gist (
      table_id WITH =,
      tstzrange(allocated_from, allocated_until, '[)') WITH &&
    )
    WHERE (status IN ('reserved', 'active'))
);

CREATE INDEX IF NOT EXISTS idx_allocations_restaurant_active
  ON public.table_allocations(restaurant_id, status, allocated_from, allocated_until);

-- 10. Notifications (in-app Realtime + future email/SMS channel support)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  channel text NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email', 'sms')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications(user_id, is_read, created_at DESC);

-- 11. Audit Logs (immutable record of sensitive operations)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  restaurant_id uuid REFERENCES public.restaurants(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_restaurant_created
  ON public.audit_logs(restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor
  ON public.audit_logs(actor_id, created_at DESC);

