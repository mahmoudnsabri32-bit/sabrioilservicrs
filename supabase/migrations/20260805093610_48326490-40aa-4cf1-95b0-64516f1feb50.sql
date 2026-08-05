ALTER TABLE public.garage_settings
  ADD COLUMN IF NOT EXISTS reminder_days_before integer NOT NULL DEFAULT 7,
  ADD COLUMN IF NOT EXISTS reminder_template text NOT NULL DEFAULT 'مرحباً {customer}، تذكير من {garage}: اقترب موعد تغيير زيت سيارتك {vehicle} ({plate}).
الموعد التقديري: {date} أو عند {next_km} كم (العداد الحالي {mileage} كم).
يسعدنا خدمتك، للحجز اتصل بنا: {phone}';

CREATE TABLE IF NOT EXISTS public.reminder_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  channel text NOT NULL DEFAULT 'whatsapp',
  message text NOT NULL DEFAULT '',
  due_date date,
  sent_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reminder_logs TO authenticated;
GRANT ALL ON public.reminder_logs TO service_role;
ALTER TABLE public.reminder_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage reminder logs" ON public.reminder_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS reminder_logs_vehicle_idx ON public.reminder_logs (vehicle_id, sent_at DESC);