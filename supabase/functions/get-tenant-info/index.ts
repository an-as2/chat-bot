import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-token',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get API token from header
    const apiToken = req.headers.get('x-api-token')
    
    if (!apiToken) {
      console.error('Missing API token')
      return new Response(
        JSON.stringify({ error: 'API token is required', success: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate API token format (should be hex string of 64 chars)
    if (!/^[a-f0-9]{64}$/i.test(apiToken)) {
      console.error('Invalid API token format')
      return new Response(
        JSON.stringify({ error: 'Invalid API token format', success: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create Supabase client with service role for admin access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Find tenant by API token and get all info (excluding sensitive api_token)
    console.log('Looking up tenant by API token...')
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select(`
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
        customer_service_phone
      `)
      .eq('api_token', apiToken)
      .maybeSingle()

    if (tenantError) {
      console.error('Error finding tenant:', tenantError)
      return new Response(
        JSON.stringify({ error: 'Database error', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!tenant) {
      console.error('Invalid API token - no tenant found')
      return new Response(
        JSON.stringify({ error: 'Invalid API token', success: false }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Tenant found: ${tenant.name}`)

    // Return tenant info in a structured format for AI agent
    const tenantInfo = {
      // Bot Configuration
      bot_name: tenant.bot_name,
      welcome_message: tenant.welcome_message,
      
      // Business Information
      company_name: tenant.name,
      email: tenant.email,
      phone: tenant.phone,
      customer_service_phone: tenant.customer_service_phone,
      
      // Location
      address: tenant.address,
      city: tenant.city,
      country: tenant.country,
      
      // Operations
      working_hours: tenant.working_hours,
      
      // Integration
      webhook_url: tenant.webhook_url
    }

    return new Response(
      JSON.stringify(tenantInfo),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error', success: false }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})