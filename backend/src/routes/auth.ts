// ============================================================================
// SENTIO TRADE — AUTH ROUTES (Register / Login)
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';
import { hashPassword, verifyPassword, signJWT, requireAuth } from '../middleware/auth.js';
import { v4 as uuid } from 'uuid';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, fullName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Check if user exists
    const existing = await queryOne('SELECT id FROM users WHERE email = $1', [email]);
    if (existing) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const id = uuid();
    const passwordHash = await hashPassword(password);

    await query(
      `INSERT INTO users (id, email, password_hash, full_name, tier)
       VALUES ($1, $2, $3, $4, 'OBSERVER')`,
      [id, email, passwordHash, fullName || null]
    );

    // Create default preferences
    await query(
      `INSERT INTO user_preferences (user_id, email_address, email_enabled)
       VALUES ($1, $2, true)`,
      [id, email]
    );

    // Create default watchlist
    await query(
      `INSERT INTO watchlists (user_id, name) VALUES ($1, 'Default Watchlist')`,
      [id]
    );

    const token = signJWT({ userId: id, email, tier: 'OBSERVER' });

    res.status(201).json({
      data: {
        token,
        user: { 
          id, 
          email, 
          fullName, 
          tier: 'OBSERVER',
          stripeCustomerId: null,
          stripeSubscriptionId: null,
          subscriptionStatus: 'inactive',
          cancelAtPeriodEnd: false
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await queryOne<any>(
      'SELECT id, email, password_hash, full_name, tier, stripe_customer_id, stripe_subscription_id, subscription_status, cancel_at_period_end FROM users WHERE email = $1 AND is_active = true',
      [email]
    );

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = signJWT({ userId: user.id, email: user.email, tier: user.tier });

    res.json({
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          tier: user.tier,
          stripeCustomerId: user.stripe_customer_id,
          stripeSubscriptionId: user.stripe_subscription_id,
          subscriptionStatus: user.subscription_status,
          cancelAtPeriodEnd: user.cancel_at_period_end
        },
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me — get current user profile
router.get('/me', requireAuth, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const user = await queryOne<any>(
      'SELECT id, email, full_name, tier, stripe_customer_id, stripe_subscription_id, subscription_status, cancel_at_period_end, created_at FROM users WHERE id = $1',
      [userId]
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    const prefs = await queryOne<any>(
      'SELECT * FROM user_preferences WHERE user_id = $1',
      [userId]
    );

    res.json({ 
      data: { 
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          tier: user.tier,
          stripeCustomerId: user.stripe_customer_id,
          stripeSubscriptionId: user.stripe_subscription_id,
          subscriptionStatus: user.subscription_status,
          cancelAtPeriodEnd: user.cancel_at_period_end,
          createdAt: user.created_at
        }, 
        preferences: prefs 
      } 
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
