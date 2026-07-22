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

// GET /api/alerts/stats — Get backtest performance stats
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const symbol = req.query.symbol as string;
    let whereClause = 'WHERE user_id = $1';
    const params: any[] = [req.query.userId || 'demo-user'];

    if (symbol) {
      params.push(symbol);
      whereClause += ` AND asset_symbol = $${params.length}`;
    }

    const [stats] = await query(
      `SELECT
        COUNT(*) as total_triggers,
        COUNT(CASE WHEN return_3d > 0 THEN 1 END) as winning_trades,
        ROUND(AVG(return_3d)::numeric, 4) as avg_return_3d,
        ROUND(AVG(return_24h)::numeric, 4) as avg_return_24h,
        ROUND(AVG(confluence_score)::numeric, 1) as avg_confluence_score
      FROM trigger_logs
      ${whereClause}`,
      params
    );

    const totalTriggers = parseInt(stats?.total_triggers || '0', 10);
    const winningTrades = parseInt(stats?.winning_trades || '0', 10);
    const winRate = totalTriggers > 0 ? ((winningTrades / totalTriggers) * 100).toFixed(1) : '0';

    res.json({
      data: {
        totalTriggers,
        winningTrades,
        winRate: parseFloat(winRate),
        avgReturn3d: parseFloat(stats?.avg_return_3d || '0'),
        avgReturn24h: parseFloat(stats?.avg_return_24h || '0'),
        avgConfluenceScore: parseFloat(stats?.avg_confluence_score || '0'),
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
