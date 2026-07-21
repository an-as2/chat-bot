import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-token',
}

// Input validation helpers
const isValidPhone = (phone: string): boolean => {
  // Allow various phone formats: +, digits, spaces, dashes, parentheses
  const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/
  return phoneRegex.test(phone.replace(/\s/g, '')) && phone.length <= 20
}

const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email) && email.length <= 255
}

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

    // Parse request body
    let body: Record<string, unknown>
    try {
      body = await req.json()
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { phone, name, email, notes } = body as { 
      phone?: string; 
      name?: string; 
      email?: string; 
      notes?: string 
    }

    // Validate required fields
    if (!phone || typeof phone !== 'string' || !name || typeof name !== 'string') {
      console.error('Missing or invalid required fields: phone and name are required')
      return new Response(
        JSON.stringify({ error: 'Phone and name are required and must be strings', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate phone format
    if (!isValidPhone(phone)) {
      console.error('Invalid phone format')
      return new Response(
        JSON.stringify({ error: 'Invalid phone format', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate name length
    if (name.trim().length < 1 || name.length > 100) {
      console.error('Invalid name length')
      return new Response(
        JSON.stringify({ error: 'Name must be between 1 and 100 characters', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate email if provided
    if (email && typeof email === 'string' && email.trim() !== '') {
      if (!isValidEmail(email)) {
        console.error('Invalid email format')
        return new Response(
          JSON.stringify({ error: 'Invalid email format', success: false }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Validate notes length if provided
    if (notes && typeof notes === 'string' && notes.length > 5000) {
      console.error('Notes too long')
      return new Response(
        JSON.stringify({ error: 'Notes must be less than 5000 characters', success: false }),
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

    // Sanitize inputs
    const sanitizedPhone = sanitizeString(phone, 20)
    const sanitizedName = sanitizeString(name, 100)
    const sanitizedEmail = email && typeof email === 'string' ? sanitizeString(email, 255) : null
    const sanitizedNotes = notes && typeof notes === 'string' ? sanitizeString(notes, 5000) : null

    // Check if customer with this phone already exists for this tenant
    const { data: existingCustomer, error: checkError } = await supabase
      .from('customers')
      .select('id, name, phone')
      .eq('tenant_id', tenant.id)
      .eq('phone', sanitizedPhone)
      .maybeSingle()

    if (checkError) {
      console.error('Error checking existing customer:', checkError)
      return new Response(
        JSON.stringify({ error: 'Database error', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // If customer exists, return the existing customer
    if (existingCustomer) {
      console.log(`Customer already exists: ${existingCustomer.name} (${existingCustomer.id})`)
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Customer already exists',
          customer: existingCustomer,
          is_new: false
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Create new customer
    const { data: newCustomer, error: insertError } = await supabase
      .from('customers')
      .insert({
        tenant_id: tenant.id,
        phone: sanitizedPhone,
        name: sanitizedName,
        email: sanitizedEmail || null,
        notes: sanitizedNotes || null
      })
      .select('id, name, phone, email, notes, created_at')
      .single()

    if (insertError) {
      console.error('Error creating customer:', insertError)
      return new Response(
        JSON.stringify({ error: 'Failed to create customer', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`New customer created: ${newCustomer.name} (${newCustomer.id})`)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Customer created successfully',
        customer: newCustomer,
        is_new: true
      }),
      { 
        status: 201, 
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