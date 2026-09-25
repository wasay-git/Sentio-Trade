// ============================================================================
// SENTIO TRADE — ACTIVATION & RETENTION TELEMETRY API
// Tracks key funnel milestones (registration, watchlist setup, rule creation,
// first alert, journal logging) for activation analytics.
// ============================================================================

import { Router } from 'express';
import { pool } from '../config/database.js';

const router = Router();

// Auto-provision table if missing
pool.query(`
  CREATE TABLE IF NOT EXISTS analytics_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    event_name VARCHAR(100) NOT NULL,
    properties JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
  CREATE INDEX IF NOT EXISTS idx_analytics_events_user ON analytics_events(user_id);
`).catch((err) => console.warn('[Analytics] Table check warning:', err.message));

/**
 * Record a user lifecycle / product event
 */
router.post('/event', async (req, res) => {
  try {
    const { eventName, properties, userId } = req.body;
    if (!eventName) {
      return res.status(400).json({ error: 'eventName is required' });
    }

    const resolvedUserId = userId || (req as any).user?.id || null;

    await pool.query(
      `INSERT INTO analytics_events (user_id, event_name, properties)
       VALUES ($1, $2, $3)`,
      [resolvedUserId, eventName, JSON.stringify(properties || {})]
    );

    res.status(201).json({ recorded: true });
  } catch (err: any) {
    console.error('[Analytics] Failed to record event:', err.message);
    res.status(500).json({ error: 'Failed to record event' });
  }
});

/**
 * Get aggregate activation funnel metrics
 */
router.get('/funnel', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT event_name, COUNT(*) as count, COUNT(DISTINCT user_id) as unique_users
      FROM analytics_events
      GROUP BY event_name
      ORDER BY count DESC
    `);

    res.json({
      funnel: result.rows,
      generatedAt: new Date().toISOString()
    });
  } catch (err: any) {
    console.error('[Analytics] Failed to fetch funnel:', err.message);
    res.status(500).json({ error: 'Failed to fetch funnel' });
  }
});

export default router;
