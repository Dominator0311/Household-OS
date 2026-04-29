CREATE OR REPLACE FUNCTION rpc_setup_household(
  p_full_name TEXT, p_phone TEXT,
  p_household_name TEXT, p_address TEXT, p_city TEXT
) RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_user_id UUID;
  v_household_id UUID;
  v_existing_household_id UUID;
BEGIN
  -- Use auth.uid() instead of accepting user ID as parameter (prevents impersonation)
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Idempotency: if user already owns a household, return it instead of creating a duplicate
  SELECT hm.household_id INTO v_existing_household_id
  FROM household_memberships hm
  WHERE hm.profile_id = v_user_id AND hm.role = 'owner' AND hm.status = 'active'
  LIMIT 1;

  IF v_existing_household_id IS NOT NULL THEN
    RETURN jsonb_build_object('household_id', v_existing_household_id);
  END IF;

  -- Upsert profile
  INSERT INTO profiles (id, phone, full_name)
  VALUES (v_user_id, p_phone, p_full_name)
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

  -- Create household
  v_household_id := gen_random_uuid();
  INSERT INTO households (id, name, address, city, created_by)
  VALUES (v_household_id, p_household_name, p_address, p_city, v_user_id);

  -- Create owner membership
  INSERT INTO household_memberships (household_id, profile_id, role, status)
  VALUES (v_household_id, v_user_id, 'owner', 'active');

  RETURN jsonb_build_object('household_id', v_household_id);
END $$;

-- PostgREST only exposes functions the API roles can EXECUTE
GRANT EXECUTE ON FUNCTION rpc_setup_household(text,text,text,text,text) TO authenticated;
