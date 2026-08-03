// ============================================================================
// SENTIO TRADE — ALERT & TRIGGER LOG ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query } from '../config/database.js';

const router = Router();

// GET /api/alerts — Get triggered alert history
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = req.query.userId as string || 'demo-user';
    const limit = parseInt(req.query.limit as string || '50', 10);

    const alerts = await query(
      `SELECT * FROM trigger_logs WHERE user_id = $1 ORDER BY triggered_at DESC LIMIT $2`,
      [userId, limit]
    );

    res.json({ data: alerts });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
