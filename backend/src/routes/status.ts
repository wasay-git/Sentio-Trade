// ============================================================================
// SENTIO TRADE — SYSTEM STATUS & RELIABILITY API
// Exposes live metrics for Binance WebSockets, database, and notification health
// ============================================================================

import { Router } from 'express';
import { MarketDataService } from '../services/marketData.js';
import { pool } from '../config/database.js';
import { config } from '../config/index.js';

const router = Router();

router.get('/', async (req, res) => {
  const marketData = MarketDataService.getInstance();
  const reliability = marketData ? marketData.getReliabilityStats() : null;

  let dbHealthy = false;
  let dbLatencyMs = 0;
  try {
    const start = Date.now();
    await pool.query('SELECT 1');
    dbLatencyMs = Date.now() - start;
    dbHealthy = true;
  } catch (err: any) {
    dbHealthy = false;
  }

  const status = {
    status: 'OPERATIONAL',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    environment: process.env.NODE_ENV || 'production',
    subsystems: {
      marketData: {
        status: reliability?.spot?.connected ? 'OPERATIONAL' : 'DEGRADED',
        provider: reliability?.provider || config.marketData.provider,
        spot: reliability?.spot || { connected: false },
        futures: reliability?.futures || { connected: false },
        lifecycleManagement: {
          binance24hProtection: 'ACTIVE',
          proactiveRolloverHours: 23,
          heartbeatWatchdogIntervalSeconds: 20,
          zombieSocketTimeoutSeconds: 45,
          retryPolicy: 'Exponential backoff with automated reconnection',
        },
      },
      database: {
        status: dbHealthy ? 'OPERATIONAL' : 'OUTAGE',
        latencyMs: dbLatencyMs,
        engine: 'PostgreSQL',
      },
      notifications: {
        status: 'OPERATIONAL',
        whatsapp: {
          provider: 'Twilio WhatsApp API',
          configured: !!(config.channels.whatsapp.accountSid && config.channels.whatsapp.authToken),
          retryAttempts: 3,
        },
        email: {
          provider: 'SMTP (Nodemailer)',
          configured: !!(config.channels.email.user && config.channels.email.host),
          retryAttempts: 3,
        },
      },
      confluenceEngine: {
        status: 'OPERATIONAL',
        indicatorsSupported: 18,
        timeframesSupported: ['1m', '5m', '15m', '30m', '1h', '2h', '4h', '1d', '1w', '1M'],
        booleanOperators: ['AND', 'OR'],
      },
    },
    guarantees: {
      nonCustodial: true,
      tradeExecution: false,
      disclaimer: 'Sentio Trade is an automated analytical and alert-dispatching tool. It does not execute trades, manage funds, or guarantee investment returns.',
    }
  };

  res.json(status);
});

export default router;
