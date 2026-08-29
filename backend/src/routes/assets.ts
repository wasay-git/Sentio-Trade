// ============================================================================
// SENTIO TRADE — ASSET ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';

const router = Router();

// GET /api/assets — List all supported assets
router.get('/', async (req: Request, res: Response) => {
  try {
    const assets = await query(
      "SELECT * FROM assets WHERE is_active = true AND asset_class = 'CRYPTO' ORDER BY symbol"
    );
    res.json({ data: assets });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/assets/crypto-symbols — Fetch all valid USDT spot & futures trading pairs from Binance
router.get('/crypto-symbols', async (req: Request, res: Response) => {
  try {
    const spotResponse = await fetch('https://api.binance.com/api/v3/ticker/price');
    const futuresResponse = await fetch('https://fapi.binance.com/fapi/v1/ticker/price').catch(() => null);

    const spotPairs: string[] = [];
    if (spotResponse.ok) {
      const spotData = await spotResponse.json() as any[];
      spotPairs.push(
        ...spotData
          .filter((item: any) => item.symbol && item.symbol.endsWith('USDT'))
          .map((item: any) => item.symbol)
      );
    } else {
      throw new Error(`Binance Spot API error: ${spotResponse.status}`);
    }

    const futuresPairs: string[] = [];
    if (futuresResponse && futuresResponse.ok) {
      const futuresData = await futuresResponse.json() as any[];
      futuresPairs.push(
        ...futuresData
          .filter((item: any) => item.symbol && item.symbol.endsWith('USDT'))
          .map((item: any) => `${item.symbol}_PERP`)
      );
    }

    const allPairs = [...spotPairs, ...futuresPairs].sort();
    res.json({ data: allPairs });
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
