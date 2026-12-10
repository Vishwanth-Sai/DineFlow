-- ============================================================================
-- Migration 004: Helper Functions & Triggers
-- ============================================================================
-- Covers:
--   1. Automatic updated_at timestamps on every mutable table
--   2. Automatic profile creation when a user registers via Supabase Auth
--   3. Protection against users modifying their own role or is_active status
--   4. Security helper functions used cleanly inside RLS policies
-- ============================================================================

-- 1. Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Attach updated_at triggers
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_restaurants_updated_at ON public.restaurants;
CREATE TRIGGER trg_restaurants_updated_at
  BEFORE UPDATE ON public.restaurants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_restaurant_staff_updated_at ON public.restaurant_staff;
CREATE TRIGGER trg_restaurant_staff_updated_at
  BEFORE UPDATE ON public.restaurant_staff
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_operating_hours_updated_at ON public.restaurant_operating_hours;
CREATE TRIGGER trg_operating_hours_updated_at
  BEFORE UPDATE ON public.restaurant_operating_hours
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tables_updated_at ON public.restaurant_tables;
CREATE TRIGGER trg_tables_updated_at
  BEFORE UPDATE ON public.restaurant_tables
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_queue_entries_updated_at ON public.queue_entries;
CREATE TRIGGER trg_queue_entries_updated_at
  BEFORE UPDATE ON public.queue_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_reservations_updated_at ON public.reservations;
CREATE TRIGGER trg_reservations_updated_at
  BEFORE UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_table_allocations_updated_at ON public.table_allocations;
CREATE TRIGGER trg_table_allocations_updated_at
  BEFORE UPDATE ON public.table_allocations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_platform_settings_updated_at ON public.platform_settings;
CREATE TRIGGER trg_platform_settings_updated_at
  BEFORE UPDATE ON public.platform_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Security Helper Functions (SECURITY DEFINER prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_staff(p_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.restaurant_staff rs
    JOIN public.profiles p ON p.id = rs.user_id
    WHERE rs.restaurant_id = p_restaurant_id
      AND rs.user_id = auth.uid()
      AND rs.is_active = true
      AND p.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_manager(p_restaurant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin()
  OR EXISTS (
    SELECT 1
    FROM public.restaurant_staff rs
    JOIN public.profiles p ON p.id = rs.user_id
    WHERE rs.restaurant_id = p_restaurant_id
      AND rs.user_id = auth.uid()
      AND rs.staff_role = 'manager'
      AND rs.is_active = true
      AND p.is_active = true
  );
$$;

-- Allows staff to view a customer's profile ONLY if that customer has a queue entry
-- or reservation at a restaurant where the staff member is assigned.
CREATE OR REPLACE FUNCTION public.can_staff_view_profile(p_target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.restaurant_staff rs
    WHERE rs.user_id = auth.uid()
      AND rs.is_active = true
      AND (
        EXISTS (
          SELECT 1 FROM public.queue_entries q
          WHERE q.restaurant_id = rs.restaurant_id AND q.customer_id = p_target_user_id
        )
        OR EXISTS (
          SELECT 1 FROM public.reservations r
          WHERE r.restaurant_id = rs.restaurant_id AND r.customer_id = p_target_user_id
        )
        OR EXISTS (
          SELECT 1 FROM public.restaurant_staff rs2
          WHERE rs2.restaurant_id = rs.restaurant_id AND rs2.user_id = p_target_user_id
        )
      )
  );
$$;

-- 3. Auto-create profile on Supabase Auth signup (ALWAYS defaults role to 'customer')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
BEGIN
  v_full_name := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
    split_part(COALESCE(NEW.email, 'Guest'), '@', 1)
  );

  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    v_full_name,
    NEW.email,
    NULLIF(trim(NEW.raw_user_meta_data ->> 'phone'), ''),
    'customer' -- Never trust client-supplied roles on public signup
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Block self-escalation of role or active flag on profiles
CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow trusted SQL / service_role sessions (auth.uid() IS NULL) and active admins
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'Only administrators can change user roles.';
    END IF;
    IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
      RAISE EXCEPTION 'Only administrators can change account active status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

