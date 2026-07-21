-- First remove the default value that depends on the enum
ALTER TABLE public.qa_items 
ALTER COLUMN type DROP DEFAULT;

-- Now change the column type to text
ALTER TABLE public.qa_items 
ALTER COLUMN type TYPE text USING type::text;

-- Set new default
ALTER TABLE public.qa_items 
ALTER COLUMN type SET DEFAULT 'general';

-- Drop the old enum type
DROP TYPE IF EXISTS public.question_type;

-- Create question_types table for dynamic types
CREATE TABLE public.question_types (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  value text NOT NULL,
  label text NOT NULL,
  color text DEFAULT 'primary',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, value)
);

-- Enable RLS
ALTER TABLE public.question_types ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their tenant's question types"
ON public.question_types FOR SELECT
USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Users can insert question types for their tenant"
ON public.question_types FOR INSERT
WITH CHECK (tenant_id = get_user_tenant_id());

CREATE POLICY "Users can update their tenant's question types"
ON public.question_types FOR UPDATE
USING (tenant_id = get_user_tenant_id());

CREATE POLICY "Users can delete their tenant's question types"
ON public.question_types FOR DELETE
USING (tenant_id = get_user_tenant_id());

-- Create trigger for updated_at
CREATE TRIGGER update_question_types_updated_at
BEFORE UPDATE ON public.question_types
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to seed default question types for new tenants
CREATE OR REPLACE FUNCTION public.seed_default_question_types()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.question_types (tenant_id, value, label, color) VALUES
    (NEW.id, 'general', 'عام', 'primary'),
    (NEW.id, 'product', 'منتجات', 'accent'),
    (NEW.id, 'shipping', 'شحن', 'warning'),
    (NEW.id, 'payment', 'دفع', 'success'),
    (NEW.id, 'return', 'إرجاع', 'destructive'),
    (NEW.id, 'other', 'أخرى', 'muted');
  RETURN NEW;
END;
$$;

-- Create trigger to seed types when tenant is created
CREATE TRIGGER on_tenant_created_seed_types
AFTER INSERT ON public.tenants
FOR EACH ROW
EXECUTE FUNCTION public.seed_default_question_types();