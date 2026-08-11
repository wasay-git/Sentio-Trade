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
  tier: 'OBSERVER' | 'STRATEGIST' | 'MARKET_MAKER'
) {
  await query(
    `UPDATE users 
     SET stripe_customer_id = COALESCE($1, stripe_customer_id),
         stripe_subscription_id = COALESCE($2, stripe_subscription_id),
         subscription_status = $3,
         tier = $4,
         updated_at = NOW()
     WHERE id = $5`,
    [customerId, subscriptionId, status, tier, userId]
  );
  console.log(`[Billing] Updated user ${userId} to ${tier} (Status: ${status})`);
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
          await updateUserSubscription(userId, customerId, subscriptionId, 'active', tier);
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
          await updateUserSubscription(user.id, customerId, subscription.id, status, tier);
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
          await updateUserSubscription(user.id, customerId, subscription.id, 'canceled', 'OBSERVER');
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
