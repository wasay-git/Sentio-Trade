// ============================================================================
// SENTIO TRADE — ALERT RULE ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';
import { v4 as uuid } from 'uuid';
import type { CreateRuleRequest } from '../types/index.js';
import { eventBus } from '../services/eventBus.js';
import { checkTierLimits } from '../middleware/tierEnforce.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Apply authentication to all rule endpoints
router.use(requireAuth);

// GET /api/rules — List all rules for a user
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const rules = await query(
      'SELECT * FROM alert_rules WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    res.json({ data: rules });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/rules — Create a new confluence rule
router.post('/', checkTierLimits, async (req: Request, res: Response) => {
  try {
    const body = req.body as CreateRuleRequest;
    const userId = (req as any).user.userId;
    const id = uuid();

    await query(
      `INSERT INTO alert_rules (id, user_id, asset_symbol, name, conditions, confluence_operator, channels, cooldown_minutes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        id,
        userId,
        body.assetSymbol,
        body.name || `${body.assetSymbol} Confluence Rule`,
        JSON.stringify(body.conditions),
        body.confluenceOperator || 'AND',
        body.channels || ['IN_APP'],
        body.cooldownMinutes || 60,
      ]
    );

    const rule = await queryOne('SELECT * FROM alert_rules WHERE id = $1', [id]);
    
    if (eventBus.isActive()) {
      await eventBus.publish('sentio:rules:updated', {});
    } else {
      eventBus.emit('local:rules:updated');
    }

    res.status(201).json({ data: rule });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/rules/:id — Update/Edit an existing rule
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const body = req.body as Partial<CreateRuleRequest>;
    const userId = (req as any).user.userId;
    const ruleId = req.params.id;

    await query(
      `UPDATE alert_rules 
       SET name = COALESCE($1, name),
           conditions = COALESCE($2, conditions),
           confluence_operator = COALESCE($3, confluence_operator),
           channels = COALESCE($4, channels),
           cooldown_minutes = COALESCE($5, cooldown_minutes),
           asset_symbol = COALESCE($6, asset_symbol),
           updated_at = NOW()
       WHERE id = $7 AND user_id = $8`,
      [
        body.name || null,
        body.conditions ? JSON.stringify(body.conditions) : null,
        body.confluenceOperator || null,
        body.channels || null,
        body.cooldownMinutes !== undefined ? body.cooldownMinutes : null,
        body.assetSymbol || null,
        ruleId,
        userId,
      ]
    );

    const updated = await queryOne('SELECT * FROM alert_rules WHERE id = $1', [ruleId]);

    if (eventBus.isActive()) {
      await eventBus.publish('sentio:rules:updated', {});
    } else {
      eventBus.emit('local:rules:updated');
    }

    res.json({ data: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/rules/:id — Toggle rule enabled/disabled
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { isEnabled } = req.body;
    const userId = (req as any).user.userId;

    const result = await query(
      'UPDATE alert_rules SET is_enabled = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3',
      [isEnabled, req.params.id, userId]
    );

    if (eventBus.isActive()) {
      await eventBus.publish('sentio:rules:updated', {});
    } else {
      eventBus.emit('local:rules:updated');
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/rules/:id — Delete a rule
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;

    await query('DELETE FROM alert_rules WHERE id = $1 AND user_id = $2', [req.params.id, userId]);

    if (eventBus.isActive()) {
      await eventBus.publish('sentio:rules:updated', {});
    } else {
      eventBus.emit('local:rules:updated');
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
