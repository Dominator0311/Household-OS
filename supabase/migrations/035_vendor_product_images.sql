-- Add image_url to vendors and vendor_products
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE vendor_products ADD COLUMN IF NOT EXISTS image_url text;

-- Create public storage bucket for product/vendor images
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', true)
ON CONFLICT (id) DO NOTHING;

-- Anyone can read public images (bucket is public)
CREATE POLICY "images_public_read" ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'images');

-- Only authenticated users can upload images
CREATE POLICY "images_auth_upload" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'images');

-- Only authenticated users can update images
CREATE POLICY "images_auth_update" ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'images');

-- Only authenticated users can delete images
CREATE POLICY "images_auth_delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'images');
