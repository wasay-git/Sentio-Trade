// ============================================================================
// SENTIO TRADE — SIMULATE ROUTE (Demo Event Trigger)
// ============================================================================

import { Router, type Request, type Response } from 'express';
import type { ConfluenceEvaluator } from '../services/confluenceEvaluator.js';

export function createSimulateRouter(
  confluenceEvaluator: ConfluenceEvaluator
): Router {
  const router = Router();

  // POST /api/simulate — Trigger a simulated price tick event
  router.post('/', async (req: Request, res: Response) => {
    try {
      const { symbol, price } = req.body;
      const targetSymbol = symbol || 'BTCUSDT';
      const targetPrice = parseFloat(price) || 75000;

      const mockTick = {
        assetId: targetSymbol,
        price: targetPrice,
        volume: 250000,
        high: targetPrice,
        low: targetPrice,
        rsi14: 75, // Overbought RSI
        ema20: targetPrice - 1000,
        ema50: targetPrice - 2000,
        smaVolume20: 100000,
        timestamp: new Date()
      };

      confluenceEvaluator.onTick(mockTick as any);

      res.json({
        data: mockTick,
        message: `Simulated tick for ${targetSymbol} at $${targetPrice}.`,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
