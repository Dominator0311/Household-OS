-- Audit 2026-04-07 — Database hardening pass
--
-- Single migration covering Tier 2 Session A.1 items from
-- docs/audit-2026-04-07.md. Each section is independently idempotent and
-- safe to re-run. Order matters in only one place: section 1 (rpc_place_order
-- redefinition with the CRIT-02 double-fetch fix) must come before section 2
-- (SET search_path on every SECURITY DEFINER function), because section 2
-- references the function we just rewrote.
--
-- Sections:
--   1. Fix rpc_place_order insert-loop double-fetch (CRIT-02 db) and add
--      design comment to rpc_cancel_order (CRIT-2 sec — intentional design)
--   2. Lock SET search_path on every SECURITY DEFINER function (HIGH-03 db)
--   3. Replace bare auth.uid() with (SELECT auth.uid()) in 15 RLS policies
--      (HIGH-01 db)
--   4. Revoke rpc_vendor_action EXECUTE from authenticated (CRIT-01 db /
--      HIGH-5 sec)
--   5. CHECK constraints on text length (profiles.full_name, households.*),
--      idempotency_key length, vendor_action_tokens.token format
--      (HIGH-3 sec / MED-09 db, HIGH-06 db, HIGH-07 db)
--   6. CHECK constraints on numeric ranges (expenses.amount > 0, vendor and
--      service_provider rating in 0..5) (MED-02 db, MED-03 db)
--   7. rpc_setup_household: read phone from auth.users instead of trusting
--      client parameter (MED-5 sec) and add length guards (HIGH-3 sec)

-- ═══════════════════════════════════════════════════════════════
-- 1. rpc_place_order — eliminate insert-loop double-fetch (CRIT-02)
-- ═══════════════════════════════════════════════════════════════
--
-- Previously: the validation loop fetched price + vendor_id with the
-- `is_active = true` filter, then the insert loop re-fetched price WITHOUT
-- that filter. Between the two loops, an admin could disable a product or
-- delete it; the second fetch would either return the wrong row or return
-- NULL. NULL × quantity = NULL, and order_items.unit_price is NOT NULL,
-- so the transaction would fail mid-flight in an inconsistent state.
--
-- Fix: build a v_validated_items JSONB array during the validation loop
-- that carries the authoritative DB price for each line item. The insert
-- loop reads from v_validated_items and never queries vendor_products
-- again. Single source of truth, no TOCTOU window.
--
-- Also: this redefinition keeps every other behavior of migration 036
-- (auth.uid() NULL tripwire, item count limit, quantity bounds, vendor
-- ownership check, household membership check, idempotency dedup with
-- FOR UPDATE). The diff is purely the validated-items accumulator.

CREATE OR REPLACE FUNCTION rpc_place_order(
  p_household_id UUID,
  p_vendor_id UUID,
  p_items JSONB,
  p_delivery_notes TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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
  v_validated_items JSONB := '[]'::jsonb;
BEGIN
  -- Hard guard: this RPC is user-scoped. If auth.uid() is NULL the caller is
  -- either an unauthenticated client or an Edge Function that forgot to
  -- forward the user JWT. Fail loudly with errcode 28000.
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'authentication required: rpc_place_order requires a user JWT'
      USING ERRCODE = '28000';
  END IF;

  -- Validate items array
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order must contain at least one item' USING ERRCODE = 'P0001';
  END IF;

  -- DoS prevention: limit items count
  IF jsonb_array_length(p_items) > 100 THEN
    RAISE EXCEPTION 'Too many items in order (max 100)' USING ERRCODE = 'P0001';
  END IF;

  -- Validate each item, capture authoritative DB price for the insert loop
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    IF (v_item->>'quantity')::NUMERIC <= 0 THEN
      RAISE EXCEPTION 'Item quantity must be positive' USING ERRCODE = 'P0001';
    END IF;
    IF (v_item->>'quantity')::NUMERIC > 9999 THEN
      RAISE EXCEPTION 'Item quantity too large (max 9999)' USING ERRCODE = 'P0001';
    END IF;
    IF v_item->>'name' IS NULL OR length(trim(v_item->>'name')) = 0 THEN
      RAISE EXCEPTION 'Item name is required' USING ERRCODE = 'P0001';
    END IF;
    IF v_item->>'product_id' IS NULL THEN
      RAISE EXCEPTION 'Item product_id is required' USING ERRCODE = 'P0001';
    END IF;

    SELECT price, vendor_id INTO v_db_price, v_db_product_vendor
    FROM vendor_products
    WHERE id = (v_item->>'product_id')::UUID AND is_active = true;

    IF v_db_price IS NULL THEN
      RAISE EXCEPTION 'Product not found: %', v_item->>'product_id' USING ERRCODE = 'P0001';
    END IF;
    IF v_db_product_vendor != p_vendor_id THEN
      RAISE EXCEPTION 'Product does not belong to specified vendor' USING ERRCODE = 'P0001';
    END IF;
    IF ABS((v_item->>'unit_price')::NUMERIC - v_db_price) > 0.01 THEN
      RAISE EXCEPTION 'Price mismatch for product %', v_item->>'name' USING ERRCODE = 'P0001';
    END IF;

    -- Capture validated row with the DB-authoritative price. The insert
    -- loop reads from this accumulator and never re-queries vendor_products,
    -- closing the TOCTOU window between validation and insert.
    v_validated_items := v_validated_items || jsonb_build_object(
      'product_id', v_item->>'product_id',
      'name', v_item->>'name',
      'quantity', (v_item->>'quantity')::NUMERIC,
      'unit', v_item->>'unit',
      'db_price', v_db_price
    );
  END LOOP;

  -- Verify caller is a member of the specified household
  SELECT COUNT(*) INTO v_membership_count
  FROM household_memberships
  WHERE profile_id = v_caller
    AND household_id = p_household_id
    AND status = 'active';
  IF v_membership_count = 0 THEN
    RAISE EXCEPTION 'Not a member of this household' USING ERRCODE = 'P0001';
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
    RAISE EXCEPTION 'Vendor not found or inactive' USING ERRCODE = 'P0001';
  END IF;

  v_order_id := gen_random_uuid();
  INSERT INTO orders (id, household_id, vendor_id, vendor_name, placed_by, status, delivery_notes, idempotency_key)
  VALUES (v_order_id, p_household_id, p_vendor_id, v_vendor_name, v_caller, 'submitted', p_delivery_notes, p_idempotency_key);

  -- Insert order items from the validated accumulator. No second fetch.
  v_total := 0;
  FOR v_item IN SELECT * FROM jsonb_array_elements(v_validated_items)
  LOOP
    v_db_price := (v_item->>'db_price')::NUMERIC;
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

  -- Return the validated items in the response payload so the Edge Function
  -- can build the vendor SMS from authoritative DB prices instead of the
  -- client-supplied request body (security MED-10 db). This eliminates the
  -- silent ₹0.005-rounding gap that existed when the SMS used client prices.
  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'total_amount', v_total,
    'vendor_name', v_vendor_name,
    'status', 'created',
    'items', v_validated_items
  );
END $$;

GRANT EXECUTE ON FUNCTION rpc_place_order(uuid,uuid,jsonb,text,text) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- rpc_cancel_order — generic error message + design comment
-- ═══════════════════════════════════════════════════════════════
--
-- Two changes from migration 036:
--
-- (a) The "Cannot cancel: order is already %" RAISE EXCEPTION used to
--     interpolate the actual order status into the error string, which
--     was then propagated to the client by the cancel-order Edge Function.
--     This leaked backend state to API callers (security HIGH-04 db /
--     MED-3 sec). Replaced with a generic message.
--
-- (b) Documentation comment recording that ANY active household member can
--     cancel a submitted order (security CRIT-2 — intentional design). The
--     audit agent flagged this as a missing per-user check; we deliberately
--     do not require placed_by = auth.uid() because households are trusted
--     units and cancellation is a household-level capability.

CREATE OR REPLACE FUNCTION rpc_cancel_order(
  p_order_id UUID
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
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

  -- DESIGN INTENT: any active member of the order's household may cancel.
  -- We deliberately do NOT check `placed_by = v_caller`. Cancellation is a
  -- household-level capability, not a per-user one — multi-member households
  -- (owner + spouse + adult child) all share order management responsibilities.
  -- See docs/audit-2026-04-07.md Tier 5 (decision log) for the full rationale.
  SELECT COUNT(*) INTO v_membership_count
  FROM household_memberships
  WHERE profile_id = v_caller
    AND household_id = v_order.household_id
    AND status = 'active';
  IF v_membership_count = 0 THEN
    RAISE EXCEPTION 'Not authorized to cancel this order' USING ERRCODE = 'P0001';
  END IF;

  -- Generic message: do NOT interpolate v_order.status. The client can
  -- re-fetch the order to discover the actual current state if needed.
  IF v_order.status != 'submitted' THEN
    RAISE EXCEPTION 'Order cannot be cancelled in its current state'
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

-- ═══════════════════════════════════════════════════════════════
-- 2. SET search_path on every SECURITY DEFINER function (HIGH-03 db)
-- ═══════════════════════════════════════════════════════════════
--
-- All SECURITY DEFINER functions run with the privileges of their definer
-- (postgres / superuser in Supabase). Without an explicit search_path, an
-- attacker who can create objects in a schema that appears earlier in the
-- search_path than `public` could shadow built-in functions or tables and
-- execute code under elevated privileges. This is a known Postgres
-- hardening requirement.
--
-- Note: rpc_place_order and rpc_cancel_order are already locked above (in
-- their CREATE OR REPLACE definitions in section 1). The remaining four
-- need the same treatment: user_household_ids, user_managed_household_ids,
-- rpc_vendor_action, rpc_setup_household. We use ALTER FUNCTION (rather
-- than re-CREATE) so we do not have to duplicate the function bodies.

ALTER FUNCTION user_household_ids() SET search_path = public, pg_temp;
ALTER FUNCTION user_managed_household_ids() SET search_path = public, pg_temp;
ALTER FUNCTION rpc_vendor_action(text) SET search_path = public, pg_temp;
-- rpc_setup_household is re-defined in section 7 below (with the phone fix
-- + length guards), so its SET search_path is in that CREATE OR REPLACE.

-- ═══════════════════════════════════════════════════════════════
-- 3. (SELECT auth.uid()) in RLS policies (HIGH-01 db)
-- ═══════════════════════════════════════════════════════════════
--
-- Bare auth.uid() in a USING/WITH CHECK clause is re-evaluated per row.
-- Wrapping it in a subquery — (SELECT auth.uid()) — lets the planner cache
-- the result for the entire statement. For tables that are filtered by
-- household with hundreds of rows per query (orders, expenses), this is
-- a real perf win.
--
-- Migration 034 already applied this pattern to two policies
-- (photos_insert, profiles_select_household). The remaining policies in
-- migration 020 + the expense policies redefined in migration 030 still
-- use the bare form. We DROP and recreate each one.

-- profiles
DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
  USING (id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  USING (id = (SELECT auth.uid()));

-- households
DROP POLICY IF EXISTS "households_insert" ON households;
CREATE POLICY "households_insert" ON households FOR INSERT
  WITH CHECK (created_by = (SELECT auth.uid()));

-- household_memberships
DROP POLICY IF EXISTS "memberships_insert" ON household_memberships;
CREATE POLICY "memberships_insert" ON household_memberships FOR INSERT
  WITH CHECK (household_id IN (
    SELECT household_id FROM household_memberships
    WHERE profile_id = (SELECT auth.uid()) AND status = 'active' AND role = 'owner'
  ));

DROP POLICY IF EXISTS "memberships_update" ON household_memberships;
CREATE POLICY "memberships_update" ON household_memberships FOR UPDATE
  USING (household_id IN (
    SELECT household_id FROM household_memberships
    WHERE profile_id = (SELECT auth.uid()) AND status = 'active' AND role = 'owner'
  ));

DROP POLICY IF EXISTS "memberships_delete" ON household_memberships;
CREATE POLICY "memberships_delete" ON household_memberships FOR DELETE
  USING (household_id IN (
    SELECT household_id FROM household_memberships
    WHERE profile_id = (SELECT auth.uid()) AND status = 'active' AND role = 'owner'
  ));

-- orders
DROP POLICY IF EXISTS "orders_insert" ON orders;
CREATE POLICY "orders_insert" ON orders FOR INSERT
  WITH CHECK (placed_by = (SELECT auth.uid())
    AND household_id IN (SELECT user_household_ids()));

-- expenses (insert from migration 020, update/delete from migration 030)
DROP POLICY IF EXISTS "expenses_insert" ON expenses;
CREATE POLICY "expenses_insert" ON expenses FOR INSERT
  WITH CHECK (created_by = (SELECT auth.uid())
    AND household_id IN (SELECT user_household_ids()));

DROP POLICY IF EXISTS "expenses_update" ON expenses;
CREATE POLICY "expenses_update" ON expenses FOR UPDATE
  USING (created_by = (SELECT auth.uid())
    AND household_id IN (SELECT user_household_ids()));

DROP POLICY IF EXISTS "expenses_delete" ON expenses;
CREATE POLICY "expenses_delete" ON expenses FOR DELETE
  USING (created_by = (SELECT auth.uid())
    AND household_id IN (SELECT user_household_ids()));

-- expense_photos (delete only — insert was already updated in migration 034)
DROP POLICY IF EXISTS "photos_delete" ON expense_photos;
CREATE POLICY "photos_delete" ON expense_photos FOR DELETE
  USING (expense_id IN (
    SELECT id FROM expenses WHERE created_by = (SELECT auth.uid())
  ));

-- tasks (creator-private)
DROP POLICY IF EXISTS "tasks_select" ON tasks;
CREATE POLICY "tasks_select" ON tasks FOR SELECT
  USING (created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS "tasks_insert" ON tasks;
CREATE POLICY "tasks_insert" ON tasks FOR INSERT
  WITH CHECK (created_by = (SELECT auth.uid())
    AND household_id IN (SELECT user_household_ids()));

DROP POLICY IF EXISTS "tasks_update" ON tasks;
CREATE POLICY "tasks_update" ON tasks FOR UPDATE
  USING (created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS "tasks_delete" ON tasks;
CREATE POLICY "tasks_delete" ON tasks FOR DELETE
  USING (created_by = (SELECT auth.uid()));

-- ═══════════════════════════════════════════════════════════════
-- 4. Revoke rpc_vendor_action from authenticated (CRIT-01 db / HIGH-5 sec)
-- ═══════════════════════════════════════════════════════════════
--
-- Migration 023 granted EXECUTE to both anon and authenticated. Migration 034
-- only revoked from anon. The authenticated grant has been live this whole
-- time, meaning any logged-in user could call rpc_vendor_action directly via
-- PostgREST and bypass the vendor-action Edge Function's rate limiter.
--
-- The intended access path is: vendor SMS link → Edge Function → service_role
-- client → RPC. service_role bypasses RLS and ignores PostgREST grants, so
-- this revoke does not affect the legitimate flow.

REVOKE EXECUTE ON FUNCTION rpc_vendor_action(text) FROM authenticated;

-- ═══════════════════════════════════════════════════════════════
-- 5a. Text length CHECK constraints (HIGH-3 sec / MED-09 db)
-- ═══════════════════════════════════════════════════════════════
--
-- Without these, a user could submit a 1MB string as their full_name or
-- household name. Storage abuse + slow queries on indexed text fields.
-- 200-char cap is generous (longer than any real-world name) but tight
-- enough to prevent abuse.

ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS chk_profile_full_name_length;
ALTER TABLE profiles
  ADD CONSTRAINT chk_profile_full_name_length
  CHECK (char_length(full_name) BETWEEN 1 AND 200);

ALTER TABLE households
  DROP CONSTRAINT IF EXISTS chk_household_name_length;
ALTER TABLE households
  ADD CONSTRAINT chk_household_name_length
  CHECK (char_length(name) BETWEEN 1 AND 200);

ALTER TABLE households
  DROP CONSTRAINT IF EXISTS chk_household_address_length;
ALTER TABLE households
  ADD CONSTRAINT chk_household_address_length
  CHECK (address IS NULL OR char_length(address) <= 500);

ALTER TABLE households
  DROP CONSTRAINT IF EXISTS chk_household_city_length;
ALTER TABLE households
  ADD CONSTRAINT chk_household_city_length
  CHECK (city IS NULL OR char_length(city) <= 100);

-- ═══════════════════════════════════════════════════════════════
-- 5b. idempotency_key length CHECK (HIGH-06 db)
-- ═══════════════════════════════════════════════════════════════
--
-- The unique index on orders.idempotency_key has no length cap. A client
-- could send a multi-MB key and bloat the index. UUID v4 strings are 36
-- chars; 128 covers any realistic case generously.

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS chk_idempotency_key_length;
ALTER TABLE orders
  ADD CONSTRAINT chk_idempotency_key_length
  CHECK (idempotency_key IS NULL OR char_length(idempotency_key) <= 128);

-- ═══════════════════════════════════════════════════════════════
-- 5c. vendor_action_tokens.token format CHECK (HIGH-07 db)
-- ═══════════════════════════════════════════════════════════════
--
-- The default DEFAULT in migration 009 produces a 64-char hex string from
-- encode(gen_random_bytes(32), 'hex'). Pin the format so any future seed,
-- backfill, or test path that inserts directly cannot use a different shape.

ALTER TABLE vendor_action_tokens
  DROP CONSTRAINT IF EXISTS chk_token_format;
ALTER TABLE vendor_action_tokens
  ADD CONSTRAINT chk_token_format
  CHECK (char_length(token) = 64 AND token ~ '^[0-9a-f]{64}$');

-- ═══════════════════════════════════════════════════════════════
-- 6. Numeric range CHECKs (MED-02 db, MED-03 db)
-- ═══════════════════════════════════════════════════════════════

-- expenses.amount must be positive (no zero or negative)
ALTER TABLE expenses
  DROP CONSTRAINT IF EXISTS chk_expense_amount_positive;
ALTER TABLE expenses
  ADD CONSTRAINT chk_expense_amount_positive
  CHECK (amount > 0);

-- vendors.rating in [0, 5] (was unbounded NUMERIC(2,1) which allows -9.9..9.9)
ALTER TABLE vendors
  DROP CONSTRAINT IF EXISTS chk_vendor_rating_range;
ALTER TABLE vendors
  ADD CONSTRAINT chk_vendor_rating_range
  CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5));

-- service_providers.rating in [0, 5] (same shape, same fix)
ALTER TABLE service_providers
  DROP CONSTRAINT IF EXISTS chk_service_rating_range;
ALTER TABLE service_providers
  ADD CONSTRAINT chk_service_rating_range
  CHECK (rating IS NULL OR (rating >= 0 AND rating <= 5));

-- ═══════════════════════════════════════════════════════════════
-- 7. rpc_setup_household — read phone from auth.users + length guards
-- ═══════════════════════════════════════════════════════════════
--
-- Two changes from migration 021:
--
-- (a) Phone is now read from auth.users.phone instead of trusted from the
--     client parameter (MED-5 sec). Previously a user signing in with
--     phone +91A could register their profile.phone as +91B, breaking the
--     phone-to-profile binding that staff and vendors rely on. The
--     p_phone parameter is kept for backwards compatibility but ignored
--     (logged in a comment so future maintainers know to remove it).
--
-- (b) Length guards on every text input (HIGH-3 sec). Catches the abuse
--     case before it hits the new CHECK constraints in section 5a, and
--     produces a friendlier error code.
--
-- Also: SET search_path is locked here (this CREATE OR REPLACE replaces
-- the migration 021 definition).

CREATE OR REPLACE FUNCTION rpc_setup_household(
  p_full_name TEXT,
  p_phone TEXT,  -- IGNORED: phone is read from auth.users.phone instead. Kept for API compatibility.
  p_household_name TEXT,
  p_address TEXT,
  p_city TEXT
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_user_phone TEXT;
  v_household_id UUID;
  v_existing_household_id UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '28000';
  END IF;

  -- Length guards: friendlier failure than hitting the table CHECK constraints.
  IF p_full_name IS NULL OR char_length(trim(p_full_name)) = 0
     OR char_length(p_full_name) > 200 THEN
    RAISE EXCEPTION 'Invalid full name' USING ERRCODE = 'P0001';
  END IF;
  IF p_household_name IS NULL OR char_length(trim(p_household_name)) = 0
     OR char_length(p_household_name) > 200 THEN
    RAISE EXCEPTION 'Invalid household name' USING ERRCODE = 'P0001';
  END IF;
  IF p_address IS NOT NULL AND char_length(p_address) > 500 THEN
    RAISE EXCEPTION 'Address too long' USING ERRCODE = 'P0001';
  END IF;
  IF p_city IS NOT NULL AND char_length(p_city) > 100 THEN
    RAISE EXCEPTION 'City too long' USING ERRCODE = 'P0001';
  END IF;

  -- Read the verified phone from auth.users — never trust the client.
  -- This prevents profile/auth phone mismatch (security MED-5).
  SELECT phone INTO v_user_phone FROM auth.users WHERE id = v_user_id;
  IF v_user_phone IS NULL THEN
    RAISE EXCEPTION 'User has no verified phone on file' USING ERRCODE = 'P0001';
  END IF;

  -- Idempotency: if user already owns a household, return it instead of creating a duplicate
  SELECT hm.household_id INTO v_existing_household_id
  FROM household_memberships hm
  WHERE hm.profile_id = v_user_id AND hm.role = 'owner' AND hm.status = 'active'
  LIMIT 1;

  IF v_existing_household_id IS NOT NULL THEN
    RETURN jsonb_build_object('household_id', v_existing_household_id);
  END IF;

  -- Upsert profile using the verified phone
  INSERT INTO profiles (id, phone, full_name)
  VALUES (v_user_id, v_user_phone, p_full_name)
  ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

  v_household_id := gen_random_uuid();
  INSERT INTO households (id, name, address, city, created_by)
  VALUES (v_household_id, p_household_name, p_address, p_city, v_user_id);

  INSERT INTO household_memberships (household_id, profile_id, role, status)
  VALUES (v_household_id, v_user_id, 'owner', 'active');

  RETURN jsonb_build_object('household_id', v_household_id);
END $$;

GRANT EXECUTE ON FUNCTION rpc_setup_household(text,text,text,text,text) TO authenticated;
