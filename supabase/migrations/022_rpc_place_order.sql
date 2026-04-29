CREATE OR REPLACE FUNCTION rpc_place_order(
  p_household_id UUID,
  p_vendor_id UUID,
  p_placed_by UUID,
  p_items JSONB,
  p_delivery_notes TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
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
  -- Verify caller is a member of the specified household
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

  -- Get vendor name and verify vendor belongs to this household
  SELECT name INTO v_vendor_name
  FROM vendors
  WHERE id = p_vendor_id AND household_id = p_household_id AND is_active = true;
  IF v_vendor_name IS NULL THEN
    RAISE EXCEPTION 'Vendor not found or not in this household';
  END IF;

  -- Create order
  v_order_id := gen_random_uuid();
  INSERT INTO orders (id, household_id, vendor_id, vendor_name, placed_by, status, delivery_notes, idempotency_key)
  VALUES (v_order_id, p_household_id, p_vendor_id, v_vendor_name, p_placed_by, 'submitted', p_delivery_notes, p_idempotency_key);

  -- Insert order items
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

GRANT EXECUTE ON FUNCTION rpc_place_order(uuid,uuid,uuid,jsonb,text,text) TO authenticated;
