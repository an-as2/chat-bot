import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Safe tenant interface - excludes sensitive fields like api_token
interface Tenant {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  bot_name: string | null;
  welcome_message: string | null;
  webhook_url: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  working_hours: string | null;
  customer_service_phone: string | null;
}

interface Profile {
  id: string;
  tenant_id: string | null;
  full_name: string | null;
}

export const useTenant = () => {
  const { user } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTenantData = async () => {
      if (!user) {
        setTenant(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        // Fetch profile
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle();

        if (profileError) {
          console.error("Error fetching profile:", profileError);
        }

        setProfile(profileData);

        // Fetch tenant if profile has tenant_id - use safe view to exclude api_token
        if (profileData?.tenant_id) {
          const { data: tenantData, error: tenantError } = await supabase
            .from("tenants_safe")
            .select("*")
            .eq("id", profileData.tenant_id)
            .maybeSingle();

          if (tenantError) {
            console.error("Error fetching tenant:", tenantError);
          }

          setTenant(tenantData);
        }
      } catch (error) {
        console.error("Error in useTenant:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTenantData();
  }, [user]);

  const updateTenant = async (updates: Partial<Tenant>) => {
    if (!tenant) return { error: new Error("No tenant found") };

    // Update the actual tenants table (RLS will restrict to user's tenant)
    const { error } = await supabase
      .from("tenants")
      .update(updates)
      .eq("id", tenant.id);

    if (!error) {
      setTenant({ ...tenant, ...updates });
    }

    return { error };
  };

  return { tenant, profile, loading, updateTenant };
};
