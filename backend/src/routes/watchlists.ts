// ============================================================================
// SENTIO TRADE — WATCHLIST ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';
import { v4 as uuid } from 'uuid';
import { config } from '../config/index.js';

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
    const userId = (req as any).user?.userId || req.body.userId || 'demo-user';
    const { symbols } = req.body;

    if (!Array.isArray(symbols)) {
      return res.status(400).json({ error: 'symbols must be an array of strings' });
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
      const upperSymbols = symbols.map(s => s.toUpperCase());

      // Find symbols that are already registered
      const existingAssets = await query<any>(
        'SELECT symbol FROM assets WHERE symbol = ANY($1)',
        [upperSymbols]
      );
      const existingSymbols = existingAssets.map((a: any) => a.symbol);
      const missingSymbols = upperSymbols.filter(s => !existingSymbols.includes(s));

      // Resolve and seed any missing symbols
      for (const symbol of missingSymbols) {
        let name = `${symbol} Stock`;
        let assetClass = 'EQUITY';
        let country = 'US';
        let exchange = 'NASDAQ';
        let isPk = false;

        // Auto-detect Commodities based on known default list
        if (['GOLD', 'SILVER', 'USOIL', 'UKOIL'].includes(symbol)) {
          assetClass = 'COMMODITY';
        }

        const provider = config.marketData.provider;
        const polygonKey = config.marketData.polygon.apiKey;
        const marketstackKey = config.marketData.marketstack.apiKey;

        if (provider === 'binance') {
          try {
            const url = `https://api.binance.com/api/v3/exchangeInfo?symbol=${symbol}`;
            const res = await fetch(url);
            if (res.ok) {
              const body = await res.json() as any;
              if (body.symbols && body.symbols.length > 0) {
                const match = body.symbols[0];
                name = `${match.baseAsset}/${match.quoteAsset} Spot Crypto`;
                assetClass = 'CRYPTO';
                country = 'GLOBAL';
                exchange = 'BINANCE';
              } else {
                console.warn(`[Watchlist Route] Symbol ${symbol} not found on Binance`);
                continue;
              }
            } else {
              console.warn(`[Watchlist Route] Symbol ${symbol} not found on Binance (status ${res.status})`);
              continue;
            }
          } catch (err: any) {
            console.error(`[Watchlist Route] Binance symbol lookup error for ${symbol}:`, err.message);
            continue;
          }
        } else if (provider === 'marketstack' && marketstackKey && assetClass === 'EQUITY') {
          try {
            const url = `https://api.marketstack.com/v2/tickers?access_key=${marketstackKey}&search=${symbol}`;
            const res = await fetch(url);
            if (res.ok) {
              const body = await res.json() as any;
              if (body.data && body.data.length > 0) {
                const match = body.data.find((d: any) => d.symbol.toUpperCase() === symbol) || body.data[0];
                name = match.name || name;
                exchange = match.stock_exchange?.acronym || 'NASDAQ';
              } else {
                isPk = true;
              }
            } else {
              isPk = true;
            }
          } catch {
            isPk = true;
          }
        } else if (polygonKey && assetClass === 'EQUITY') {
          try {
            const url = `https://api.polygon.io/v3/reference/tickers?ticker=${symbol}&apiKey=${polygonKey}`;
            const res = await fetch(url);
            if (res.ok) {
              const body = await res.json() as any;
              if (body.results && body.results.length > 0) {
                name = body.results[0].name || name;
                exchange = body.results[0].primary_exchange || 'NASDAQ';
              } else {
                isPk = true;
              }
            } else {
              isPk = true;
            }
          } catch {
            isPk = true;
          }
        } else if (assetClass === 'EQUITY') {
          isPk = true;
        }

        if (isPk) {
          name = `${symbol} PSX Equity`;
          country = 'PK';
          exchange = 'PSX';
        }

        try {
          await query(
            `INSERT INTO assets (id, symbol, name, asset_class, country, exchange, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, true)
             ON CONFLICT (symbol) DO NOTHING`,
            [uuid(), symbol, name, assetClass, country, exchange]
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
