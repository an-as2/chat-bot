-- Drop the existing view and recreate with webhook_url
DROP VIEW IF EXISTS public.tenants_safe;

CREATE VIEW public.tenants_safe 
WITH (security_invoker = on)
AS
SELECT 
  id, 
  name, 
  email, 
  phone, 
  bot_name, 
  welcome_message,
  webhook_url,
  address, 
  city, 
  country, 
  working_hours, 
  customer_service_phone,
  created_at, 
  updated_at
FROM public.tenants;

-- Grant access to the safe view
GRANT SELECT ON public.tenants_safe TO authenticated;