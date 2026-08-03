
CREATE POLICY "garage images readable" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'garage');
CREATE POLICY "garage images insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'garage');
CREATE POLICY "garage images update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'garage') WITH CHECK (bucket_id = 'garage');
CREATE POLICY "garage images delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'garage');
