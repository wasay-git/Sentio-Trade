// ============================================================================
// SENTIO TRADE — ALERT & TRIGGER LOG ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query } from '../config/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Apply authentication to all alert endpoints
router.use(requireAuth);

// GET /api/alerts — Get triggered alert history
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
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

// PUT /api/alerts/:id/feedback — Update user feedback for a triggered alert
router.put('/:id/feedback', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { feedback } = req.body; // 'MADE_MONEY' | 'SAVED_LOSS' | 'NOT_HELPFUL'
    const userId = (req as any).user.userId;

    await query(
      `UPDATE trigger_logs SET user_feedback = $1 WHERE id = $2 AND user_id = $3`,
      [feedback, id, userId]
    );

    res.json({ message: 'Feedback updated successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
