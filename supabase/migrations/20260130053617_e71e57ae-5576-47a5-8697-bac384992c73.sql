-- Add new columns to tenants table for additional business information
ALTER TABLE public.tenants
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS country text DEFAULT 'السعودية',
ADD COLUMN IF NOT EXISTS working_hours text DEFAULT '9:00 ص - 5:00 م',
ADD COLUMN IF NOT EXISTS customer_service_phone text;