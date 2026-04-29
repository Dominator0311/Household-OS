-- Edge Function Identity Pattern hardening
--
-- Context: Edge Functions must propagate the user JWT (anon key + forwarded
-- Authorization header) when calling user-scoped RPCs, so that auth.uid()
-- resolves correctly inside the function. The previous code path called
-- rpc_place_order via a service_role client, which made auth.uid() NULL and
-- caused every checkout to fail with "Not a member of this household" — the
-- error was opaque because the membership lookup silently returned 0 rows.
--
-- This migration:
--   1. Adds a hard NULL-check at the top of rpc_place_order so the next time
--      someone wires an Edge Function up wrong it fails LOUDLY with a clear
--      message instead of masquerading as a membership failure.
--   2. Introduces rpc_cancel_order so cancellation flows identity through the
--      database (auth.uid()) instead of hand-rolled JS guards in the Edge
--      Function — same architectural pattern as rpc_place_order.

-- ═══════════════════════════════════════════════════════════════
-- 1. Defense-in-depth: rpc_place_order requires authenticated caller
-- ═══════════════════════════════════════════════════════════════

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
  -- Hard guard: this RPC is user-scoped. If auth.uid() is NULL the caller is
  -- either an unauthenticated client or an Edge Function that forgot to
  -- forward the user JWT. Fail loudly.
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'authentication required: rpc_place_order requires a user JWT'
      USING ERRCODE = '28000';
  END IF;

  -- Validate items array
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item';
  END IF;

  -- DoS prevention: limit items count
  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Too many items in order (max 100)';
  END IF;

  -- Validate each item structure, quantity, and price-vs-DB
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

    SELECT price, vendor_id INTO v_db_price, v_db_product_vendor
    FROM vendor_products
    WHERE id = (v_item->>'product_id')::UUID AND is_active = true;

    IF v_db_price IS NULL THEN
      RAISE EXCEPTION 'Product not found: %', v_item->>'product_id';
    END IF;
    IF v_db_product_vendor != p_vendor_id THEN
      RAISE EXCEPTION 'Product does not belong to specified vendor';
    END IF;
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

  SELECT name INTO v_vendor_name
  FROM vendors
  WHERE id = p_vendor_id AND is_active = true;
  IF v_vendor_name IS NULL THEN
    RAISE EXCEPTION 'Vendor not found or inactive';
  END IF;

  v_order_id := gen_random_uuid();
  INSERT INTO orders (id, household_id, vendor_id, vendor_name, placed_by, status, delivery_notes, idempotency_key)
  VALUES (v_order_id, p_household_id, p_vendor_id, v_vendor_name, v_caller, 'submitted', p_delivery_notes, p_idempotency_key);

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

  UPDATE orders SET total_amount = v_total WHERE id = v_order_id;

  INSERT INTO vendor_action_tokens (order_id, action)
  VALUES
    (v_order_id, 'accept'),
    (v_order_id, 'out_for_delivery'),
    (v_order_id, 'delivered');

  INSERT INTO order_events (order_id, event_type)
  VALUES (v_order_id, 'order_submitted');

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'total_amount', v_total,
    'vendor_name', v_vendor_name,
    'status', 'created'
  );
END $$;

GRANT EXECUTE ON FUNCTION rpc_place_order(uuid,uuid,jsonb,text,text) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 2. rpc_cancel_order — identity flows through auth.uid(), not JS guards
-- ═══════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION rpc_cancel_order(
  p_order_id UUID
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_caller UUID := auth.uid();
  v_order RECORD;
  v_membership_count INT;
  v_updated_count INT;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'authentication required: rpc_cancel_order requires a user JWT'
      USING ERRCODE = '28000';
  END IF;

  SELECT id, status, household_id INTO v_order
  FROM orders
  WHERE id = p_order_id;

  IF v_order.id IS NULL THEN
    RAISE EXCEPTION 'Order not found' USING ERRCODE = 'P0002';
  END IF;

  -- Membership check via auth.uid() — single source of truth
  SELECT COUNT(*) INTO v_membership_count
  FROM household_memberships
  WHERE profile_id = v_caller
    AND household_id = v_order.household_id
    AND status = 'active';
  IF v_membership_count = 0 THEN
    RAISE EXCEPTION 'Not authorized to cancel this order';
  END IF;

  IF v_order.status != 'submitted' THEN
    RAISE EXCEPTION 'Cannot cancel: order is already %', v_order.status
      USING ERRCODE = 'P0001';
  END IF;

  -- TOCTOU-safe: re-check status in WHERE
  UPDATE orders
     SET status = 'cancelled',
         status_updated_at = now()
   WHERE id = p_order_id
     AND status = 'submitted';

  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  IF v_updated_count = 0 THEN
    RAISE EXCEPTION 'Order status changed before cancellation could complete'
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO order_events (order_id, event_type, metadata)
  VALUES (p_order_id, 'order_cancelled', jsonb_build_object('cancelled_by', v_caller));

  RETURN jsonb_build_object('success', true, 'order_id', p_order_id);
END $$;

GRANT EXECUTE ON FUNCTION rpc_cancel_order(uuid) TO authenticated;
