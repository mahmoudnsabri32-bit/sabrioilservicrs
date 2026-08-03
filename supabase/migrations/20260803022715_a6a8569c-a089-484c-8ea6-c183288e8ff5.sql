
CREATE TYPE public.app_role AS ENUM ('admin','employee');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles readable by staff" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'employee',
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "roles readable by staff" ON public.user_roles FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name',''));
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, CASE WHEN (SELECT count(*) FROM public.user_roles) = 0 THEN 'admin'::public.app_role ELSE 'employee'::public.app_role END);
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  mobile text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage customers" ON public.customers FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE TABLE public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  brand text NOT NULL,
  model text NOT NULL DEFAULT '',
  year integer,
  plate text NOT NULL,
  vin text NOT NULL DEFAULT '',
  mileage integer NOT NULL DEFAULT 0,
  fuel_type text NOT NULL DEFAULT 'بنزين',
  image_url text,
  interval_km integer NOT NULL DEFAULT 5000,
  interval_months integer NOT NULL DEFAULT 6,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vehicles TO authenticated;
GRANT ALL ON public.vehicles TO service_role;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage vehicles" ON public.vehicles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE INDEX vehicles_plate_idx ON public.vehicles (plate);

CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  service_date date NOT NULL DEFAULT CURRENT_DATE,
  mileage integer NOT NULL DEFAULT 0,
  oil_brand text NOT NULL DEFAULT '',
  oil_viscosity text NOT NULL DEFAULT '',
  oil_quantity numeric NOT NULL DEFAULT 0,
  oil_filter text NOT NULL DEFAULT '',
  air_filter text NOT NULL DEFAULT '',
  cabin_filter text NOT NULL DEFAULT '',
  fuel_filter text NOT NULL DEFAULT '',
  coolant text NOT NULL DEFAULT '',
  brake_fluid text NOT NULL DEFAULT '',
  transmission_oil text NOT NULL DEFAULT '',
  differential_oil text NOT NULL DEFAULT '',
  mechanic text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  next_km integer,
  next_date date,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage services" ON public.services FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE INDEX services_vehicle_idx ON public.services (vehicle_id, service_date DESC);

CREATE TABLE public.garage_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  name text NOT NULL DEFAULT 'صبري لخدمة الزيوت',
  phone text NOT NULL DEFAULT '',
  whatsapp text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  maps_url text NOT NULL DEFAULT '',
  logo_url text,
  oil_brands text[] NOT NULL DEFAULT ARRAY['Mobil 1','Castrol','Shell Helix','Total','Liqui Moly','Valvoline'],
  filter_brands text[] NOT NULL DEFAULT ARRAY['Mann','Bosch','Mahle','Denso','Fram'],
  default_interval_km integer NOT NULL DEFAULT 5000,
  default_interval_months integer NOT NULL DEFAULT 6,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.garage_settings TO authenticated;
GRANT ALL ON public.garage_settings TO service_role;
ALTER TABLE public.garage_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read settings" ON public.garage_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "staff write settings" ON public.garage_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);
INSERT INTO public.garage_settings (id) VALUES (true);

CREATE OR REPLACE FUNCTION public.public_vehicle_card(_vehicle_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'vehicle', to_jsonb(v) - 'vin',
    'customer_name', c.full_name,
    'garage', (SELECT jsonb_build_object('name',g.name,'phone',g.phone,'whatsapp',g.whatsapp,'address',g.address,'maps_url',g.maps_url,'logo_url',g.logo_url) FROM public.garage_settings g LIMIT 1),
    'services', COALESCE((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.service_date DESC, s.created_at DESC) FROM public.services s WHERE s.vehicle_id = v.id), '[]'::jsonb)
  )
  FROM public.vehicles v JOIN public.customers c ON c.id = v.customer_id
  WHERE v.id = _vehicle_id
$$;
GRANT EXECUTE ON FUNCTION public.public_vehicle_card(uuid) TO anon, authenticated;
