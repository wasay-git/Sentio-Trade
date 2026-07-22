// ============================================================================
// SENTIO TRADE — NEWS CLUSTER ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query } from '../config/database.js';

const router = Router();

// GET /api/clusters — Get active story clusters
router.get('/', async (req: Request, res: Response) => {
  try {
    const { urgency, asset, limit } = req.query;
    let sql = 'SELECT * FROM news_clusters WHERE 1=1';
    const params: any[] = [];

    if (urgency) {
      params.push(urgency);
      sql += ` AND urgency = $${params.length}`;
    }

    if (asset) {
      params.push(asset);
      sql += ` AND $${params.length} = ANY(affected_assets)`;
    }

    sql += ' ORDER BY created_at DESC';
    sql += ` LIMIT $${params.length + 1}`;
    params.push(parseInt(limit as string || '20', 10));

    const clusters = await query(sql, params);
    res.json({ data: clusters });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/clusters/:id — Get single cluster with sources
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const [cluster] = await query(
      'SELECT * FROM news_clusters WHERE id = $1',
      [req.params.id]
    );
    if (!cluster) return res.status(404).json({ error: 'Cluster not found' });
    res.json({ data: cluster });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
