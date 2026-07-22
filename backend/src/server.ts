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
import { testConnection } from './config/database.js';

// Services
import { MarketDataService } from './services/marketData.js';
import { ClusteringEngine } from './services/clusteringEngine.js';
import { ConfluenceEvaluator } from './services/confluenceEvaluator.js';
import { NotificationRouter } from './services/notificationRouter.js';

// Routes
import assetRoutes from './routes/assets.js';
import ruleRoutes from './routes/rules.js';
import alertRoutes from './routes/alerts.js';
import clusterRoutes from './routes/clusters.js';

import type { MarketTick } from './types/index.js';

// ── Express App Setup ────────────────────────────────────────────────────────

const app = express();
const httpServer = createServer(app);

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'sentio-trade-backend',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// REST API Routes
app.use('/api/assets', assetRoutes);
app.use('/api/rules', ruleRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/clusters', clusterRoutes);

// In-memory state for the clustering engine (exposed to routes)
const clusteringEngine = new ClusteringEngine();

// Expose in-memory clusters via REST (fallback when DB is not available)
app.get('/api/clusters/live', (req, res) => {
  res.json({ data: clusteringEngine.getActiveClusters() });
});

// ── WebSocket Server (Real-time tick stream to frontend clients) ───────────

const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
const wsClients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  wsClients.add(ws);
  console.log(`[WS] Client connected (${wsClients.size} total)`);

  ws.on('close', () => {
    wsClients.delete(ws);
  });
});

function broadcastToClients(event: string, data: any): void {
  const message = JSON.stringify({ event, data, timestamp: Date.now() });
  wsClients.forEach(ws => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(message);
    }
  });
}

// ── Core Service Pipeline ──────────────────────────────────────────────────

const marketDataService = new MarketDataService();
const confluenceEvaluator = new ConfluenceEvaluator();
const notificationRouter = new NotificationRouter();

// PIPELINE: MarketData ticks → ConfluenceEvaluator + WebSocket broadcast
marketDataService.on('tick', (tick: MarketTick) => {
  confluenceEvaluator.onTick(tick);
  broadcastToClients('tick', tick);
});

// PIPELINE: ClusteringEngine events → ConfluenceEvaluator + WebSocket broadcast
clusteringEngine.on('cluster:created', (cluster) => {
  confluenceEvaluator.onClusterEvent(cluster);
  broadcastToClients('cluster:created', cluster);
});

clusteringEngine.on('cluster:updated', (cluster) => {
  confluenceEvaluator.onClusterEvent(cluster);
  broadcastToClients('cluster:updated', cluster);
});

// PIPELINE: Confluence triggers → NotificationRouter + WebSocket broadcast
confluenceEvaluator.on('confluence:triggered', async ({ rule, evaluation, payload }) => {
  console.log(`[Confluence] ⚡ TRIGGERED: ${payload.title} (Score: ${evaluation.score})`);
  broadcastToClients('alert:triggered', { rule, evaluation, payload });

  // In production, fetch user preferences from DB and dispatch
  // For now, log the notification
  console.log(`[Confluence] Would dispatch to channels: ${rule.channels.join(', ')}`);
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
  }

  // Default symbols to monitor
  const symbols = [
    'TSLA', 'NVDA', 'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META',
    'BTC-USD', 'ETH-USD', 'SOL-USD',
    'EUR/USD', 'GBP/JPY',
    'GOLD', 'OIL',
  ];

  // Start market data ingestion
  await marketDataService.start(symbols);

  // Start HTTP + WS server
  httpServer.listen(config.port, () => {
    console.log(`[Server] REST API listening on http://localhost:${config.port}`);
    console.log(`[Server] WebSocket stream on ws://localhost:${config.port}/ws`);
    console.log(`[Server] Monitoring ${symbols.length} assets across 4 asset classes`);
    console.log('');
  });
}

boot().catch(err => {
  console.error('[Boot] Fatal error:', err);
  process.exit(1);
});
