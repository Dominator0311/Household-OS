-- Security hardening pass — storage buckets + defensive RPC drop
--
-- Two changes, both idempotent and safe to re-run:
--
-- 1. Lock down the public `images` bucket (created in migration 035).
--    Migration 035 left it with NO MIME type restrictions and INSERT/UPDATE/
--    DELETE policies open to every authenticated user. That allows uploading
--    SVG/HTML/JS to any path and overwriting other vendors' images. Vendors
--    are seeded server-side (migration 028 made them global) and there is
--    currently no UI for users to upload product/vendor images, so the
--    correct policy is: clients can read, only service_role can write. Any
--    future upload UI can come back and add path-scoped INSERT policies.
--
-- 2. Defensively re-drop the legacy 6-argument rpc_place_order overload.
--    Migration 034 dropped it, but the drop is invisible from outside the
--    DB. This DROP IF EXISTS is a no-op if 034 was applied cleanly and a
--    safety net if it wasn't. The legacy overload trusts client-supplied
--    prices and would re-introduce a financial vulnerability if any code
--    path ever called it.

-- ═══════════════════════════════════════════════════════════════
-- 1. Lock down the `images` storage bucket
-- ═══════════════════════════════════════════════════════════════

-- Restrict allowed MIME types and cap file size at 5 MB.
-- (expense-photos is 10 MB; product/vendor images don't need to be that large.)
UPDATE storage.buckets
SET allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/heic'],
    file_size_limit = 5242880  -- 5 MB
WHERE id = 'images';

-- Drop the open INSERT/UPDATE/DELETE policies created in migration 035.
-- After this, only service_role (which bypasses RLS) can write to this bucket.
-- The public read policy is intentionally retained.
DROP POLICY IF EXISTS "images_auth_upload" ON storage.objects;
DROP POLICY IF EXISTS "images_auth_update" ON storage.objects;
DROP POLICY IF EXISTS "images_auth_delete" ON storage.objects;

-- ═══════════════════════════════════════════════════════════════
-- 2. Defensive drop of legacy rpc_place_order overload
-- ═══════════════════════════════════════════════════════════════

-- The 6-arg overload (uuid,uuid,uuid,jsonb,text,text) — defined in migrations
-- 022/024/028/029 — accepted client-supplied prices without server-side
-- validation. Migration 034 dropped it and migration 036 only defines the
-- safe 5-arg version. This is a defensive re-drop in case 034's drop ever
-- failed silently in any environment. Idempotent.
DROP FUNCTION IF EXISTS rpc_place_order(uuid,uuid,uuid,jsonb,text,text) CASCADE;
