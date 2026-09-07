CREATE OR REPLACE FUNCTION public.public_vehicle_card(_vehicle_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'vehicle', to_jsonb(v) - 'vin',
    'customer_name', c.full_name,
    'garage', (SELECT jsonb_build_object('name',g.name,'phone',g.phone,'whatsapp',g.whatsapp,'address',g.address,'maps_url',g.maps_url,'logo_url',g.logo_url) FROM public.garage_settings g LIMIT 1),
    'services', COALESCE((SELECT jsonb_agg(to_jsonb(s) ORDER BY s.service_date DESC, s.created_at DESC) FROM public.services s WHERE s.vehicle_id = v.id), '[]'::jsonb),
    'customer_km_per_day', (
      SELECT CASE WHEN sum(d.days) >= 14 AND sum(d.km) > 0 THEN sum(d.km)::numeric / sum(d.days) ELSE NULL END
      FROM (
        SELECT (max(s2.mileage) - min(s2.mileage)) AS km,
               GREATEST((max(s2.service_date) - min(s2.service_date))::int, 0) AS days
        FROM public.services s2
        JOIN public.vehicles v2 ON v2.id = s2.vehicle_id
        WHERE v2.customer_id = v.customer_id
        GROUP BY s2.vehicle_id
      ) d
    )
  )
  FROM public.vehicles v JOIN public.customers c ON c.id = v.customer_id
  WHERE v.id = _vehicle_id
$function$;