import { getServiceClient, verifyStripeSignature } from '../_shared/stripe.ts';

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  try {
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
    if (!webhookSecret) {
      console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET is missing');
      return new Response('Webhook secret not configured', { status: 500 });
    }

    const sigHeader = req.headers.get('stripe-signature') || '';
    const rawBody = await req.text();

    const isValid = await verifyStripeSignature(rawBody, sigHeader, webhookSecret);
    if (!isValid) {
      console.error('[stripe-webhook] Invalid Stripe signature');
      return new Response('Invalid signature', { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const adminClient = getServiceClient();

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userId = session.metadata?.user_id || session.client_reference_id;
      const planId = session.metadata?.plan_id || 'gold';
      const billingCycle = session.metadata?.billing_cycle || 'monthly';
      const customerId = session.customer || null;
      const subscriptionId = session.subscription || null;

      if (userId) {
        const days = billingCycle === 'annual' ? 365 : 30;
        const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

        await adminClient
          .from('profiles')
          .update({
            subscription_tier: planId,
            subscription_status: 'active',
            subscription_billing_cycle: billingCycle,
            subscription_expires_at: expiresAt,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscriptionId,
            over_limit_since: null,
          })
          .eq('id', userId);
      }

      if (session.id) {
        await adminClient
          .from('payments')
          .update({
            status: 'paid',
            raw_response: session,
            updated_at: new Date().toISOString(),
          })
          .eq('stripe_session_id', session.id);
      }
    } else if (
      event.type === 'customer.subscription.updated' ||
      event.type === 'customer.subscription.deleted'
    ) {
      const sub = event.data.object;
      const userId = sub.metadata?.user_id;
      const planId = sub.metadata?.plan_id;
      const billingCycle = sub.metadata?.billing_cycle;
      const isActive = sub.status === 'active' || sub.status === 'trialing';
      const expiresAt = sub.current_period_end
        ? new Date(sub.current_period_end * 1000).toISOString()
        : null;

      const updateFields: Record<string, any> = {
        subscription_status: isActive ? 'active' : 'cancelled',
        subscription_expires_at: expiresAt,
      };
      if (!isActive) {
        updateFields.subscription_tier = 'bronze';
      } else if (planId) {
        updateFields.subscription_tier = planId;
        if (billingCycle) updateFields.subscription_billing_cycle = billingCycle;
      }

      if (userId) {
        await adminClient.from('profiles').update(updateFields).eq('id', userId);
      } else if (sub.customer) {
        await adminClient
          .from('profiles')
          .update(updateFields)
          .eq('stripe_customer_id', sub.customer);
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    console.error('[stripe-webhook] Error:', err);
    return new Response(err.message || 'Webhook error', { status: 500 });
  }
});
