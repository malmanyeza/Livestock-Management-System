import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, PLAN_PRICING, getServiceClient } from '../_shared/stripe.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    if (!stripeSecret) {
      return new Response(
        JSON.stringify({
          error:
            'Stripe is not configured yet. Please set STRIPE_SECRET_KEY in Supabase Edge Function secrets.',
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false },
    });

    const {
      data: { user },
      error: userErr,
    } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const planId = String(body.planId || '').toLowerCase();
    const billingCycle = body.billingCycle === 'annual' ? 'annual' : 'monthly';
    const defaultBaseUrl = 'https://malmanyeza.github.io/Livestock-Management-System/subscription';
    const successUrl = String(body.successUrl || '').trim() || `${defaultBaseUrl}?payment=success`;
    const cancelUrl = String(body.cancelUrl || '').trim() || `${defaultBaseUrl}?payment=cancelled`;

    const plan = PLAN_PRICING[planId];
    if (!plan) {
      return new Response(JSON.stringify({ error: `Invalid paid plan: ${planId}` }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const unitAmount = billingCycle === 'annual' ? plan.annualCents : plan.monthlyCents;
    const interval = billingCycle === 'annual' ? 'year' : 'month';

    const adminClient = getServiceClient();
    const { data: profile } = await adminClient
      .from('profiles')
      .select('stripe_customer_id, email')
      .eq('id', user.id)
      .maybeSingle();

    const params = new URLSearchParams();
    params.append('mode', 'subscription');
    params.append('success_url', successUrl);
    params.append('cancel_url', cancelUrl);
    params.append('client_reference_id', user.id);
    params.append('line_items[0][quantity]', '1');
    params.append('line_items[0][price_data][currency]', 'usd');
    params.append('line_items[0][price_data][unit_amount]', String(unitAmount));
    params.append('line_items[0][price_data][recurring][interval]', interval);
    params.append('line_items[0][price_data][product_data][name]', plan.name);
    params.append(
      'line_items[0][price_data][product_data][description]',
      `${billingCycle === 'annual' ? 'Annual' : 'Monthly'} subscription for Zvipfuwo`
    );
    params.append('metadata[user_id]', user.id);
    params.append('metadata[plan_id]', planId);
    params.append('metadata[billing_cycle]', billingCycle);
    params.append('subscription_data[metadata][user_id]', user.id);
    params.append('subscription_data[metadata][plan_id]', planId);
    params.append('subscription_data[metadata][billing_cycle]', billingCycle);

    if (profile?.stripe_customer_id) {
      params.append('customer', profile.stripe_customer_id);
    } else if (user.email || profile?.email) {
      params.append('customer_email', user.email || profile.email);
    }

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const session = await stripeRes.json();
    if (!stripeRes.ok || !session.url) {
      return new Response(
        JSON.stringify({ error: session?.error?.message || 'Failed to create Stripe Checkout session' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const reference = `STR-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    await adminClient.from('payments').insert({
      user_id: user.id,
      reference,
      plan_id: planId,
      billing_cycle: billingCycle,
      amount: unitAmount / 100,
      currency: 'USD',
      payment_method: 'stripe',
      stripe_session_id: session.id,
      redirect_url: session.url,
      status: 'pending',
    });

    return new Response(
      JSON.stringify({
        ok: true,
        url: session.url,
        sessionId: session.id,
        reference,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[stripe-checkout] Error:', err);
    return new Response(JSON.stringify({ error: err.message || 'Failed to start checkout' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
