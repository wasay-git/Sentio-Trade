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
import { ClusteringEngine } from './services/clusteringEngine.js';
import { ConfluenceEvaluator } from './services/confluenceEvaluator.js';
import { NotificationRouter } from './services/notificationRouter.js';
import { NewsIngestionService } from './services/newsIngestion.js';
import { eventBus } from './services/eventBus.js';

// Routes
import assetRoutes from './routes/assets.js';
import ruleRoutes from './routes/rules.js';
import alertRoutes from './routes/alerts.js';
import clusterRoutes from './routes/clusters.js';
import authRoutes from './routes/auth.js';
import watchlistRoutes from './routes/watchlists.js';
import preferenceRoutes from './routes/preferences.js';
import { createSimulateRouter } from './routes/simulate.js';

import type { MarketTick } from './types/index.js';

// ── Express App Setup ────────────────────────────────────────────────────────

const app = express();
const httpServer = createServer(app);

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json());
app.use(authMiddleware);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'sentio-trade-backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    wsClients: wsClients.size,
    activeClusters: clusteringEngine.getActiveClusters().length,
  });
});

// ── Core Service Instances ─────────────────────────────────────────────────

const clusteringEngine = new ClusteringEngine();
const confluenceEvaluator = new ConfluenceEvaluator();
const marketDataService = new MarketDataService();
const notificationRouter = new NotificationRouter();
const newsIngestion = new NewsIngestionService(clusteringEngine);

// ── REST API Routes ────────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/clusters', clusterRoutes);
app.use('/api/watchlists', watchlistRoutes);
app.use('/api/preferences', preferenceRoutes);
app.use('/api/simulate', createSimulateRouter(clusteringEngine, confluenceEvaluator));

// Expose in-memory clusters via REST (fallback when DB is not available)
app.get('/api/clusters/live', (req, res) => {
  const symbol = req.query.symbol as string | undefined;
  const clusters = symbol
    ? clusteringEngine.getClustersByAsset(symbol)
    : clusteringEngine.getActiveClusters();
  res.json({ data: clusters });
});

// ── WebSocket Server (Real-time tick stream to frontend clients) ───────────

interface ClientConnection {
  userId: string;
  watchlistSymbols: string[];
}

const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
const wsClients = new Map<WebSocket, ClientConnection>();

async function getUserWatchlistSymbols(userId: string): Promise<string[]> {
  try {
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
  return ['TSLA', 'AAPL', 'NVDA', 'GOLD', 'USOIL']; // Default fallback
}

function filterClustersForUser(clusters: any[], watchlist: string[]): any[] {
  if (watchlist.length === 0) return [];
  return clusters.filter(cluster => {
    const hasAssetMatch = cluster.affectedAssets.some((symbol: string) => watchlist.includes(symbol));
    if (hasAssetMatch) return true;

    if (cluster.affectedAssets.includes('MARKET')) {
      const userRegions = new Set<string>();
      if (watchlist.some(sym => ['TSLA', 'NVDA', 'AAPL', 'MSFT', 'AMZN', 'USOIL'].includes(sym))) {
        userRegions.add('US');
      }
      if (watchlist.some(sym => ['FFC', 'ENGRO', 'SYS', 'HUBC', 'LUCK'].includes(sym))) {
        userRegions.add('PK');
      }
      if (watchlist.some(sym => ['GOLD', 'SILVER', 'UKOIL'].includes(sym))) {
        userRegions.add('US');
        userRegions.add('PK');
      }
      return userRegions.has(cluster.countryCode);
    }
    return false;
  });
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
  syncGlobalSubscriptions();

  const allClusters = clusteringEngine.getActiveClusters();
  const filteredClusters = filterClustersForUser(allClusters, watchlistSymbols);

  ws.send(JSON.stringify({
    event: 'snapshot',
    data: {
      activeClusters: filteredClusters,
    },
    timestamp: Date.now(),
  }));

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
    }
  });
  syncGlobalSubscriptions();
}

function broadcastToClients(event: string, data: any): void {
  if (event === 'cluster:created' || event === 'cluster:updated') {
    wsClients.forEach((client, ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        const filtered = filterClustersForUser([data], client.watchlistSymbols);
        if (filtered.length > 0) {
          ws.send(JSON.stringify({ event, data, timestamp: Date.now() }));
        }
      }
    });
    return;
  }

  if (event === 'tick') {
    wsClients.forEach((client, ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        if (client.watchlistSymbols.includes(data.assetId)) {
          ws.send(JSON.stringify({ event, data, timestamp: Date.now() }));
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
  console.log(`[Confluence] TRIGGERED: ${payload.title} (Score: ${evaluation.score})`);
  broadcastToClients('alert:triggered', { rule, evaluation, payload });

  try {
    // 1. Fetch user preferences from the database
    let prefs = await queryOne(
      'SELECT * FROM user_preferences WHERE user_id = $1',
      [rule.userId]
    );

    // If not found in DB, fallback to mock preferences for demo/offline resilience
    if (!prefs) {
      prefs = {
        id: 'mock-prefs-id',
        user_id: rule.userId,
        telegram_chat_id: null,
        telegram_enabled: false,
        whatsapp_number: null,
        whatsapp_enabled: false,
        email_address: null,
        email_enabled: false,
        discord_webhook_url: null,
        discord_enabled: false,
        push_enabled: true,
        urgency_filter: ['BREAKING', 'WATCH'],
        country_filters: ['US'],
        alert_strictness: 70,
      };
    }

    // Map DB underscore properties to camelCase for the router
    const prefCamel = {
      id: prefs.id,
      userId: prefs.user_id,
      telegramChatId: prefs.telegram_chat_id,
      telegramEnabled: prefs.telegram_enabled,
      whatsappNumber: prefs.whatsapp_number,
      whatsappEnabled: prefs.whatsapp_enabled,
      emailAddress: prefs.email_address,
      emailEnabled: prefs.email_enabled,
      discordWebhookUrl: prefs.discord_webhook_url,
      discordEnabled: prefs.discord_enabled,
      pushEnabled: prefs.push_enabled,
      urgencyFilter: prefs.urgency_filter,
      countryFilters: prefs.country_filters,
      alertStrictness: prefs.alert_strictness,
    };

    // 2. Dispatch the notification to channels (Telegram, WhatsApp, Email, Discord)
    const { sent } = await notificationRouter.dispatch(rule, prefCamel, payload);

    // 3. Persist the alert to trigger_logs
    await query(
      `INSERT INTO trigger_logs (rule_id, user_id, asset_symbol, trigger_price, trigger_volume, trigger_rsi, sentiment_score, news_headline, confluence_score, alert_title, alert_body, channels_sent, urgency)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        rule.id.startsWith('r-') ? null : rule.id, // Skip temporary mock UI IDs
        rule.userId,
        rule.assetSymbol,
        evaluation.snapshot.price,
        evaluation.snapshot.volume,
        evaluation.snapshot.rsi,
        evaluation.snapshot.sentiment,
        evaluation.snapshot.headline,
        evaluation.score,
        payload.title,
        payload.whyItMatters,
        sent,
        payload.urgency,
      ]
    );

    // 4. Update rule trigger count and timestamp in DB
    if (!rule.id.startsWith('r-')) {
      await query(
        'UPDATE alert_rules SET trigger_count = trigger_count + 1, last_triggered_at = NOW() WHERE id = $1',
        [rule.id]
      );
    }
  } catch (err: any) {
    console.warn('[Confluence] Failed to fully process notification routing or persistence:', err.message);
  }
}

async function reloadEvaluatorRules() {
  try {
    const rules = await query('SELECT * FROM alert_rules WHERE is_enabled = true');
    const mappedRules = rules.map(r => ({
      id: r.id,
      userId: r.user_id,
      assetSymbol: r.asset_symbol,
      name: r.name,
      isEnabled: r.is_enabled,
      conditions: typeof r.conditions === 'string' ? JSON.parse(r.conditions) : r.conditions,
      confluenceOperator: r.confluence_operator as 'AND' | 'OR',
      channels: r.channels,
      urgencyFilter: r.urgency_filter,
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

clusteringEngine.on('cluster:created', (cluster) => {
  if (eventBus.isActive()) {
    eventBus.publish('sentio:clusters:created', cluster);
  } else {
    // Local fallback
    confluenceEvaluator.onClusterEvent(cluster);
    broadcastToClients('cluster:created', cluster);
    console.log(`[Cluster] NEW (Local): "${cluster.masterHeadline}" → ${cluster.affectedAssets.join(', ')}`);
  }
});

clusteringEngine.on('cluster:updated', (cluster) => {
  if (eventBus.isActive()) {
    eventBus.publish('sentio:clusters:updated', cluster);
  } else {
    // Local fallback
    confluenceEvaluator.onClusterEvent(cluster);
    broadcastToClients('cluster:updated', cluster);
    console.log(`[Cluster] MERGED (Local): "${cluster.masterHeadline}" (${cluster.articleCount} sources)`);
  }
});

confluenceEvaluator.on('confluence:triggered', async ({ rule, evaluation, payload }) => {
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

eventBus.on('redis:cluster:created', (cluster) => {
  confluenceEvaluator.onClusterEvent(cluster);
  broadcastToClients('cluster:created', cluster);
  console.log(`[Cluster] NEW (Cloud): "${cluster.masterHeadline}" → ${cluster.affectedAssets.join(', ')}`);
});

eventBus.on('redis:cluster:updated', (cluster) => {
  confluenceEvaluator.onClusterEvent(cluster);
  broadcastToClients('cluster:updated', cluster);
  console.log(`[Cluster] MERGED (Cloud): "${cluster.masterHeadline}" (${cluster.articleCount} sources)`);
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
      console.log('[Boot] Performing Crypto transition database cleanup...');
      
      // 1. Delete from watchlist_items for non-crypto assets
      await query(
        `DELETE FROM watchlist_items 
         WHERE asset_id IN (
           SELECT id FROM assets WHERE asset_class IS NULL OR asset_class != 'CRYPTO'
         )`
      );
      
      // 2. Delete from alert_rules for symbols that are not registered as crypto assets
      await query(
        `DELETE FROM alert_rules 
         WHERE asset_symbol NOT IN (
           SELECT symbol FROM assets WHERE asset_class = 'CRYPTO'
         ) AND asset_symbol NOT IN ('BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'ADAUSDT')`
      );

      // 3. Delete non-crypto assets from the assets list
      await query(
        `DELETE FROM assets 
         WHERE asset_class IS NULL OR asset_class != 'CRYPTO'`
      );

      // 4. Seed default crypto assets
      const defaultCrypto = [
        { symbol: 'BTCUSDT', name: 'Bitcoin / Tether Spot Crypto' },
        { symbol: 'ETHUSDT', name: 'Ethereum / Tether Spot Crypto' },
        { symbol: 'SOLUSDT', name: 'Solana / Tether Spot Crypto' },
        { symbol: 'BNBUSDT', name: 'BNB / Tether Spot Crypto' },
        { symbol: 'ADAUSDT', name: 'Cardano / Tether Spot Crypto' }
      ];

      for (const crypto of defaultCrypto) {
        await query(
          `INSERT INTO assets (id, symbol, name, asset_class, country, exchange, is_active)
           VALUES ($1, $2, $3, 'CRYPTO', 'GLOBAL', 'BINANCE', true)
           ON CONFLICT (symbol) DO NOTHING`,
          [uuid(), crypto.symbol, crypto.name]
        );
      }

      console.log('[Boot] Database cleanup and crypto seeding complete.');
    } catch (cleanupErr: any) {
      console.warn('[Boot] Database cleanup warning:', cleanupErr.message);
    }
  }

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

  // Start news ingestion
  await newsIngestion.start();

  // Start HTTP + WS server
  httpServer.listen(config.port, () => {
    console.log(`[Server] REST API listening on http://localhost:${config.port}`);
    console.log(`[Server] WebSocket stream on ws://localhost:${config.port}/ws`);
    console.log(`[Server] Monitoring ${symbols.length} crypto spot assets`);
    console.log('[Server] News ingestion pipeline active');
    console.log('');
  });
}

boot().catch(err => {
  console.error('[Boot] Fatal error:', err);
  process.exit(1);
});
