-- Memberships (critical: called by every RLS policy via user_household_ids())
CREATE INDEX idx_memberships_profile_status ON household_memberships(profile_id, status);
CREATE INDEX idx_memberships_household ON household_memberships(household_id);

-- Orders
CREATE INDEX idx_orders_household ON orders(household_id);
CREATE INDEX idx_orders_placed_by ON orders(placed_by);
CREATE INDEX idx_orders_idempotency ON orders(idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_events_order ON order_events(order_id);

-- Vendor tokens (public endpoint — must be fast)
CREATE INDEX idx_tokens_token ON vendor_action_tokens(token);
CREATE INDEX idx_tokens_order ON vendor_action_tokens(order_id);

-- Vendors & products
CREATE INDEX idx_vendors_household ON vendors(household_id);
CREATE INDEX idx_products_vendor ON vendor_products(vendor_id);

-- Tasks
CREATE INDEX idx_tasks_created_by ON tasks(created_by);
CREATE INDEX idx_tasks_household ON tasks(household_id);

-- Expenses
CREATE INDEX idx_expenses_household ON expenses(household_id);
CREATE INDEX idx_expenses_created_by ON expenses(created_by);
CREATE INDEX idx_expense_photos_expense ON expense_photos(expense_id);

-- Other household-scoped tables
CREATE INDEX idx_staff_household ON staff_members(household_id);
CREATE INDEX idx_services_household ON service_providers(household_id);
CREATE INDEX idx_vehicles_household ON vehicles(household_id);
