import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-token",
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Get API token from header
    const apiToken = req.headers.get("x-api-token");

    if (!apiToken) {
      console.error("Missing API token");
      return new Response(
        JSON.stringify({ error: "API token is required", success: false }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate API token format (should be hex string of 64 chars)
    if (!/^[a-f0-9]{64}$/i.test(apiToken)) {
      console.error('Invalid API token format')
      return new Response(
        JSON.stringify({ error: 'Invalid API token format', success: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get optional type query parameter
    const url = new URL(req.url);
    const type = url.searchParams.get("type"); // 'product' or 'service'

    // Validate type parameter
    if (type && type !== 'product' && type !== 'service') {
      return new Response(
        JSON.stringify({ error: "Invalid type. Valid options: product, service", success: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with service role for admin access
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find tenant by API token
    console.log("Looking up tenant by API token...");
    const { data: tenant, error: tenantError } = await supabase
      .from("tenants")
      .select("id, name")
      .eq("api_token", apiToken)
      .maybeSingle();

    if (tenantError) {
      console.error("Error finding tenant:", tenantError);
      return new Response(
        JSON.stringify({ error: "Database error", success: false }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!tenant) {
      console.error("Invalid API token - no tenant found");
      return new Response(
        JSON.stringify({ error: "Invalid API token", success: false }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Tenant found: ${tenant.name} (${tenant.id})`);

    // Build query
    let query = supabase
      .from("products_services")
      .select("id, name, type, price, description, created_at, updated_at")
      .eq("tenant_id", tenant.id)
      .order("name", { ascending: true });

    // Filter by type if provided
    if (type) {
      query = query.eq("type", type);
    }

    const { data: items, error: itemsError } = await query;

    if (itemsError) {
      console.error("Error fetching products/services:", itemsError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch products/services", success: false }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${items?.length || 0} products/services for tenant ${tenant.name}`);

    // Return data as flat array for tabular display
    return new Response(
      JSON.stringify(items || []),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", success: false }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});