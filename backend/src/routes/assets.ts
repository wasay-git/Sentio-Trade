// ============================================================================
// SENTIO TRADE — ASSET ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';

const router = Router();

// GET /api/assets — List all supported assets
router.get('/', async (req: Request, res: Response) => {
  try {
    const { asset_class, country } = req.query;
    let sql = 'SELECT * FROM assets WHERE is_active = true';
    const params: any[] = [];

    if (asset_class) {
      params.push(asset_class);
      sql += ` AND asset_class = $${params.length}`;
    }
    if (country) {
      params.push(country);
      sql += ` AND country = $${params.length}`;
    }

    sql += ' ORDER BY symbol';
    const assets = await query(sql, params);
    res.json({ data: assets });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/assets/:symbol — Get single asset details
router.get('/:symbol', async (req: Request, res: Response) => {
  try {
    const asset = await queryOne(
      'SELECT * FROM assets WHERE symbol = $1 AND is_active = true',
      [(req.params.symbol as string).toUpperCase()]
    );
    if (!asset) return res.status(404).json({ error: 'Asset not found' });
    res.json({ data: asset });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
