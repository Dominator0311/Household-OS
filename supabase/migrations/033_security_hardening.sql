-- Phase 8 Security Hardening
-- Fixes: price validation, item limits, remove p_placed_by, generic error codes

-- 1. Replace rpc_place_order: use auth.uid() directly, validate prices from DB, limit items
CREATE OR REPLACE FUNCTION rpc_place_order(
  p_household_id UUID,
  p_vendor_id UUID,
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
  v_db_price NUMERIC(10,2);
  v_db_product_vendor UUID;
  v_existing JSONB;
  v_membership_count INT;
BEGIN
  -- Validate items array
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- DoS prevention: limit items count
  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Too many items in order (max 100)';
  END IF;

  -- Validate each item structure and quantity
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    IF (v_item->>'quantity')::NUMERIC <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be positive';
    END IF;
    IF (v_item->>'quantity')::NUMERIC > 9999 THEN
      RAISE EXCEPTION 'Item quantity too large (max 9999)';
    END IF;
    IF v_item->>'name' IS NULL OR length(trim(v_item->>'name')) = 0 THEN
      RAISE EXCEPTION 'Item name is required';
    END IF;
    IF v_item->>'product_id' IS NULL THEN
      RAISE EXCEPTION 'Item product_id is required';
    END IF;

    -- Verify product belongs to the specified vendor and get real price
    SELECT price, vendor_id INTO v_db_price, v_db_product_vendor
    FROM vendor_products
    WHERE id = (v_item->>'product_id')::UUID AND is_active = true;

    IF v_db_price IS NULL THEN
      RAISE EXCEPTION 'Product not found: %', v_item->>'product_id';
    END IF;
    IF v_db_product_vendor != p_vendor_id THEN
      RAISE EXCEPTION 'Product does not belong to specified vendor';
    END IF;
    -- Reject if client price differs from DB price (small float tolerance)
    IF ABS((v_item->>'unit_price')::NUMERIC - v_db_price) > 0.01 THEN
      RAISE EXCEPTION 'Price mismatch for product %', v_item->>'name';
    END IF;
  END LOOP;

  -- Verify caller is a member of the specified household
  SELECT COUNT(*) INTO v_membership_count
  FROM household_memberships
  WHERE profile_id = v_caller
    AND household_id = p_household_id
    AND status = 'active';
  IF v_membership_count = 0 THEN
    RAISE EXCEPTION 'Not a member of this household';
  END IF;

  -- Idempotency check with row lock
  IF p_idempotency_key IS NOT NULL THEN
    SELECT jsonb_build_object('order_id', id, 'total_amount', total_amount, 'status', 'existing')
    INTO v_existing
    FROM orders WHERE idempotency_key = p_idempotency_key
    FOR UPDATE;
    IF v_existing IS NOT NULL THEN
      RETURN v_existing;
    END IF;
  END IF;

  -- Get vendor name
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

  -- Insert order items using DB price (not client-supplied)
  v_total := 0;
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT price INTO v_db_price FROM vendor_products WHERE id = (v_item->>'product_id')::UUID;
    v_item_total := v_db_price * (v_item->>'quantity')::NUMERIC;
    v_total := v_total + v_item_total;

    INSERT INTO order_items (order_id, product_id, name, quantity, unit_price, unit)
    VALUES (
      v_order_id,
      (v_item->>'product_id')::UUID,
      v_item->>'name',
      (v_item->>'quantity')::NUMERIC,
      v_db_price,
      v_item->>'unit'
    );
  END LOOP;

  -- Update total
  UPDATE orders SET total_amount = v_total WHERE id = v_order_id;

  -- Generate action tokens (server-side only — not returned to client)
  INSERT INTO vendor_action_tokens (order_id, action)
  VALUES
    (v_order_id, 'accept'),
    (v_order_id, 'out_for_delivery'),
    (v_order_id, 'delivered');

  -- Log event
  INSERT INTO order_events (order_id, event_type)
  VALUES (v_order_id, 'order_submitted');

  -- Return order info WITHOUT tokens (Edge Function reads tokens separately)
  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'total_amount', v_total,
    'vendor_name', v_vendor_name,
    'status', 'created'
  );
END $$;

-- 2. Replace rpc_vendor_action: return generic error for all failure cases
CREATE OR REPLACE FUNCTION rpc_vendor_action(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_token_row RECORD;
  v_order RECORD;
  v_expected_status TEXT;
  v_new_status TEXT;
BEGIN
  -- Find and lock token row
  SELECT * INTO v_token_row FROM vendor_action_tokens WHERE token = p_token FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('result', 'invalid');
  END IF;

  -- Check already used or expired — same generic error
  IF v_token_row.used_at IS NOT NULL OR v_token_row.expires_at < now() THEN
    RETURN jsonb_build_object('result', 'invalid');
  END IF;

  -- Determine expected current status and new status
  CASE v_token_row.action
    WHEN 'accept' THEN
      v_expected_status := 'submitted';
      v_new_status := 'accepted';
    WHEN 'out_for_delivery' THEN
      v_expected_status := 'accepted';
      v_new_status := 'out_for_delivery';
    WHEN 'delivered' THEN
      v_expected_status := 'out_for_delivery';
      v_new_status := 'delivered';
    ELSE
      RETURN jsonb_build_object('result', 'invalid');
  END CASE;

  -- Verify current order status
  SELECT * INTO v_order FROM orders WHERE id = v_token_row.order_id FOR UPDATE;
  IF v_order.status != v_expected_status THEN
    RETURN jsonb_build_object('result', 'invalid');
  END IF;

  -- Mark token used
  UPDATE vendor_action_tokens SET used_at = now() WHERE id = v_token_row.id;

  -- Update order status
  UPDATE orders SET status = v_new_status, status_updated_at = now() WHERE id = v_order.id;

  -- Log event
  INSERT INTO order_events (order_id, event_type, metadata)
  VALUES (v_order.id, 'vendor_' || v_token_row.action, jsonb_build_object('token_id', v_token_row.id));

  RETURN jsonb_build_object(
    'result', 'success',
    'order_id', v_order.id,
    'new_status', v_new_status,
    'vendor_name', v_order.vendor_name
  );
END $$;

-- 3. DB hardening: missing indexes and grants
CREATE INDEX IF NOT EXISTS idx_hm_household_status ON household_memberships(household_id, status);

-- Ensure helper functions are executable by authenticated users
GRANT EXECUTE ON FUNCTION user_household_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION user_managed_household_ids() TO authenticated;
