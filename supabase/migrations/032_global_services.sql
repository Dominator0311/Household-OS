-- Migration: Convert service_providers from household-scoped to global read-only catalog
-- Services are now managed centrally via Supabase Dashboard (service_role).
-- All authenticated users can browse the catalog. No client-side writes.

-- Drop old household-scoped RLS policies
DROP POLICY IF EXISTS "services_select" ON service_providers;
DROP POLICY IF EXISTS "services_insert" ON service_providers;
DROP POLICY IF EXISTS "services_update" ON service_providers;
DROP POLICY IF EXISTS "services_delete" ON service_providers;

-- Drop household FK and its index
DROP INDEX IF EXISTS idx_services_household;
ALTER TABLE service_providers DROP COLUMN IF EXISTS household_id;

-- Global read-only policy for all authenticated users
CREATE POLICY "services_select_global" ON service_providers
  FOR SELECT TO authenticated USING (true);

-- Index for category grouping (SectionList groups by category)
CREATE INDEX idx_services_category ON service_providers(category);
