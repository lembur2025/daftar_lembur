-- Make the posko-photos bucket public so images can be accessed
UPDATE storage.buckets 
SET public = true 
WHERE id = 'posko-photos';

-- Create storage policies for authenticated users to upload
CREATE POLICY "Authenticated users can upload photos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'posko-photos');

-- Create storage policy for public read access
CREATE POLICY "Anyone can view posko photos"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'posko-photos');

-- Create storage policy for authenticated users to delete their photos
CREATE POLICY "Authenticated users can delete photos"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'posko-photos');