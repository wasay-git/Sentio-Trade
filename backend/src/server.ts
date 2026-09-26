// ============================================================================
// SENTIO TRADE — EXPRESS SERVER & SERVICE ORCHESTRATOR
// Boots the API server, WebSocket tick stream, and connects
// the MarketData → ClusteringEngine → ConfluenceEvaluator → NotificationRouter pipeline.
// ============================================================================

import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { config } from './config/index.js';
import { testConnection, query, queryOne } from './config/database.js';
import { authMiddleware } from './middleware/auth.js';
import { v4 as uuid } from 'uuid';

// Services
import { MarketDataService } from './services/marketData.js';
import { ConfluenceEvaluator } from './services/confluenceEvaluator.js';
import { notificationQueue } from './services/notificationQueue.js';
import { eventBus } from './services/eventBus.js';

// Routes
import assetRoutes from './routes/assets.js';
import ruleRoutes from './routes/rules.js';
import alertRoutes from './routes/alerts.js';
import authRoutes from './routes/auth.js';
import watchlistRoutes from './routes/watchlists.js';
import preferenceRoutes from './routes/preferences.js';
import billingRoutes from './routes/billing.js';
import copilotRoutes from './routes/copilot.js';
import journalRoutes from './routes/journal.js';
import statusRoutes from './routes/status.js';
import analyticsRoutes from './routes/analytics.js';
import { supportRoutes } from './routes/support.js';
import { reviewRoutes } from './routes/reviews.js';

import type { MarketTick } from './types/index.js';

// ── Express App Setup ────────────────────────────────────────────────────────

const app = express();
const httpServer = createServer(app);

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json({
  limit: '20mb',
  verify: (req: any, res, buf) => {
    if (req.originalUrl && req.originalUrl.includes('/webhook')) {
      req.rawBody = buf;
    }
  }
}));
app.use(authMiddleware);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'sentio-trade-backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    wsClients: wsClients.size,
  });
});

// ── Core Service Instances ─────────────────────────────────────────────────

const confluenceEvaluator = new ConfluenceEvaluator();
const marketDataService = new MarketDataService();

// ── REST API Routes ────────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/watchlists', watchlistRoutes);
app.use('/api/preferences', preferenceRoutes);
app.use('/api/billing', billingRoutes);
// app.use('/api/copilot', copilotRoutes); // V2 Feature: Gated for V1 launch (Preview only)
app.use('/api/journal', journalRoutes);
app.use('/api/status', statusRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/reviews', reviewRoutes);

// ── WebSocket Server (Real-time tick stream to frontend clients) ───────────

interface ClientConnection {
  userId: string;
  watchlistSymbols: string[];
}

const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
const wsClients = new Map<WebSocket, ClientConnection>();

async function getUserWatchlistSymbols(userId: string): Promise<string[]> {
  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId);
    if (!isUuid) {
      return ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT'];
    }

    const defaultWatchlist = await queryOne<any>(
      'SELECT id FROM watchlists WHERE user_id = $1 ORDER BY created_at LIMIT 1',
      [userId]
    );
    if (defaultWatchlist) {
      const items = await query(
        `SELECT a.symbol FROM watchlist_items wi
         JOIN assets a ON a.id = wi.asset_id
         WHERE wi.watchlist_id = $1`,
        [defaultWatchlist.id]
      );
      return items.map((i: any) => i.symbol);
    }
  } catch (err: any) {
    console.warn(`[WS] Failed to load watchlist for user ${userId}:`, err.message);
  }
  return ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT']; // Default fallback
}



function syncGlobalSubscriptions(): void {
  const globalSymbols = new Set<string>();
  wsClients.forEach((client) => {
    client.watchlistSymbols.forEach(sym => globalSymbols.add(sym.toUpperCase()));
  });
  marketDataService.syncSubscriptions(Array.from(globalSymbols));
}

wss.on('connection', async (ws, req) => {
  const url = await import('url');
  const reqUrl = url.parse(req.url || '', true);
  const userId = (reqUrl.query.userId as string) || 'demo-user';

  const watchlistSymbols = await getUserWatchlistSymbols(userId);
  wsClients.set(ws, { userId, watchlistSymbols });
  console.log(`[WS] Client connected: ${userId} (${wsClients.size} total)`);

  // Immediately push latest cached ticks so client has immediate real-time prices upon opening
  for (const sym of watchlistSymbols) {
    const latest = marketDataService.getLatestTick(sym);
    if (latest && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event: 'tick', data: latest, timestamp: Date.now() }));
    }
  }

  syncGlobalSubscriptions();

  ws.on('close', () => {
    wsClients.delete(ws);
    console.log(`[WS] Client disconnected: ${userId} (${wsClients.size} total)`);
    syncGlobalSubscriptions();
  });
});

export function updateClientWatchlistCache(userId: string, symbols: string[]): void {
  wsClients.forEach((client) => {
    if (client.userId === userId) {
      client.watchlistSymbols = symbols;
      console.log(`[WS] Dynamically updated socket watchlist for user: ${userId} (${symbols.join(', ')})`);
      // Push any existing cached ticks for newly added symbols immediately
      for (const sym of symbols) {
        const latest = marketDataService.getLatestTick(sym);
        if (latest && client.watchlistSymbols.includes(sym)) {
          // find socket
        }
      }
    }
  });
  syncGlobalSubscriptions();
}

const lastTickBroadcast = new Map<string, number>();
const MIN_TICK_BROADCAST_MS = 250; // Max 4 ticks/sec per asset to keep browser 60fps & eliminate queue backpressure

function broadcastToClients(event: string, data: any): void {
  if (event === 'tick') {
    const now = Date.now();
    const lastTime = lastTickBroadcast.get(data.assetId) || 0;
    if (now - lastTime < MIN_TICK_BROADCAST_MS) {
      return;
    }
    lastTickBroadcast.set(data.assetId, now);

    wsClients.forEach((client, ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        if (client.watchlistSymbols.includes(data.assetId)) {
          ws.send(JSON.stringify({ event, data, timestamp: now }));
        }
      }
    });
    return;
  }

  if (event === 'alert:triggered') {
    wsClients.forEach((client, ws) => {
      if (ws.readyState === WebSocket.OPEN && client.userId === data.rule.userId) {
        ws.send(JSON.stringify({ event, data, timestamp: Date.now() }));
      }
    });
    return;
  }

  const message = JSON.stringify({ event, data, timestamp: Date.now() });
  wsClients.forEach((client, ws) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

// ── Core Service Pipeline (Configured for Cloud Redis Pub/Sub Routing) ──────

// Helper function to encapsulate local alert processing
async function handleAlertTrigger({ rule, evaluation, payload }: any) {
  if (!payload.id) {
    payload.id = uuid();
  }
  if (!payload.matchedConditions && evaluation?.matchedConditions) {
    payload.matchedConditions = evaluation.matchedConditions;
  }
  console.log(`[Confluence] TRIGGERED: ${payload.title} (ID: ${payload.id})`);
  // Broadcast instantly to active dashboard socket clients (sub-millisecond WebSocket push)
  broadcastToClients('alert:triggered', { rule, evaluation, payload });

  // Offload external notifications and DB logging to background queue
  await notificationQueue.enqueue(rule, payload);
}

async function reloadEvaluatorRules() {
  try {
    const rules = await query(`
      SELECT r.* 
      FROM alert_rules r
      JOIN users u ON r.user_id = u.id
      WHERE r.is_enabled = true AND u.tier != 'OBSERVER'
    `);
    const mappedRules = rules.map(r => ({
      id: r.id,
      userId: r.user_id,
      assetSymbol: r.asset_symbol,
      name: r.name,
      isEnabled: r.is_enabled,
      conditions: typeof r.conditions === 'string' ? JSON.parse(r.conditions) : r.conditions,
      confluenceOperator: r.confluence_operator as 'AND' | 'OR',
      channels: r.channels,
      cooldownMinutes: r.cooldown_minutes,
      lastTriggeredAt: r.last_triggered_at,
      triggerCount: r.trigger_count,
      createdAt: r.created_at
    }));
    confluenceEvaluator.loadRules(mappedRules);
  } catch (err: any) {
    console.warn('[Confluence] Rules reload warning (running in demo/fallback mode):', err.message);
  }
}

// Bind rules reload event listeners
eventBus.on('redis:rules:updated', () => {
  console.log('[Confluence] Rules updated event received via Redis. Reloading rules...');
  reloadEvaluatorRules();
});

eventBus.on('local:rules:updated', () => {
  console.log('[Confluence] Rules updated event received locally. Reloading rules...');
  reloadEvaluatorRules();
});

// 1. Ingestion publishers (Ingest events locally -> publish to Redis if active)
marketDataService.on('tick', (tick: MarketTick) => {
  if (eventBus.isActive()) {
    eventBus.publish('sentio:ticks', tick);
  } else {
    // Local fallback when running without Redis
    confluenceEvaluator.onTick(tick);
    broadcastToClients('tick', tick);
  }
});

confluenceEvaluator.on('confluence:triggered', async ({ rule, evaluation, payload }) => {
  if (!payload.id) {
    payload.id = uuid();
  }
  if (!payload.matchedConditions && evaluation?.matchedConditions) {
    payload.matchedConditions = evaluation.matchedConditions;
  }
  if (eventBus.isActive()) {
    eventBus.publish('sentio:alerts:triggered', { rule, evaluation, payload });
  } else {
    // Local fallback
    await handleAlertTrigger({ rule, evaluation, payload });
  }
});

// 2. Redis subscribers (Listen to Redis events -> evaluate and route to local WebSocket clients)
eventBus.on('redis:tick', (tick: MarketTick) => {
  confluenceEvaluator.onTick(tick);
  broadcastToClients('tick', tick);
});

eventBus.on('redis:confluence:triggered', async ({ rule, evaluation, payload }) => {
  await handleAlertTrigger({ rule, evaluation, payload });
});

// ── Boot Sequence ──────────────────────────────────────────────────────────

async function boot(): Promise<void> {
  console.log('');
  console.log('  ⚡ SENTIO TRADE — Cross-Asset Intelligence Engine');
  console.log('  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');

  // Test database connection
  const dbReady = await testConnection();
  if (!dbReady) {
    console.log('[Boot] Running in demo mode (no database)');
  } else {
    try {
      console.log('[Boot] Performing database schema alignment and cleanup...');

      // 1. Drop legacy tables and columns if they exist
      await query(`DROP TABLE IF EXISTS news_clusters CASCADE`);
      await query(`DROP TABLE IF EXISTS market_ticks CASCADE`);
      await query(`ALTER TABLE user_preferences DROP COLUMN IF EXISTS urgency_filter`);
      await query(`ALTER TABLE user_preferences DROP COLUMN IF EXISTS country_filters`);
      await query(`ALTER TABLE user_preferences DROP COLUMN IF EXISTS alert_strictness`);
      await query(`ALTER TABLE assets DROP COLUMN IF EXISTS country`);
      await query(`ALTER TABLE assets DROP COLUMN IF EXISTS exchange`);
      await query(`ALTER TABLE alert_rules DROP COLUMN IF EXISTS urgency_filter`);
      await query(`ALTER TABLE trigger_logs DROP COLUMN IF EXISTS urgency`);

      // 2. Delete from watchlist_items for non-crypto assets
      await query(
        `DELETE FROM watchlist_items 
         WHERE asset_id IN (
           SELECT id FROM assets WHERE asset_class IS NULL OR asset_class != 'CRYPTO'
         )`
      );
      
      // 3. Delete from alert_rules for symbols that are not registered as crypto assets
      await query(
        `DELETE FROM alert_rules 
         WHERE asset_symbol NOT IN (
           SELECT symbol FROM assets WHERE asset_class = 'CRYPTO'
         ) AND asset_symbol NOT IN ('BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT')`
      );

      // 4. Delete non-crypto assets from the assets list
      await query(
        `DELETE FROM assets 
         WHERE asset_class IS NULL OR asset_class != 'CRYPTO'`
      );

      // 5. Seed default crypto assets
      const defaultCrypto = [
        { symbol: 'BTCUSDT', name: 'Bitcoin' },
        { symbol: 'ETHUSDT', name: 'Ethereum' },
        { symbol: 'SOLUSDT', name: 'Solana' },
        { symbol: 'BNBUSDT', name: 'BNB' },
        { symbol: 'ADAUSDT', name: 'Cardano' }
      ];

      for (const crypto of defaultCrypto) {
        await query(
          `INSERT INTO assets (id, symbol, name, asset_class, is_active)
           VALUES ($1, $2, $3, 'CRYPTO', true)
           ON CONFLICT (symbol) DO UPDATE SET name = EXCLUDED.name`,
          [uuid(), crypto.symbol, crypto.name]
        );
      }

      // Clean any legacy asset names with "Spot Crypto" or "Perpetual Futures"
      await query(`
        UPDATE assets 
        SET name = CASE 
          WHEN symbol LIKE 'BTC%' THEN 'Bitcoin'
          WHEN symbol LIKE 'ETH%' THEN 'Ethereum'
          WHEN symbol LIKE 'SOL%' THEN 'Solana'
          WHEN symbol LIKE 'BNB%' THEN 'BNB'
          WHEN symbol LIKE 'ADA%' THEN 'Cardano'
          WHEN symbol LIKE 'XRP%' THEN 'XRP'
          WHEN symbol LIKE 'DOGE%' THEN 'Dogecoin'
          WHEN symbol LIKE 'AVAX%' THEN 'Avalanche'
          WHEN symbol LIKE 'LINK%' THEN 'Chainlink'
          WHEN symbol LIKE 'DOT%' THEN 'Polkadot'
          WHEN symbol LIKE 'NEAR%' THEN 'NEAR Protocol'
          WHEN symbol LIKE 'SUI%' THEN 'Sui'
          WHEN symbol LIKE 'POL%' THEN 'Polygon'
          ELSE REPLACE(REPLACE(name, ' Spot Crypto', ''), ' Perpetual Futures', '')
        END
        WHERE name LIKE '%Spot Crypto%' OR name LIKE '%Perpetual Futures%'
      `).catch(() => {});

      // 6. Add user_feedback column to trigger_logs if not exists
      await query(
        `ALTER TABLE trigger_logs 
         ADD COLUMN IF NOT EXISTS user_feedback VARCHAR(50)`
      );

      // 7. Add Stripe tracking columns to users table
      await query(
        `ALTER TABLE users 
         ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR(255),
         ADD COLUMN IF NOT EXISTS stripe_subscription_id VARCHAR(255),
         ADD COLUMN IF NOT EXISTS subscription_status VARCHAR(50) DEFAULT 'inactive',
         ADD COLUMN IF NOT EXISTS cancel_at_period_end BOOLEAN DEFAULT FALSE`
      );

      // 8. Migrate legacy user tiers to the new 2-tier system
      await query(`UPDATE users SET tier = 'OBSERVER' WHERE tier = 'STARTER'`);
      await query(`UPDATE users SET tier = 'STRATEGIST' WHERE tier IN ('PRO', 'VIP', 'MARKET_MAKER')`);

      // 9. Drop and recreate users_tier_check constraint to enforce the new Observer / Strategist 2-tier system
      try {
        await query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_tier_check`);
        await query(
          `ALTER TABLE users 
           ADD CONSTRAINT users_tier_check 
           CHECK (tier IN ('OBSERVER', 'STRATEGIST'))`
        );
      } catch (constraintErr: any) {
        console.warn('[Boot] Failed to recreate users_tier_check constraint:', constraintErr.message);
      }

      // 10. Ensure trader_profiles and copilot_messages tables exist
      await query(`
        CREATE TABLE IF NOT EXISTS trader_profiles (
          id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id                UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          onboarding_completed   BOOLEAN NOT NULL DEFAULT FALSE,
          trading_style          VARCHAR(100),
          preferred_timeframes   TEXT[] DEFAULT '{}',
          risk_tolerance         VARCHAR(100),
          psychological_pitfalls TEXT[] DEFAULT '{}',
          checklist_priorities   TEXT[] DEFAULT '{}',
          dna_summary            TEXT,
          created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE(user_id)
        );
        CREATE INDEX IF NOT EXISTS idx_trader_profiles_user ON trader_profiles(user_id);

        CREATE TABLE IF NOT EXISTS copilot_sessions (
          id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title      VARCHAR(255) NOT NULL DEFAULT 'New Discussion',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_copilot_sessions_user ON copilot_sessions(user_id, updated_at DESC);

        CREATE TABLE IF NOT EXISTS copilot_messages (
          id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          session_id UUID REFERENCES copilot_sessions(id) ON DELETE CASCADE,
          role       VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
          content    TEXT NOT NULL,
          metadata   JSONB DEFAULT '{}',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        ALTER TABLE copilot_messages ADD COLUMN IF NOT EXISTS session_id UUID REFERENCES copilot_sessions(id) ON DELETE CASCADE;
        CREATE INDEX IF NOT EXISTS idx_copilot_messages_user ON copilot_messages(user_id, created_at ASC);
        CREATE INDEX IF NOT EXISTS idx_copilot_messages_session ON copilot_messages(session_id, created_at ASC);

        CREATE TABLE IF NOT EXISTS trading_journal_entries (
          id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          symbol           VARCHAR(20) NOT NULL,
          direction        VARCHAR(10) NOT NULL CHECK (direction IN ('LONG', 'SHORT')),
          entry_price      DECIMAL(20, 8) NOT NULL,
          exit_price       DECIMAL(20, 8),
          stop_loss        DECIMAL(20, 8),
          take_profit      DECIMAL(20, 8),
          position_size    DECIMAL(20, 4),
          pnl              DECIMAL(20, 4),
          pnl_percentage   DECIMAL(8, 4),
          r_multiple       DECIMAL(6, 2),
          outcome          VARCHAR(20) DEFAULT 'WIN' CHECK (outcome IN ('WIN', 'LOSS', 'BREAKEVEN', 'OPEN')),
          setup_confluence TEXT[] DEFAULT '{}',
          emotional_state  VARCHAR(50),
          rating           INTEGER DEFAULT 8 CHECK (rating >= 1 AND rating <= 10),
          notes            TEXT,
          lessons_learned  TEXT,
          entered_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          exited_at        TIMESTAMPTZ,
          created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_journal_user_entered ON trading_journal_entries(user_id, entered_at DESC);
        CREATE INDEX IF NOT EXISTS idx_journal_user_symbol ON trading_journal_entries(user_id, symbol);

        CREATE TABLE IF NOT EXISTS trading_journal_notes (
          id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title            VARCHAR(255) NOT NULL,
          category         VARCHAR(50) NOT NULL DEFAULT 'DAILY_PREP',
          mood             VARCHAR(50) DEFAULT 'FOCUSED',
          session          VARCHAR(50) DEFAULT 'NEW_YORK',
          tags             TEXT[] DEFAULT '{}',
          content          TEXT NOT NULL,
          checklist        JSONB DEFAULT '[]',
          chart_url        TEXT,
          key_lesson       TEXT,
          rating           INTEGER DEFAULT 8 CHECK (rating >= 1 AND rating <= 10),
          is_pinned        BOOLEAN DEFAULT FALSE,
          entry_date       DATE NOT NULL DEFAULT CURRENT_DATE,
          created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_journal_notes_user_date ON trading_journal_notes(user_id, entry_date DESC, created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_journal_notes_category ON trading_journal_notes(user_id, category);
      `);

      console.log('[Boot] Database cleanup, crypto seeding, copilot, and journal schema complete.');
    } catch (cleanupErr: any) {
      console.warn('[Boot] Database cleanup warning:', cleanupErr.message);
    }
  }

  // Start background notification queue worker
  await notificationQueue.start();

  // Connect to Redis Pub/Sub Event Bus
  await eventBus.connect();

  // Load initial active rules from DB into evaluator
  await reloadEvaluatorRules();

  // Default symbols to monitor (Crypto Only)
  const symbols = [
    'BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT'
  ];

  // Start market data ingestion
  await marketDataService.start(symbols);

  // Start HTTP + WS server
  httpServer.listen(config.port, () => {
    console.log(`[Server] REST API listening on http://localhost:${config.port}`);
    console.log(`[Server] WebSocket stream on ws://localhost:${config.port}/ws`);
    console.log(`[Server] Monitoring ${symbols.length} crypto spot assets`);
    console.log('');
  });
}

boot().catch(err => {
  console.error('[Boot] Fatal error:', err);
  process.exit(1);
});
