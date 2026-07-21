import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-api-token",
};

// Input validation helpers
const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}$/
  return phoneRegex.test(phone.replace(/\s/g, '')) && phone.length <= 20
}

const sanitizeString = (str: string, maxLength: number): string => {
  return str.trim().slice(0, maxLength)
}

const isValidSender = (sender: string): boolean => {
  return ['customer', 'bot', 'agent'].includes(sender)
}

interface MessageInput {
  content: string;
  sender: string;
  created_at?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed", success: false }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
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

    const { customer_phone, channel, messages, customer_name, customer_email, customer_notes } = body as {
      customer_phone?: string;
      channel?: string;
      messages?: MessageInput[];
      customer_name?: string;
      customer_email?: string;
      customer_notes?: string;
    };

    // Validate required fields
    if (!customer_phone || typeof customer_phone !== 'string') {
      return new Response(
        JSON.stringify({ error: "customer_phone is required", success: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!isValidPhone(customer_phone)) {
      return new Response(
        JSON.stringify({ error: "Invalid phone format", success: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response(
        JSON.stringify({ error: "messages array is required and must not be empty", success: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate messages array (max 100 messages per request)
    if (messages.length > 100) {
      return new Response(
        JSON.stringify({ error: "Maximum 100 messages per request", success: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate each message
    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i];
      if (!msg || typeof msg !== 'object') {
        return new Response(
          JSON.stringify({ error: `Invalid message at index ${i}`, success: false }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (!msg.content || typeof msg.content !== 'string') {
        return new Response(
          JSON.stringify({ error: `Message at index ${i} must have content`, success: false }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (msg.content.length > 10000) {
        return new Response(
          JSON.stringify({ error: `Message content at index ${i} exceeds 10000 characters`, success: false }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (!msg.sender || typeof msg.sender !== 'string' || !isValidSender(msg.sender)) {
        return new Response(
          JSON.stringify({ error: `Message at index ${i} must have valid sender (customer, bot, or agent)`, success: false }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Validate channel if provided
    const validChannels = ['telegram', 'whatsapp', 'web', 'facebook', 'instagram'];
    if (channel && typeof channel === 'string' && !validChannels.includes(channel)) {
      return new Response(
        JSON.stringify({ error: "Invalid channel. Valid options: telegram, whatsapp, web, facebook, instagram", success: false }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create Supabase client with service role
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

    // Sanitize inputs
    const sanitizedPhone = sanitizeString(customer_phone, 20);
    const sanitizedChannel = channel && typeof channel === 'string' ? sanitizeString(channel, 20) : 'telegram';
    const sanitizedCustomerName = customer_name && typeof customer_name === 'string' 
      ? sanitizeString(customer_name, 100) 
      : `عميل ${sanitizedPhone}`;

    // Find or create customer by phone
    let customerId: string;
    const { data: existingCustomer, error: customerError } = await supabase
      .from("customers")
      .select("id, name")
      .eq("tenant_id", tenant.id)
      .eq("phone", sanitizedPhone)
      .maybeSingle();

    if (customerError) {
      console.error("Error finding customer:", customerError);
      return new Response(
        JSON.stringify({ error: "Database error", success: false }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (existingCustomer) {
      customerId = existingCustomer.id;
      console.log(`Found existing customer: ${existingCustomer.name} (${customerId})`);
    } else {
      // Create new customer
      const { data: newCustomer, error: createCustomerError } = await supabase
        .from("customers")
        .insert({
          tenant_id: tenant.id,
          phone: sanitizedPhone,
          name: sanitizedCustomerName,
          email: customer_email && typeof customer_email === 'string' ? sanitizeString(customer_email, 255) : null,
          notes: customer_notes && typeof customer_notes === 'string' ? sanitizeString(customer_notes, 5000) : null,
        })
        .select("id")
        .single();

      if (createCustomerError) {
        console.error("Error creating customer:", createCustomerError);
        return new Response(
          JSON.stringify({ error: "Failed to create customer", success: false }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      customerId = newCustomer.id;
      console.log(`Created new customer: ${customerId}`);
    }

    // Create conversation
    const { data: conversation, error: conversationError } = await supabase
      .from("conversations")
      .insert({
        tenant_id: tenant.id,
        customer_id: customerId,
        channel: sanitizedChannel,
        status: "active",
      })
      .select("id")
      .single();

    if (conversationError) {
      console.error("Error creating conversation:", conversationError);
      return new Response(
        JSON.stringify({ error: "Failed to create conversation", success: false }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Created conversation: ${conversation.id}`);

    // Insert messages with sanitization
    const messagesToInsert = messages.map((msg: MessageInput) => ({
      conversation_id: conversation.id,
      content: sanitizeString(msg.content, 10000),
      sender: msg.sender,
      created_at: msg.created_at || new Date().toISOString(),
    }));

    const { error: messagesError } = await supabase
      .from("messages")
      .insert(messagesToInsert);

    if (messagesError) {
      console.error("Error inserting messages:", messagesError);
      return new Response(
        JSON.stringify({ error: "Failed to save messages", success: false }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Saved ${messages.length} messages to conversation ${conversation.id}`);

    return new Response(
      JSON.stringify({
        success: true,
        conversation_id: conversation.id,
        customer_id: customerId,
        messages_count: messages.length,
        message: "Conversation logged successfully",
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", success: false }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});