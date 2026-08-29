// ============================================================================
// SENTIO TRADE — WATCHLIST ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';
import { v4 as uuid } from 'uuid';
import { config } from '../config/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Apply authentication to all watchlist endpoints
router.use(requireAuth);

// GET /api/watchlists — Get user's watchlists with items
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;

    const watchlists = await query(
      `SELECT w.id, w.name, w.created_at,
              COALESCE(json_agg(
                json_build_object(
                  'id', a.id, 'symbol', a.symbol, 'name', a.name,
                  'assetClass', a.asset_class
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
    const userId = (req as any).user.userId;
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
    const userId = (req as any).user.userId;
    const { assetSymbol } = req.body;

    // Verify watchlist ownership
    const watchlist = await queryOne<any>(
      'SELECT id FROM watchlists WHERE id = $1 AND user_id = $2',
      [req.params.id, userId]
    );
    if (!watchlist) return res.status(404).json({ error: 'Watchlist not found' });

    // Validate crypto symbol
    const upperSymbol = assetSymbol.toUpperCase();
    if (!upperSymbol.endsWith('USDT') && !upperSymbol.endsWith('USDT_PERP') && !['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT'].includes(upperSymbol)) {
      return res.status(400).json({ error: 'Only cryptocurrency assets are supported.' });
    }

    // Resolve asset by symbol
    let asset = await queryOne<any>(
      "SELECT id FROM assets WHERE symbol = $1 AND asset_class = 'CRYPTO'",
      [upperSymbol]
    );

    if (!asset) {
      // Auto-seed missing asset
      const isFutures = upperSymbol.endsWith('_PERP');
      const baseSymbol = isFutures ? upperSymbol.replace('_PERP', '') : upperSymbol;
      let name = isFutures ? `${baseSymbol} Perpetual Futures` : `${upperSymbol} Spot Crypto`;
      const assetClass = 'CRYPTO';

      try {
        const endpoint = isFutures
          ? `https://fapi.binance.com/fapi/v1/exchangeInfo?symbol=${baseSymbol}`
          : `https://api.binance.com/api/v3/exchangeInfo?symbol=${upperSymbol}`;
        const res = await fetch(endpoint);
        if (res.ok) {
          const body = await res.json() as any;
          if (body.symbols && body.symbols.length > 0) {
            const match = body.symbols[0];
            name = isFutures
              ? `${match.baseAsset}/${match.quoteAsset} Perpetual Futures`
              : `${match.baseAsset}/${match.quoteAsset} Spot Crypto`;
          }
        }
      } catch (err: any) {
        console.warn(`[Watchlist Route] Binance symbol lookup error for ${upperSymbol}:`, err.message);
      }

      const assetId = uuid();
      await query(
        `INSERT INTO assets (id, symbol, name, asset_class, is_active)
         VALUES ($1, $2, $3, $4, true)
         ON CONFLICT (symbol) DO NOTHING`,
        [assetId, upperSymbol, name, assetClass]
      );
      asset = { id: assetId };
    }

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
    const userId = (req as any).user.userId;

    // Verify watchlist ownership
    const watchlist = await queryOne<any>(
      'SELECT id FROM watchlists WHERE id = $1 AND user_id = $2',
      [req.params.id, userId]
    );
    if (!watchlist) return res.status(404).json({ error: 'Watchlist not found' });

    const asset = await queryOne<any>(
      'SELECT id FROM assets WHERE symbol = $1',
      [(req.params.assetSymbol as string).toUpperCase()]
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

// PUT /api/watchlists — Sync/replace user's entire default watchlist
router.put('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.userId;
    const { symbols } = req.body;

    if (!Array.isArray(symbols)) {
      return res.status(400).json({ error: 'symbols must be an array of strings' });
    }

    const upperSymbols = symbols.map(s => s.toUpperCase());

    // Validate all symbols are crypto
    const invalidSymbols = upperSymbols.filter(s => 
      !s.endsWith('USDT') && 
      !s.endsWith('USDT_PERP') && 
      !['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT'].includes(s)
    );
    if (invalidSymbols.length > 0) {
      return res.status(400).json({ error: `Only cryptocurrency assets are supported. Invalid symbols: ${invalidSymbols.join(', ')}` });
    }

    // 1. Find or create the default watchlist for the user
    let watchlist = await queryOne<any>(
      'SELECT id FROM watchlists WHERE user_id = $1 ORDER BY created_at LIMIT 1',
      [userId]
    );

    if (!watchlist) {
      const id = uuid();
      await query(
        'INSERT INTO watchlists (id, user_id, name) VALUES ($1, $2, $3)',
        [id, userId, 'Default Watchlist']
      );
      watchlist = { id };
    }

    const watchlistId = watchlist.id;

    // 2. Clear all current items
    await query('DELETE FROM watchlist_items WHERE watchlist_id = $1', [watchlistId]);

    // 3. Insert new items if symbols array is not empty
    if (symbols.length > 0) {
      // Find symbols that are already registered
      const existingAssets = await query<any>(
        'SELECT symbol FROM assets WHERE symbol = ANY($1)',
        [upperSymbols]
      );
      const existingSymbols = existingAssets.map((a: any) => a.symbol);
      const missingSymbols = upperSymbols.filter(s => !existingSymbols.includes(s));

      // Resolve and seed any missing symbols
      for (const symbol of missingSymbols) {
        const isFutures = symbol.endsWith('_PERP');
        const baseSymbol = isFutures ? symbol.replace('_PERP', '') : symbol;
        let name = isFutures ? `${baseSymbol} Perpetual Futures` : `${symbol} Spot Crypto`;
        const assetClass = 'CRYPTO';

        try {
          const endpoint = isFutures
            ? `https://fapi.binance.com/fapi/v1/exchangeInfo?symbol=${baseSymbol}`
            : `https://api.binance.com/api/v3/exchangeInfo?symbol=${symbol}`;
          const res = await fetch(endpoint);
          if (res.ok) {
            const body = await res.json() as any;
            if (body.symbols && body.symbols.length > 0) {
              const match = body.symbols[0];
              name = isFutures
                ? `${match.baseAsset}/${match.quoteAsset} Perpetual Futures`
                : `${match.baseAsset}/${match.quoteAsset} Spot Crypto`;
            }
          }
        } catch (err: any) {
          console.warn(`[Watchlist Route] Binance symbol lookup error for ${symbol}:`, err.message);
        }

        try {
          await query(
            `INSERT INTO assets (id, symbol, name, asset_class, is_active)
             VALUES ($1, $2, $3, $4, true)
             ON CONFLICT (symbol) DO NOTHING`,
            [uuid(), symbol, name, assetClass]
          );
          console.log(`[Watchlist Route] Auto-seeded new asset: ${symbol} (${name})`);
        } catch (dbErr: any) {
          console.error(`[Watchlist Route] Failed to auto-insert symbol ${symbol}:`, dbErr.message);
        }
      }

      // Query database again including any newly inserted assets
      const allAssets = await query<any>(
        'SELECT id, symbol FROM assets WHERE symbol = ANY($1)',
        [upperSymbols]
      );

      for (const asset of allAssets) {
        await query(
          'INSERT INTO watchlist_items (id, watchlist_id, asset_id) VALUES ($1, $2, $3)',
          [uuid(), watchlistId, asset.id]
        );
      }
    }

    // 4. Update the WebSocket connection cache dynamically
    try {
      const { updateClientWatchlistCache } = await import('../server.js');
      updateClientWatchlistCache(userId, symbols.map(s => s.toUpperCase()));
    } catch (wsErr: any) {
      console.warn('[Watchlist Route] Failed to update socket cache:', wsErr.message);
    }

    res.json({ success: true, message: 'Watchlist updated successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
