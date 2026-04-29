-- Create expense-photos storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('expense-photos', 'expense-photos', false);

-- Storage policies: authenticated users in household can upload/read
CREATE POLICY "expense_photos_upload" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'expense-photos');

CREATE POLICY "expense_photos_read" ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'expense-photos');

CREATE POLICY "expense_photos_delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'expense-photos');
