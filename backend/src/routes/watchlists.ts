// ============================================================================
// SENTIO TRADE — WATCHLIST ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';
import { v4 as uuid } from 'uuid';

const router = Router();

// GET /api/watchlists — Get user's watchlists with items
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || req.query.userId || 'demo-user';

    const watchlists = await query(
      `SELECT w.id, w.name, w.created_at,
              COALESCE(json_agg(
                json_build_object(
                  'id', a.id, 'symbol', a.symbol, 'name', a.name,
                  'assetClass', a.asset_class, 'country', a.country
                ) ORDER BY a.symbol
              ) FILTER (WHERE a.id IS NOT NULL), '[]') as items
       FROM watchlists w
       LEFT JOIN watchlist_items wi ON wi.watchlist_id = w.id
       LEFT JOIN assets a ON a.id = wi.asset_id
       WHERE w.user_id = $1
       GROUP BY w.id
       ORDER BY w.created_at`,
      [userId]
    );

    res.json({ data: watchlists });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/watchlists — Create a new watchlist
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || req.body.userId || 'demo-user';
    const { name } = req.body;
    const id = uuid();

    await query(
      'INSERT INTO watchlists (id, user_id, name) VALUES ($1, $2, $3)',
      [id, userId, name || 'My Watchlist']
    );

    res.status(201).json({ data: { id, name: name || 'My Watchlist' } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/watchlists/:id/items — Add asset to watchlist
router.post('/:id/items', async (req: Request, res: Response) => {
  try {
    const { assetSymbol } = req.body;

    // Resolve asset by symbol
    const asset = await queryOne<any>(
      'SELECT id FROM assets WHERE symbol = $1',
      [assetSymbol.toUpperCase()]
    );
    if (!asset) return res.status(404).json({ error: `Asset ${assetSymbol} not found` });

    const itemId = uuid();
    await query(
      'INSERT INTO watchlist_items (id, watchlist_id, asset_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [itemId, req.params.id, asset.id]
    );

    res.status(201).json({ data: { id: itemId, assetSymbol } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/watchlists/:id/items/:assetSymbol — Remove asset from watchlist
router.delete('/:id/items/:assetSymbol', async (req: Request, res: Response) => {
  try {
    const asset = await queryOne<any>(
      'SELECT id FROM assets WHERE symbol = $1',
      [req.params.assetSymbol.toUpperCase()]
    );
    if (!asset) return res.status(404).json({ error: 'Asset not found' });

    await query(
      'DELETE FROM watchlist_items WHERE watchlist_id = $1 AND asset_id = $2',
      [req.params.id, asset.id]
    );

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
