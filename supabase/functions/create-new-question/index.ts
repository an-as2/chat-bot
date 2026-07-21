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

    const { question, asked_by } = body as { question?: string; asked_by?: string }

    // Validate required fields
    if (!question || typeof question !== 'string' || question.trim() === '') {
      console.error('Missing required field: question')
      return new Response(
        JSON.stringify({ error: 'Question is required', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate question length
    if (question.length > 1000) {
      console.error('Question too long')
      return new Response(
        JSON.stringify({ error: 'Question must be less than 1000 characters', success: false }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate asked_by length if provided
    if (asked_by && typeof asked_by === 'string' && asked_by.length > 100) {
      console.error('asked_by too long')
      return new Response(
        JSON.stringify({ error: 'asked_by must be less than 100 characters', success: false }),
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
    const sanitizedQuestion = sanitizeString(question, 1000)
    const sanitizedAskedBy = asked_by && typeof asked_by === 'string' ? sanitizeString(asked_by, 100) : null

    // Check if this question already exists for this tenant
    const normalizedQuestion = sanitizedQuestion.toLowerCase()
    const { data: existingQuestion, error: checkError } = await supabase
      .from('new_questions')
      .select('id, question, ask_count')
      .eq('tenant_id', tenant.id)
      .ilike('question', normalizedQuestion)
      .maybeSingle()

    if (checkError) {
      console.error('Error checking existing question:', checkError)
      return new Response(
        JSON.stringify({ error: 'Database error', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // If question exists, increment ask_count
    if (existingQuestion) {
      const newCount = (existingQuestion.ask_count || 1) + 1
      const { error: updateError } = await supabase
        .from('new_questions')
        .update({ ask_count: newCount })
        .eq('id', existingQuestion.id)

      if (updateError) {
        console.error('Error updating ask_count:', updateError)
        return new Response(
          JSON.stringify({ error: 'Failed to update question', success: false }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      console.log(`Question already exists, incremented ask_count to ${newCount}`)
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Question already exists, count incremented',
          question_id: existingQuestion.id,
          ask_count: newCount,
          is_new: false
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Create new question
    const { data: newQuestion, error: insertError } = await supabase
      .from('new_questions')
      .insert({
        tenant_id: tenant.id,
        question: sanitizedQuestion,
        asked_by: sanitizedAskedBy,
        ask_count: 1
      })
      .select('id, question, asked_by, ask_count, created_at')
      .single()

    if (insertError) {
      console.error('Error creating question:', insertError)
      return new Response(
        JSON.stringify({ error: 'Failed to create question', success: false }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`New question created: ${newQuestion.id}`)

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Question created successfully',
        question_id: newQuestion.id,
        ask_count: 1,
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