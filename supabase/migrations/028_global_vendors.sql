-- Migration 028: Shift vendors/products from per-household to global
-- Vendors are now centrally managed (via Supabase Dashboard), not per-household.
-- All authenticated users can browse the global vendor catalog.

BEGIN;

-- 1. Drop existing vendor RLS policies (they reference household_id)
DROP POLICY IF EXISTS "vendors_select" ON vendors;
DROP POLICY IF EXISTS "vendors_insert" ON vendors;
DROP POLICY IF EXISTS "vendors_update" ON vendors;
DROP POLICY IF EXISTS "vendors_delete" ON vendors;

-- 2. Drop existing vendor_products RLS policies (they chain through vendors.household_id)
DROP POLICY IF EXISTS "products_select" ON vendor_products;
DROP POLICY IF EXISTS "products_insert" ON vendor_products;
DROP POLICY IF EXISTS "products_update" ON vendor_products;
DROP POLICY IF EXISTS "products_delete" ON vendor_products;

-- 3. Clean up existing test/seed data (dev only — no prod data exists yet)
-- Must delete in FK order: order_items/events/tokens cascade from orders,
-- then vendor_products, then vendors.
DELETE FROM order_items;
DELETE FROM vendor_action_tokens;
DELETE FROM order_events;
DELETE FROM orders;
DELETE FROM vendor_products;
DELETE FROM vendors;

-- 4. Drop household-specific columns from vendors
ALTER TABLE vendors DROP COLUMN household_id;
ALTER TABLE vendors DROP COLUMN is_favorite;
ALTER TABLE vendors DROP COLUMN notes;

-- 5. Create new global RLS policies for vendors
-- All authenticated users can read; no client writes (admin via service_role/Dashboard)
CREATE POLICY "vendors_select_global" ON vendors FOR SELECT
  TO authenticated
  USING (true);

-- 6. Create new global RLS policies for vendor_products
CREATE POLICY "products_select_global" ON vendor_products FOR SELECT
  TO authenticated
  USING (true);

-- 7. Update rpc_place_order: remove household-vendor ownership check
CREATE OR REPLACE FUNCTION rpc_place_order(
  p_household_id UUID,
  p_vendor_id UUID,
  p_placed_by UUID,
  p_items JSONB,
  p_delivery_notes TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_order_id UUID;
  v_vendor_name TEXT;
  v_total NUMERIC(10,2) := 0;
  v_item JSONB;
  v_item_total NUMERIC(10,2);
  v_tokens JSONB := '[]'::JSONB;
  v_token_record RECORD;
  v_existing JSONB;
  v_membership_count INT;
BEGIN
  -- Guard: p_placed_by must match auth.uid() when called by authenticated user
  -- (When called via service_role from Edge Function, auth.uid() is NULL — skip check)
  IF v_caller IS NOT NULL AND p_placed_by != v_caller THEN
    RAISE EXCEPTION 'Cannot place orders on behalf of another user';
  END IF;

  -- Validate items array is non-empty
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- Validate each item has positive price and quantity
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    IF (v_item->>'unit_price')::NUMERIC <= 0 THEN
      RAISE EXCEPTION 'Item price must be positive';
    END IF;
    IF (v_item->>'quantity')::NUMERIC <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be positive';
    END IF;
    IF v_item->>'name' IS NULL OR length(trim(v_item->>'name')) = 0 THEN
      RAISE EXCEPTION 'Item name is required';
    END IF;
  END LOOP;

  -- Verify p_placed_by is a member of the specified household
  SELECT COUNT(*) INTO v_membership_count
  FROM household_memberships
  WHERE profile_id = p_placed_by
    AND household_id = p_household_id
    AND status = 'active';
  IF v_membership_count = 0 THEN
    RAISE EXCEPTION 'Not a member of this household';
  END IF;

  -- Idempotency check with row lock to prevent race condition
  IF p_idempotency_key IS NOT NULL THEN
    SELECT jsonb_build_object('order_id', id, 'total_amount', total_amount, 'status', 'existing')
    INTO v_existing
    FROM orders WHERE idempotency_key = p_idempotency_key
    FOR UPDATE;
    IF v_existing IS NOT NULL THEN
      RETURN v_existing;
    END IF;
  END IF;

  -- Get vendor name (global vendor catalog — no household ownership check)
  SELECT name INTO v_vendor_name
  FROM vendors
  WHERE id = p_vendor_id AND is_active = true;
  IF v_vendor_name IS NULL THEN
    RAISE EXCEPTION 'Vendor not found or inactive';
  END IF;

  -- Create order
  v_order_id := gen_random_uuid();
  INSERT INTO orders (id, household_id, vendor_id, vendor_name, placed_by, status, delivery_notes, idempotency_key)
  VALUES (v_order_id, p_household_id, p_vendor_id, v_vendor_name, v_caller, 'submitted', p_delivery_notes, p_idempotency_key);

  -- Insert order items and compute total
  v_total := 0;
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_item_total := (v_item->>'unit_price')::NUMERIC * (v_item->>'quantity')::NUMERIC;
    v_total := v_total + v_item_total;

    INSERT INTO order_items (order_id, product_id, name, quantity, unit_price, unit)
    VALUES (
      v_order_id,
      (v_item->>'product_id')::UUID,
      v_item->>'name',
      (v_item->>'quantity')::NUMERIC,
      (v_item->>'unit_price')::NUMERIC,
      v_item->>'unit'
    );
  END LOOP;

  -- Update total
  UPDATE orders SET total_amount = v_total WHERE id = v_order_id;

  -- Generate 3 action tokens
  FOR v_token_record IN
    INSERT INTO vendor_action_tokens (order_id, action)
    VALUES
      (v_order_id, 'accept'),
      (v_order_id, 'out_for_delivery'),
      (v_order_id, 'delivered')
    RETURNING action, token
  LOOP
    v_tokens := v_tokens || jsonb_build_object('action', v_token_record.action, 'token', v_token_record.token);
  END LOOP;

  -- Log event
  INSERT INTO order_events (order_id, event_type)
  VALUES (v_order_id, 'order_submitted');

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'total_amount', v_total,
    'vendor_name', v_vendor_name,
    'tokens', v_tokens,
    'status', 'created'
  );
END $$;

COMMIT;
