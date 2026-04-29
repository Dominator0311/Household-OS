-- Fix #3: Scope storage policies to household membership
-- Photos must be stored with path: {household_id}/{expense_id}/{filename}

DROP POLICY IF EXISTS "expense_photos_upload" ON storage.objects;
DROP POLICY IF EXISTS "expense_photos_read" ON storage.objects;
DROP POLICY IF EXISTS "expense_photos_delete" ON storage.objects;

-- Upload: user must be a member of the household (first path segment)
CREATE POLICY "expense_photos_upload" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'expense-photos'
    AND (storage.foldername(name))[1]::UUID IN (SELECT user_household_ids())
  );

-- Read: user must be a member of the household
CREATE POLICY "expense_photos_read" ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'expense-photos'
    AND (storage.foldername(name))[1]::UUID IN (SELECT user_household_ids())
  );

-- Delete: user must be a member of the household
CREATE POLICY "expense_photos_delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'expense-photos'
    AND (storage.foldername(name))[1]::UUID IN (SELECT user_household_ids())
  );
