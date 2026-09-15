ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS oil_filter_changed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS air_filter_changed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cabin_filter_changed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS fuel_filter_changed boolean NOT NULL DEFAULT false;

UPDATE public.services SET
  oil_filter_changed = (COALESCE(btrim(oil_filter),'') <> ''),
  air_filter_changed = (COALESCE(btrim(air_filter),'') <> ''),
  cabin_filter_changed = (COALESCE(btrim(cabin_filter),'') <> ''),
  fuel_filter_changed = (COALESCE(btrim(fuel_filter),'') <> '');