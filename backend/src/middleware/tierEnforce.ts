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
    const tier = (user.subscription_status === 'active' || user.subscription_status === 'trialing' || user.tier === 'OBSERVER')
      ? user.tier
      : 'OBSERVER';

    // 1. OBSERVER (Free) limit enforcement
    if (tier === 'OBSERVER') {
      return res.status(403).json({
        error: 'Confluence rules are locked on the Observer plan.',
        code: 'OBSERVER_LIMIT_REACHED',
        message: 'Upgrade to the Strategist or Market Maker plan to set automated confluence triggers.'
      });
    }

    // 2. STRATEGIST ($29/mo) limit enforcement
    if (tier === 'STRATEGIST') {
      // Enforce Max 5 conditions per rule
      if (Array.isArray(conditions) && conditions.length > 5) {
        return res.status(403).json({
          error: 'Condition limit exceeded.',
          code: 'STRATEGIST_CONDITION_LIMIT',
          message: 'Strategist tier is limited to a maximum of 5 conditions per rule. Upgrade to Market Maker for unlimited condition confluences.'
        });
      }

      // Enforce Max 1 rule per asset
      const existingRule = await queryOne<{ id: string }>(
        'SELECT id FROM alert_rules WHERE user_id = $1 AND asset_symbol = $2 LIMIT 1',
        [userId, assetSymbol]
      );

      if (existingRule) {
        return res.status(403).json({
          error: 'Rule configuration limit reached for this asset.',
          code: 'STRATEGIST_RULE_LIMIT',
          message: `You already have a rule active for ${assetSymbol}. The Strategist plan is restricted to 1 rule per asset. Upgrade to Market Maker to configure multiple concurrent rules for a single coin.`
        });
      }
    }

    // 3. MARKET_MAKER ($45/mo) has no upper constraints
    next();
  } catch (err: any) {
    console.error('[TierEnforce] Middleware exception:', err.message);
    res.status(500).json({ error: 'Internal server error during billing limit validation' });
  }
}
