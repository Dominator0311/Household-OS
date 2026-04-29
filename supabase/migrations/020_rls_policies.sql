-- Helper functions
CREATE OR REPLACE FUNCTION user_household_ids() RETURNS SETOF UUID
  LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT household_id FROM household_memberships
  WHERE profile_id = auth.uid() AND status = 'active'
$$;

CREATE OR REPLACE FUNCTION user_managed_household_ids() RETURNS SETOF UUID
  LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT household_id FROM household_memberships
  WHERE profile_id = auth.uid() AND status = 'active' AND role IN ('owner', 'admin')
$$;

-- profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  USING (id = auth.uid());
CREATE POLICY "profiles_select_household" ON profiles FOR SELECT
  USING (id IN (
    SELECT hm2.profile_id FROM household_memberships hm1
    JOIN household_memberships hm2 ON hm1.household_id = hm2.household_id
    WHERE hm1.profile_id = auth.uid() AND hm1.status = 'active' AND hm2.status = 'active'
  ));
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (id = auth.uid());

-- households
ALTER TABLE households ENABLE ROW LEVEL SECURITY;
CREATE POLICY "households_select" ON households FOR SELECT
  USING (id IN (SELECT user_household_ids()));
CREATE POLICY "households_insert" ON households FOR INSERT
  WITH CHECK (created_by = auth.uid());
CREATE POLICY "households_update" ON households FOR UPDATE
  USING (id IN (SELECT user_managed_household_ids()));

-- household_memberships
ALTER TABLE household_memberships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "memberships_select" ON household_memberships FOR SELECT
  USING (household_id IN (SELECT user_household_ids()));
CREATE POLICY "memberships_insert" ON household_memberships FOR INSERT
  WITH CHECK (household_id IN (
    SELECT household_id FROM household_memberships
    WHERE profile_id = auth.uid() AND status = 'active' AND role = 'owner'
  ));
CREATE POLICY "memberships_update" ON household_memberships FOR UPDATE
  USING (household_id IN (
    SELECT household_id FROM household_memberships
    WHERE profile_id = auth.uid() AND status = 'active' AND role = 'owner'
  ));
CREATE POLICY "memberships_delete" ON household_memberships FOR DELETE
  USING (household_id IN (
    SELECT household_id FROM household_memberships
    WHERE profile_id = auth.uid() AND status = 'active' AND role = 'owner'
  ));

-- vendors
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vendors_select" ON vendors FOR SELECT
  USING (household_id IN (SELECT user_household_ids()));
CREATE POLICY "vendors_insert" ON vendors FOR INSERT
  WITH CHECK (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "vendors_update" ON vendors FOR UPDATE
  USING (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "vendors_delete" ON vendors FOR DELETE
  USING (household_id IN (SELECT user_managed_household_ids()));

-- vendor_products
ALTER TABLE vendor_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "products_select" ON vendor_products FOR SELECT
  USING (vendor_id IN (SELECT id FROM vendors WHERE household_id IN (SELECT user_household_ids())));
CREATE POLICY "products_insert" ON vendor_products FOR INSERT
  WITH CHECK (vendor_id IN (SELECT id FROM vendors WHERE household_id IN (SELECT user_managed_household_ids())));
CREATE POLICY "products_update" ON vendor_products FOR UPDATE
  USING (vendor_id IN (SELECT id FROM vendors WHERE household_id IN (SELECT user_managed_household_ids())));
CREATE POLICY "products_delete" ON vendor_products FOR DELETE
  USING (vendor_id IN (SELECT id FROM vendors WHERE household_id IN (SELECT user_managed_household_ids())));

-- orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "orders_select" ON orders FOR SELECT
  USING (household_id IN (SELECT user_household_ids()));
CREATE POLICY "orders_insert" ON orders FOR INSERT
  WITH CHECK (placed_by = auth.uid()
    AND household_id IN (SELECT user_household_ids()));

-- order_items (read only for clients)
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "order_items_select" ON order_items FOR SELECT
  USING (order_id IN (SELECT id FROM orders WHERE household_id IN (SELECT user_household_ids())));

-- expenses
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "expenses_select" ON expenses FOR SELECT
  USING (household_id IN (SELECT user_household_ids()));
CREATE POLICY "expenses_insert" ON expenses FOR INSERT
  WITH CHECK (created_by = auth.uid()
    AND household_id IN (SELECT user_household_ids()));
CREATE POLICY "expenses_update" ON expenses FOR UPDATE
  USING (created_by = auth.uid());
CREATE POLICY "expenses_delete" ON expenses FOR DELETE
  USING (created_by = auth.uid());

-- expense_photos
ALTER TABLE expense_photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "photos_select" ON expense_photos FOR SELECT
  USING (expense_id IN (SELECT id FROM expenses WHERE household_id IN (SELECT user_household_ids())));
CREATE POLICY "photos_insert" ON expense_photos FOR INSERT
  WITH CHECK (expense_id IN (SELECT id FROM expenses WHERE household_id IN (SELECT user_household_ids())));
CREATE POLICY "photos_delete" ON expense_photos FOR DELETE
  USING (expense_id IN (SELECT id FROM expenses WHERE created_by = auth.uid()));

-- tasks (creator-private in v1)
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tasks_select" ON tasks FOR SELECT
  USING (created_by = auth.uid());
CREATE POLICY "tasks_insert" ON tasks FOR INSERT
  WITH CHECK (created_by = auth.uid()
    AND household_id IN (SELECT user_household_ids()));
CREATE POLICY "tasks_update" ON tasks FOR UPDATE
  USING (created_by = auth.uid());
CREATE POLICY "tasks_delete" ON tasks FOR DELETE
  USING (created_by = auth.uid());

-- Backend-only tables: RLS enabled, NO client policies
ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_action_tokens ENABLE ROW LEVEL SECURITY;

-- vehicles (same pattern as vendors: owner/admin manage, all read)
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vehicles_select" ON vehicles FOR SELECT
  USING (household_id IN (SELECT user_household_ids()));
CREATE POLICY "vehicles_insert" ON vehicles FOR INSERT
  WITH CHECK (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "vehicles_update" ON vehicles FOR UPDATE
  USING (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "vehicles_delete" ON vehicles FOR DELETE
  USING (household_id IN (SELECT user_managed_household_ids()));

-- staff_members (same pattern)
ALTER TABLE staff_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff_select" ON staff_members FOR SELECT
  USING (household_id IN (SELECT user_household_ids()));
CREATE POLICY "staff_insert" ON staff_members FOR INSERT
  WITH CHECK (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "staff_update" ON staff_members FOR UPDATE
  USING (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "staff_delete" ON staff_members FOR DELETE
  USING (household_id IN (SELECT user_managed_household_ids()));

-- service_providers (same pattern)
ALTER TABLE service_providers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "services_select" ON service_providers FOR SELECT
  USING (household_id IN (SELECT user_household_ids()));
CREATE POLICY "services_insert" ON service_providers FOR INSERT
  WITH CHECK (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "services_update" ON service_providers FOR UPDATE
  USING (household_id IN (SELECT user_managed_household_ids()));
CREATE POLICY "services_delete" ON service_providers FOR DELETE
  USING (household_id IN (SELECT user_managed_household_ids()));
