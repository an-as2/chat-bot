-- Create a function to handle new user registration
-- This function will create tenant and profile automatically when a user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_tenant_id uuid;
BEGIN
  -- Create a tenant for the new user using metadata
  INSERT INTO public.tenants (name, email)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'company_name', 'شركة جديدة'),
    NEW.email
  )
  RETURNING id INTO new_tenant_id;

  -- Create the user's profile
  INSERT INTO public.profiles (user_id, tenant_id, full_name)
  VALUES (
    NEW.id,
    new_tenant_id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );

  RETURN NEW;
END;
$$;

-- Create trigger to run after user is created
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Update tenants INSERT policy - only allow via trigger (security definer)
DROP POLICY IF EXISTS "Allow tenant creation during registration" ON public.tenants;

-- Allow service role and trigger to create tenants
-- Regular users cannot directly insert tenants
CREATE POLICY "Allow tenant creation via trigger"
ON public.tenants
FOR INSERT
TO authenticated
WITH CHECK (false);  -- Block direct inserts, only trigger can create