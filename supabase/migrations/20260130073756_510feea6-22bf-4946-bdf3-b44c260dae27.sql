-- Create products_services table
CREATE TABLE public.products_services (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'product',
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.products_services ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their tenant's products_services"
ON public.products_services FOR SELECT
USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Users can insert products_services for their tenant"
ON public.products_services FOR INSERT
WITH CHECK (tenant_id = get_user_tenant_id());

CREATE POLICY "Users can update their tenant's products_services"
ON public.products_services FOR UPDATE
USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Users can delete their tenant's products_services"
ON public.products_services FOR DELETE
USING (tenant_id = get_user_tenant_id());

-- Trigger for updated_at
CREATE TRIGGER update_products_services_updated_at
BEFORE UPDATE ON public.products_services
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();