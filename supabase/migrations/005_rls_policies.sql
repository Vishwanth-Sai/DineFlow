-- ============================================================================
-- Migration 005: Row Level Security (RLS) Policies
-- ============================================================================
-- Principle of Least Privilege:
--   - RLS is enabled on EVERY table.
--   - Customers can only see/manage their own private records.
--   - Staff can only see/manage records for their assigned restaurant(s).
--   - Only managers can modify restaurant config, hours, tables, and staff.
--   - Only admins have platform-wide access.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_operating_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.queue_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.table_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 1. profiles
-- ----------------------------------------------------------------------------
CREATE POLICY "Users view own profile"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.is_admin() OR public.can_staff_view_profile(id));

CREATE POLICY "Users update own profile"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. restaurants (publicly browsable; only managers/admins modify)
-- ----------------------------------------------------------------------------
CREATE POLICY "Anyone can view restaurants"
  ON public.restaurants FOR SELECT
  USING (true);

CREATE POLICY "Admins can insert restaurants"
  ON public.restaurants FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Managers and admins update restaurants"
  ON public.restaurants FOR UPDATE
  USING (public.is_restaurant_manager(id))
  WITH CHECK (public.is_restaurant_manager(id));

CREATE POLICY "Admins can delete restaurants"
  ON public.restaurants FOR DELETE
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. restaurant_staff
-- ----------------------------------------------------------------------------
CREATE POLICY "Staff view colleagues and own assignments"
  ON public.restaurant_staff FOR SELECT
  USING (user_id = auth.uid() OR public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Managers and admins assign staff"
  ON public.restaurant_staff FOR INSERT
  WITH CHECK (public.is_restaurant_manager(restaurant_id));

CREATE POLICY "Managers and admins update staff"
  ON public.restaurant_staff FOR UPDATE
  USING (public.is_restaurant_manager(restaurant_id))
  WITH CHECK (public.is_restaurant_manager(restaurant_id));

CREATE POLICY "Managers and admins remove staff"
  ON public.restaurant_staff FOR DELETE
  USING (public.is_restaurant_manager(restaurant_id));

-- ----------------------------------------------------------------------------
-- 4. restaurant_operating_hours (publicly readable; managers/admins manage)
-- ----------------------------------------------------------------------------
CREATE POLICY "Anyone can view operating hours"
  ON public.restaurant_operating_hours FOR SELECT
  USING (true);

CREATE POLICY "Managers manage operating hours"
  ON public.restaurant_operating_hours FOR ALL
  USING (public.is_restaurant_manager(restaurant_id))
  WITH CHECK (public.is_restaurant_manager(restaurant_id));

-- ----------------------------------------------------------------------------
-- 5. restaurant_tables (publicly readable for availability; managers manage, staff update status)
-- ----------------------------------------------------------------------------
CREATE POLICY "Anyone can view active tables"
  ON public.restaurant_tables FOR SELECT
  USING (is_active = true OR public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Managers create tables"
  ON public.restaurant_tables FOR INSERT
  WITH CHECK (public.is_restaurant_manager(restaurant_id));

CREATE POLICY "Staff and managers update tables"
  ON public.restaurant_tables FOR UPDATE
  USING (public.is_restaurant_staff(restaurant_id))
  WITH CHECK (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Managers delete tables"
  ON public.restaurant_tables FOR DELETE
  USING (public.is_restaurant_manager(restaurant_id));

-- ----------------------------------------------------------------------------
-- 6. queue_entries
-- ----------------------------------------------------------------------------
CREATE POLICY "Customers view own queue entries and staff view restaurant queue"
  ON public.queue_entries FOR SELECT
  USING (customer_id = auth.uid() OR public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Customers join queue or staff add walk-ins"
  ON public.queue_entries FOR INSERT
  WITH CHECK (
    (customer_id = auth.uid() AND status = 'waiting')
    OR public.is_restaurant_staff(restaurant_id)
  );

CREATE POLICY "Customers cancel own waiting entry or staff manage queue"
  ON public.queue_entries FOR UPDATE
  USING (customer_id = auth.uid() OR public.is_restaurant_staff(restaurant_id))
  WITH CHECK (
    public.is_restaurant_staff(restaurant_id)
    OR (customer_id = auth.uid() AND status = 'cancelled')
  );

-- ----------------------------------------------------------------------------
-- 7. reservations
-- ----------------------------------------------------------------------------
CREATE POLICY "Customers view own reservations and staff view restaurant reservations"
  ON public.reservations FOR SELECT
  USING (customer_id = auth.uid() OR public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Customers create own reservations or staff create for guests"
  ON public.reservations FOR INSERT
  WITH CHECK (
    (customer_id = auth.uid() AND status IN ('pending', 'confirmed'))
    OR public.is_restaurant_staff(restaurant_id)
  );

CREATE POLICY "Customers cancel own reservations or staff manage reservations"
  ON public.reservations FOR UPDATE
  USING (customer_id = auth.uid() OR public.is_restaurant_staff(restaurant_id))
  WITH CHECK (
    public.is_restaurant_staff(restaurant_id)
    OR (customer_id = auth.uid() AND status = 'cancelled')
  );

-- ----------------------------------------------------------------------------
-- 8. table_allocations (staff/admin only; customers never allocate directly)
-- ----------------------------------------------------------------------------
CREATE POLICY "Staff view restaurant table allocations"
  ON public.table_allocations FOR SELECT
  USING (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Staff create restaurant table allocations"
  ON public.table_allocations FOR INSERT
  WITH CHECK (public.is_restaurant_staff(restaurant_id));

CREATE POLICY "Staff update restaurant table allocations"
  ON public.table_allocations FOR UPDATE
  USING (public.is_restaurant_staff(restaurant_id))
  WITH CHECK (public.is_restaurant_staff(restaurant_id));

-- ----------------------------------------------------------------------------
-- 9. notifications
-- ----------------------------------------------------------------------------
CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Staff send restaurant notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (restaurant_id IS NOT NULL AND public.is_restaurant_staff(restaurant_id))
  );

-- ----------------------------------------------------------------------------
-- 10. audit_logs (append-only for staff/admins; readable by managers & admins)
-- ----------------------------------------------------------------------------
CREATE POLICY "Managers and admins read audit logs"
  ON public.audit_logs FOR SELECT
  USING (
    public.is_admin()
    OR (restaurant_id IS NOT NULL AND public.is_restaurant_manager(restaurant_id))
  );

CREATE POLICY "Staff insert audit logs for their restaurant"
  ON public.audit_logs FOR INSERT
  WITH CHECK (
    public.is_admin()
    OR (restaurant_id IS NOT NULL AND public.is_restaurant_staff(restaurant_id))
  );

-- ----------------------------------------------------------------------------
-- 11. platform_settings
-- ----------------------------------------------------------------------------
CREATE POLICY "Authenticated users read platform settings"
  ON public.platform_settings FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins manage platform settings"
  ON public.platform_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

