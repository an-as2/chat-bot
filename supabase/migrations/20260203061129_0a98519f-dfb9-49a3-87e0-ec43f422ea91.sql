-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('super_admin', 'admin', 'user');

-- Create user_roles table
CREATE TABLE public.user_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE (user_id, role)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Add last_login_at to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at timestamp with time zone;

-- Add status to tenants
ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS status text DEFAULT 'active';

-- Create security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to check if user is super admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role = 'super_admin'
  )
$$;

-- RLS for user_roles: only super_admin can manage
CREATE POLICY "Super admins can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.is_super_admin() OR user_id = auth.uid());

CREATE POLICY "Super admins can insert roles"
ON public.user_roles FOR INSERT
TO authenticated
WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins can delete roles"
ON public.user_roles FOR DELETE
TO authenticated
USING (public.is_super_admin());

-- Block anonymous access
CREATE POLICY "Block anonymous access to user_roles"
ON public.user_roles FOR ALL
TO anon
USING (false);

-- Create view for admin to see all tenants with user info
CREATE OR REPLACE VIEW public.admin_tenants_view
WITH (security_invoker = on)
AS
SELECT 
    t.id,
    t.name,
    t.email,
    t.phone,
    t.status,
    t.created_at,
    t.updated_at,
    p.user_id,
    p.full_name as owner_name,
    p.last_login_at
FROM public.tenants t
LEFT JOIN public.profiles p ON p.tenant_id = t.id;

-- Create view for admin to see all users
CREATE OR REPLACE VIEW public.admin_users_view
WITH (security_invoker = on)
AS
SELECT 
    p.id,
    p.user_id,
    p.full_name,
    p.tenant_id,
    p.last_login_at,
    p.created_at,
    t.name as tenant_name,
    t.email as tenant_email,
    ur.role
FROM public.profiles p
LEFT JOIN public.tenants t ON t.id = p.tenant_id
LEFT JOIN public.user_roles ur ON ur.user_id = p.user_id;

-- Policy for profiles to allow super admin to view all
CREATE POLICY "Super admins can view all profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.is_super_admin() OR auth.uid() = user_id);

-- Policy for tenants to allow super admin to view/update all
CREATE POLICY "Super admins can view all tenants"
ON public.tenants FOR SELECT
TO authenticated
USING (public.is_super_admin() OR id = get_user_tenant_id());

CREATE POLICY "Super admins can update all tenants"
ON public.tenants FOR UPDATE
TO authenticated
USING (public.is_super_admin() OR id = get_user_tenant_id());

CREATE POLICY "Super admins can delete tenants"
ON public.tenants FOR DELETE
TO authenticated
USING (public.is_super_admin());

-- Insert the super admin role for the specified user
-- First we need to get the user_id from auth.users by email
DO $$
DECLARE
    admin_user_id uuid;
BEGIN
    SELECT id INTO admin_user_id FROM auth.users WHERE email = 'abdulhameedshaheen18@gmail.com';
    IF admin_user_id IS NOT NULL THEN
        INSERT INTO public.user_roles (user_id, role) 
        VALUES (admin_user_id, 'super_admin')
        ON CONFLICT (user_id, role) DO NOTHING;
    END IF;
END $$;