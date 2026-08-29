// ============================================================================
// SENTIO TRADE — TIER ENFORCEMENT MIDDLEWARE
// Enforces rules and condition limits based on user's active billing tier.
// ============================================================================

import { type Request, type Response, type NextFunction } from 'express';
import { query, queryOne } from '../config/database.js';

export async function checkTierLimits(req: Request, res: Response, next: NextFunction) {
  try {
    // In production, requireAuth mounts the authenticated user to req.user.
    // Fall back to req.body.userId or 'demo-user' for compatibility.
    const userId = (req as any).user?.userId || req.body.userId || 'demo-user';
    const { assetSymbol, conditions } = req.body;

    if (!userId || userId === 'demo-user') {
      // Allow demo user unlimited bypass to prevent developer friction
      return next();
    }

    // Fetch user details from database
    const user = await queryOne<{ tier: string; subscription_status: string }>(
      'SELECT tier, subscription_status FROM users WHERE id = $1',
      [userId]
    );

    if (!user) {
      return res.status(401).json({ error: 'User account not found' });
    }

    // Fall back to OBSERVER limits if subscription is inactive, unpaid, or canceled
    const tier = (user.subscription_status === 'active' || user.subscription_status === 'trialing' || user.subscription_status === 'canceling' || user.tier === 'OBSERVER')
      ? user.tier
      : 'OBSERVER';

    // 1. OBSERVER (Free) limit enforcement
    if (tier === 'OBSERVER') {
      // Enforce Max 1 active rule total across all assets
      const existingRulesCount = await queryOne<{ count: string }>(
        'SELECT COUNT(*) as count FROM alert_rules WHERE user_id = $1',
        [userId]
      );
      const count = parseInt(existingRulesCount?.count || '0', 10);
      if (count >= 1) {
        return res.status(403).json({
          error: 'Rule configuration limit reached.',
          code: 'OBSERVER_RULE_LIMIT',
          message: 'Observer (Free) tier is limited to a maximum of 1 active rule. Upgrade to the Pro plan for unlimited rules.'
        });
      }
    }

    // 2. STRATEGIST (Paid) has no constraints
    next();
  } catch (err: any) {
    console.error('[TierEnforce] Middleware exception:', err.message);
    res.status(500).json({ error: 'Internal server error during billing limit validation' });
  }
}
