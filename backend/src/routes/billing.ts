// ============================================================================
// SENTIO TRADE — BILLING & STRIPE ROUTES
// Handles Checkout Sessions, Customer Billing Portals, and Stripe Webhooks.
// Includes a fallback Mock Mode when STRIPE_SECRET_KEY is missing in env.
// ============================================================================

import { Router, type Request, type Response } from 'express';
import Stripe from 'stripe';
import { query, queryOne } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Retrieve keys from environment configuration
const stripeSecretKey = process.env.STRIPE_SECRET_KEY || '';
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

const isMockMode = !stripeSecretKey;

// Initialize Stripe if secret key is present
const stripe = !isMockMode ? new Stripe(stripeSecretKey, { apiVersion: '2024-06-20' as any }) : null;

// Pricing configurations (fallback sandbox prices)
const PRICE_IDS = {
  STRATEGIST: process.env.STRIPE_STRATEGIST_PRICE_ID || 'price_strategist_mock',
  MARKET_MAKER: process.env.STRIPE_MARKET_MAKER_PRICE_ID || 'price_market_maker_mock',
};

if (isMockMode) {
  console.log('[Billing] STRIPE_SECRET_KEY is empty. Initialized in MOCK BILLING MODE.');
} else {
  console.log('[Billing] Stripe Billing router initialized with live API integration.');
}

// Helper to update user tier in database
async function updateUserSubscription(
  userId: string, 
  customerId: string | null, 
  subscriptionId: string | null, 
  status: string, 
  tier: 'OBSERVER' | 'STRATEGIST' | 'MARKET_MAKER',
  cancelAtPeriodEnd: boolean = false
) {
  await query(
    `UPDATE users 
     SET stripe_customer_id = COALESCE($1, stripe_customer_id),
         stripe_subscription_id = COALESCE($2, stripe_subscription_id),
         subscription_status = $3,
         tier = $4,
         cancel_at_period_end = $5,
         updated_at = NOW()
     WHERE id = $6`,
    [customerId, subscriptionId, status, tier, cancelAtPeriodEnd, userId]
  );
  console.log(`[Billing] Updated user ${userId} to ${tier} (Status: ${status}, CancelAtPeriodEnd: ${cancelAtPeriodEnd})`);
}

// POST /api/billing/checkout-session
router.post('/checkout-session', requireAuth, async (req: Request, res: Response) => {
  try {
    const { tier } = req.body;
    const userId = (req as any).user.userId;
    const userEmail = (req as any).user.email;

    if (tier !== 'STRATEGIST' && tier !== 'MARKET_MAKER') {
      return res.status(400).json({ error: 'Invalid subscription tier selected' });
    }

    if (isMockMode) {
      // Mock mode checkout session path
      console.log(`[Billing] [MOCK] Creating mock checkout session for ${tier}`);
      const mockCheckoutUrl = `${frontendUrl}/dashboard?mock-checkout=success&tier=${tier}`;
      return res.json({ data: { url: mockCheckoutUrl } });
    }

    // Live Stripe integration checkout path
    const priceId = PRICE_IDS[tier as keyof typeof PRICE_IDS];
    if (!priceId || priceId.includes('mock')) {
      return res.status(400).json({ error: `Stripe price ID for tier ${tier} is not configured.` });
    }

    // Retrieve user's existing Stripe customer ID if any
    const userRow = await queryOne<{ stripe_customer_id: string }>('SELECT stripe_customer_id FROM users WHERE id = $1', [userId]);
    const customerId = userRow?.stripe_customer_id || undefined;

    const session = await stripe!.checkout.sessions.create({
      payment_method_types: ['card'],
      customer: customerId,
      customer_email: customerId ? undefined : userEmail,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${frontendUrl}/dashboard?checkout-success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/dashboard?checkout-cancel=true`,
      client_reference_id: userId,
      metadata: {
        tier,
      },
    });

    res.json({ data: { url: session.url } });
  } catch (err: any) {
    console.error('[Billing] Checkout session error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/portal-session
router.post('/portal-session', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;

    const user = await queryOne<any>(
      'SELECT stripe_customer_id, tier FROM users WHERE id = $1', 
      [userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (isMockMode) {
      // Mock mode customer portal path
      console.log(`[Billing] [MOCK] Opening mock customer billing portal`);
      const mockPortalUrl = `${frontendUrl}/dashboard?mock-portal=success`;
      return res.json({ data: { url: mockPortalUrl } });
    }

    // Live customer portal session path
    if (!user.stripe_customer_id) {
      return res.status(400).json({ error: 'No billing records found. Please upgrade to a plan first.' });
    }

    const session = await stripe!.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: `${frontendUrl}/dashboard`,
    });

    res.json({ data: { url: session.url } });
  } catch (err: any) {
    console.error('[Billing] Portal session error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Developer Triggered mock update endpoint (helps testing offline)
router.post('/mock-upgrade', requireAuth, async (req: Request, res: Response) => {
  try {
    const { tier } = req.body;
    const userId = (req as any).user.userId;

    if (tier !== 'OBSERVER' && tier !== 'STRATEGIST' && tier !== 'MARKET_MAKER') {
      return res.status(400).json({ error: 'Invalid target tier' });
    }

    await updateUserSubscription(
      userId,
      `cus_mock_${userId.substring(0, 8)}`,
      `sub_mock_${userId.substring(0, 8)}`,
      tier === 'OBSERVER' ? 'inactive' : 'active',
      tier
    );

    res.json({ data: { success: true, message: `Successfully mocked upgrade/downgrade to ${tier}` } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/cancel-subscription
router.post('/cancel-subscription', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const userRow = await queryOne<any>(
      'SELECT stripe_subscription_id, tier FROM users WHERE id = $1', 
      [userId]
    );

    if (!userRow || userRow.tier === 'OBSERVER') {
      return res.status(400).json({ error: 'No active paid subscription found.' });
    }

    if (isMockMode) {
      console.log(`[Billing] [MOCK] Mocking cancel-subscription at period end for user ${userId}`);
      await query(
        'UPDATE users SET cancel_at_period_end = true, subscription_status = $1 WHERE id = $2',
        ['canceling', userId]
      );
      return res.json({ data: { success: true, message: 'Mock subscription set to cancel at end of current billing cycle.' } });
    }

    const subId = userRow.stripe_subscription_id;
    if (!subId) {
      return res.status(400).json({ error: 'Stripe subscription ID not found on profile.' });
    }

    // Call live Stripe API to cancel at period end
    await stripe!.subscriptions.update(subId, { cancel_at_period_end: true });
    await query(
      'UPDATE users SET cancel_at_period_end = true, subscription_status = $1 WHERE id = $2',
      ['canceling', userId]
    );

    res.json({ data: { success: true, message: 'Subscription successfully set to cancel next month.' } });
  } catch (err: any) {
    console.error('[Billing] Cancel subscription error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/reactivate-subscription
router.post('/reactivate-subscription', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const userRow = await queryOne<any>(
      'SELECT stripe_subscription_id, tier FROM users WHERE id = $1', 
      [userId]
    );

    if (!userRow || userRow.tier === 'OBSERVER') {
      return res.status(400).json({ error: 'No active paid subscription found.' });
    }

    if (isMockMode) {
      console.log(`[Billing] [MOCK] Mocking reactivate-subscription for user ${userId}`);
      await query(
        'UPDATE users SET cancel_at_period_end = false, subscription_status = $1 WHERE id = $2',
        ['active', userId]
      );
      return res.json({ data: { success: true, message: 'Mock subscription successfully reactivated.' } });
    }

    const subId = userRow.stripe_subscription_id;
    if (!subId) {
      return res.status(400).json({ error: 'Stripe subscription ID not found.' });
    }

    // Call Stripe to turn auto-renew back on
    await stripe!.subscriptions.update(subId, { cancel_at_period_end: false });
    await query(
      'UPDATE users SET cancel_at_period_end = false, subscription_status = $1 WHERE id = $2',
      ['active', userId]
    );

    res.json({ data: { success: true, message: 'Subscription successfully reactivated.' } });
  } catch (err: any) {
    console.error('[Billing] Reactivate subscription error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/change-tier
router.post('/change-tier', requireAuth, async (req: Request, res: Response) => {
  try {
    const { targetTier } = req.body;
    const userId = (req as any).user.userId;

    if (targetTier !== 'STRATEGIST' && targetTier !== 'MARKET_MAKER') {
      return res.status(400).json({ error: 'Invalid target tier selected.' });
    }

    const userRow = await queryOne<any>(
      'SELECT stripe_subscription_id, stripe_customer_id, tier FROM users WHERE id = $1', 
      [userId]
    );

    if (!userRow || userRow.tier === 'OBSERVER') {
      return res.status(400).json({ error: 'No active subscription found to change tiers.' });
    }

    if (isMockMode) {
      console.log(`[Billing] [MOCK] Changing mock subscription tier from ${userRow.tier} to ${targetTier}`);
      await updateUserSubscription(
        userId,
        userRow.stripe_customer_id,
        userRow.stripe_subscription_id,
        'active',
        targetTier,
        false
      );
      return res.json({ data: { success: true, message: `Mock plan successfully updated to ${targetTier}.` } });
    }

    const subId = userRow.stripe_subscription_id;
    if (!subId) {
      return res.status(400).json({ error: 'Stripe subscription ID not found on profile.' });
    }

    // Retrieve active subscription and update its price items in Stripe
    const subscription = await stripe!.subscriptions.retrieve(subId);
    const priceId = PRICE_IDS[targetTier as keyof typeof PRICE_IDS];
    if (!priceId || priceId.includes('mock')) {
      return res.status(400).json({ error: `Price ID for tier ${targetTier} is not configured.` });
    }

    await stripe!.subscriptions.update(subId, {
      items: [{
        id: subscription.items.data[0].id,
        price: priceId,
      }],
      proration_behavior: 'always_invoice',
      cancel_at_period_end: false // Reset auto-renew if they downgrade/upgrade
    });

    await updateUserSubscription(
      userId,
      userRow.stripe_customer_id,
      subId,
      'active',
      targetTier,
      false
    );

    res.json({ data: { success: true, message: `Successfully updated plan to ${targetTier}.` } });
  } catch (err: any) {
    console.error('[Billing] Change tier error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/billing/webhook
// Note: Webhook endpoint requires raw body parsing for live verification
router.post('/webhook', async (req: Request, res: Response) => {
  if (isMockMode) {
    return res.status(400).send('Stripe webhooks are not active in mock billing mode.');
  }

  const sig = req.headers['stripe-signature'] as string;
  let event: Stripe.Event;

  try {
    // For live Stripe webhook, verify request signature using express raw payload
    const rawBody = (req as any).rawBody || req.body;
    event = stripe!.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err: any) {
    console.error(`[Billing Webhook] Signature verification failed:`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id;
        const customerId = session.customer as string;
        const subscriptionId = session.subscription as string;
        const tier = session.metadata?.tier as 'STRATEGIST' | 'MARKET_MAKER';

        if (userId && tier) {
          await updateUserSubscription(userId, customerId, subscriptionId, 'active', tier, false);
        }
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        const status = subscription.status;

        // Retrieve user by Stripe customer ID
        const user = await queryOne<{ id: string, tier: string }>(
          'SELECT id, tier FROM users WHERE stripe_customer_id = $1', 
          [customerId]
        );

        if (user) {
          let tier: 'OBSERVER' | 'STRATEGIST' | 'MARKET_MAKER' = user.tier as any;
          if (status === 'unpaid' || status === 'past_due' || status === 'canceled') {
            tier = 'OBSERVER'; // Fallback to free tier on billing failure
          }
          await updateUserSubscription(user.id, customerId, subscription.id, status, tier, subscription.cancel_at_period_end);
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;

        const user = await queryOne<{ id: string }>(
          'SELECT id FROM users WHERE stripe_customer_id = $1', 
          [customerId]
        );

        if (user) {
          await updateUserSubscription(user.id, customerId, subscription.id, 'canceled', 'OBSERVER', false);
        }
        break;
      }

      default:
        console.log(`[Billing Webhook] Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (err: any) {
    console.error(`[Billing Webhook] Processing failed:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
