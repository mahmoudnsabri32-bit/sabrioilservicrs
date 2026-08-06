CREATE TABLE public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'oil',
  name text NOT NULL,
  variant text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  quantity numeric NOT NULL DEFAULT 0,
  low_threshold numeric NOT NULL DEFAULT 3,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT inventory_kind_check CHECK (kind IN ('oil','oil_filter','air_filter','cabin_filter','fuel_filter','other'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_items TO authenticated;
GRANT ALL ON public.inventory_items TO service_role;

ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "staff manage inventory" ON public.inventory_items FOR ALL TO authenticated USING (true) WITH CHECK (true);