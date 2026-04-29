-- Deep Dive Review Fixes
-- Addresses: CRIT-01, CRIT-02, CRIT-04, HIGH-07, HIGH-08, HIGH-09, MED-01

-- ═══════════════════════════════════════════════════════════════
-- CRIT-01 + CRIT-04: Drop old 6-param rpc_place_order overload
-- and grant execute on the correct 5-param version from migration 033.
-- The old overload trusts client-supplied prices (no DB validation).
-- ═══════════════════════════════════════════════════════════════

-- Revoke and drop the unsafe 6-argument overload (from migrations 022/024/028/029)
DO $$ BEGIN
  REVOKE EXECUTE ON FUNCTION rpc_place_order(uuid,uuid,uuid,jsonb,text,text) FROM authenticated;
EXCEPTION WHEN undefined_function THEN NULL;
END $$;

DROP FUNCTION IF EXISTS rpc_place_order(uuid,uuid,uuid,jsonb,text,text);

-- Grant execute on the secure 5-argument version (from migration 033)
GRANT EXECUTE ON FUNCTION rpc_place_order(uuid,uuid,jsonb,text,text) TO authenticated;

-- ═══════════════════════════════════════════════════════════════
-- CRIT-02: Restrict storage bucket to image MIME types only
-- Prevents upload of HTML/JS/SVG (XSS vectors) and executables.
-- ═══════════════════════════════════════════════════════════════

UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/heic'],
    file_size_limit = 10485760  -- 10MB max per file
WHERE id = 'expense-photos';

-- ═══════════════════════════════════════════════════════════════
-- HIGH-07: Missing composite partial index for active order queries
-- Every "My Orders" screen query filters by household_id + active status.
-- ═══════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_orders_household_active
  ON orders(household_id, status)
  WHERE status NOT IN ('delivered', 'cancelled');

-- ═══════════════════════════════════════════════════════════════
-- HIGH-08: Scope expense_photos INSERT to expense creator only
-- Currently any household member can attach photos to another's expense.
-- ═══════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "photos_insert" ON expense_photos;

CREATE POLICY "photos_insert" ON expense_photos FOR INSERT
  TO authenticated
  WITH CHECK (expense_id IN (
    SELECT id FROM expenses
    WHERE created_by = (SELECT auth.uid())
      AND household_id IN (SELECT user_household_ids())
  ));

-- ═══════════════════════════════════════════════════════════════
-- HIGH-09: Use (SELECT auth.uid()) pattern in profiles RLS
-- Prevents per-row re-evaluation of auth.uid() in the self-join policy.
-- ═══════════════════════════════════════════════════════════════

DROP POLICY IF EXISTS "profiles_select_household" ON profiles;

CREATE POLICY "profiles_select_household" ON profiles FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT profile_id FROM household_memberships
      WHERE household_id IN (SELECT user_household_ids())
        AND status = 'active'
    )
    OR id = (SELECT auth.uid())
  );

-- ═══════════════════════════════════════════════════════════════
-- MED-01: Revoke anon GRANT on rpc_vendor_action
-- Vendors access via Edge Function only, not direct PostgREST.
-- ═══════════════════════════════════════════════════════════════

REVOKE EXECUTE ON FUNCTION rpc_vendor_action(text) FROM anon;

-- ═══════════════════════════════════════════════════════════════
-- Additional indexes from database review
-- ═══════════════════════════════════════════════════════════════

CREATE INDEX IF NOT EXISTS idx_expenses_household_date
  ON expenses(household_id, expense_date DESC);

CREATE INDEX IF NOT EXISTS idx_tasks_created_by_status
  ON tasks(created_by, status)
  WHERE status = 'due';

-- Delivery notes length constraint
ALTER TABLE orders ADD CONSTRAINT chk_delivery_notes_length
  CHECK (delivery_notes IS NULL OR char_length(delivery_notes) <= 500);
