-- Add explicit denial policies for anonymous users (defense in depth)
-- This prevents any potential bypass if RLS policies are modified in the future

-- Block anonymous access to customers
CREATE POLICY "Block anonymous access to customers"
  ON public.customers FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to tenants
CREATE POLICY "Block anonymous access to tenants"
  ON public.tenants FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to offers
CREATE POLICY "Block anonymous access to offers"
  ON public.offers FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to products_services
CREATE POLICY "Block anonymous access to products_services"
  ON public.products_services FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to qa_items
CREATE POLICY "Block anonymous access to qa_items"
  ON public.qa_items FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to question_types
CREATE POLICY "Block anonymous access to question_types"
  ON public.question_types FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to conversations
CREATE POLICY "Block anonymous access to conversations"
  ON public.conversations FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to messages
CREATE POLICY "Block anonymous access to messages"
  ON public.messages FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to new_questions
CREATE POLICY "Block anonymous access to new_questions"
  ON public.new_questions FOR ALL
  TO anon
  USING (false);

-- Block anonymous access to profiles
CREATE POLICY "Block anonymous access to profiles"
  ON public.profiles FOR ALL
  TO anon
  USING (false);

-- Fix storage bucket tenant isolation
-- Drop existing permissive policies
DROP POLICY IF EXISTS "Authenticated users can upload offer images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update offer images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete offer images" ON storage.objects;

-- Create tenant-scoped storage policies
CREATE POLICY "Users can upload to their tenant folder"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'offer-images' 
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = (
    SELECT tenant_id::text FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their tenant's images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'offer-images'
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = (
    SELECT tenant_id::text FROM public.profiles WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete their tenant's images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'offer-images'
  AND auth.role() = 'authenticated'
  AND (storage.foldername(name))[1] = (
    SELECT tenant_id::text FROM public.profiles WHERE user_id = auth.uid()
  )
);

-- Create a safe view for tenants that excludes sensitive fields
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