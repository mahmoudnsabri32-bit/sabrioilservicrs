CREATE OR REPLACE FUNCTION public.is_staff(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id)
$$;
REVOKE EXECUTE ON FUNCTION public.is_staff(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.is_staff(uuid) TO authenticated;

DROP POLICY IF EXISTS "staff manage customers" ON public.customers;
CREATE POLICY "staff manage customers" ON public.customers FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "staff read settings" ON public.garage_settings;
DROP POLICY IF EXISTS "staff write settings" ON public.garage_settings;
CREATE POLICY "staff read settings" ON public.garage_settings FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "admin write settings" ON public.garage_settings FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
DROP POLICY IF EXISTS "staff manage inventory" ON public.inventory_items;
CREATE POLICY "staff manage inventory" ON public.inventory_items FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "staff manage reminder logs" ON public.reminder_logs;
CREATE POLICY "staff manage reminder logs" ON public.reminder_logs FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "staff manage services" ON public.services;
CREATE POLICY "staff manage services" ON public.services FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "staff manage vehicles" ON public.vehicles;
CREATE POLICY "staff manage vehicles" ON public.vehicles FOR ALL TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "profiles readable by staff" ON public.profiles;
CREATE POLICY "profiles readable by staff" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id OR public.is_staff(auth.uid()));
DROP POLICY IF EXISTS "roles readable by staff" ON public.user_roles;
CREATE POLICY "roles readable by staff" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "garage images delete" ON storage.objects;
DROP POLICY IF EXISTS "garage images update" ON storage.objects;
DROP POLICY IF EXISTS "garage images insert" ON storage.objects;
DROP POLICY IF EXISTS "garage images readable" ON storage.objects;
CREATE POLICY "garage images readable" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'garage' AND public.is_staff(auth.uid()));
CREATE POLICY "garage images insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'garage' AND public.is_staff(auth.uid()));
CREATE POLICY "garage images update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'garage' AND public.is_staff(auth.uid())) WITH CHECK (bucket_id = 'garage' AND public.is_staff(auth.uid()));
CREATE POLICY "garage images delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'garage' AND public.is_staff(auth.uid()));