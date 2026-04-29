CREATE OR REPLACE FUNCTION rpc_vendor_action(p_token TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_token_row RECORD;
  v_order RECORD;
  v_expected_status TEXT;
  v_new_status TEXT;
BEGIN
  -- Find token
  SELECT * INTO v_token_row FROM vendor_action_tokens WHERE token = p_token;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('result', 'not_found');
  END IF;

  -- Check already used
  IF v_token_row.used_at IS NOT NULL THEN
    RETURN jsonb_build_object('result', 'already_used');
  END IF;

  -- Check expired
  IF v_token_row.expires_at < now() THEN
    RETURN jsonb_build_object('result', 'expired');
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
      RETURN jsonb_build_object('result', 'invalid_action');
  END CASE;

  -- Verify current order status
  SELECT * INTO v_order FROM orders WHERE id = v_token_row.order_id FOR UPDATE;
  IF v_order.status != v_expected_status THEN
    RETURN jsonb_build_object('result', 'invalid_transition', 'current_status', v_order.status);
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

-- vendor_action is called via Edge Function (service_role), but grant to anon
-- for the public vendor action link flow
GRANT EXECUTE ON FUNCTION rpc_vendor_action(text) TO anon, authenticated;
