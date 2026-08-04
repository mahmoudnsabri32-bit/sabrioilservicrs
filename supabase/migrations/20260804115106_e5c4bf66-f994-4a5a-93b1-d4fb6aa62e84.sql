CREATE OR REPLACE FUNCTION public.account_exists()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles)
$$;

GRANT EXECUTE ON FUNCTION public.account_exists() TO anon, authenticated;