import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-token',
}

// Input validation helpers
const sanitizeString = (str: string, maxLength: number): string => {
  return str.trim().slice(0, maxLength)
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

    // Get optional phone query parameter
    const url = new URL(req.url)
    const phone = url.searchParams.get('phone')

    // Validate phone parameter if provided
    if (phone && phone.length > 20) {
      return new Response(
        JSON.stringify({ error: 'Phone parameter too long', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create Supabase client with service role for admin access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Find tenant by API token
    console.log('Looking up tenant by API token...')
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select('id, name')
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

    console.log(`Tenant found: ${tenant.name} (${tenant.id})`)

    // Build query
    let query = supabase
      .from('customers')
      .select('id, name, phone, email, notes, created_at, updated_at')
      .eq('tenant_id', tenant.id)
      .order('created_at', { ascending: false })

    // If phone is provided, filter by phone (sanitized)
    if (phone) {
      query = query.eq('phone', sanitizeString(phone, 20))
    }

    const { data: customers, error: customersError } = await query

    if (customersError) {
      console.error('Error fetching customers:', customersError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch customers', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Found ${customers?.length || 0} customers for tenant ${tenant.name}`)

    // Return data as flat array for tabular display
    return new Response(
      JSON.stringify(customers || []),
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