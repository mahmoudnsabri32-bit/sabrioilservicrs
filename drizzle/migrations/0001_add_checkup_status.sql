ALTER TABLE public.services ADD COLUMN IF NOT EXISTS checkup_status text NOT NULL DEFAULT 'pending';
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS checkup_sent_at timestamptz;