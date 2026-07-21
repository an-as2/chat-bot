-- Drop the old INSERT policy for tenants
DROP POLICY IF EXISTS "Anyone can create a tenant during registration" ON public.tenants;

-- Create a new policy that allows unauthenticated users to create tenants
-- This is needed because tenant creation happens before auth signup completes
CREATE POLICY "Allow tenant creation during registration"
ON public.tenants
FOR INSERT
TO anon, authenticated
WITH CHECK (true);