// ============================================================================
// SENTIO TRADE — ASYNCHRONOUS NOTIFICATION QUEUE SERVICE
// Utilizes BullMQ to process slow external alerts and logging in the background.
// Falls back to in-memory processing if Redis is unavailable.
// ============================================================================

import { Queue, Worker, type Job } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config/index.js';
import type { AlertPayload, AlertRule, UserPreferences } from '../types/index.js';
import { NotificationRouter } from './notificationRouter.js';
import { query, queryOne } from '../config/database.js';
import { v4 as uuid } from 'uuid';

interface NotificationJobData {
  rule: AlertRule;
  payload: AlertPayload;
}

export class NotificationQueueService {
  private queue: Queue | null = null;
  private worker: Worker | null = null;
  private isRedisActive = false;
  private localQueue: NotificationJobData[] = [];
  private isProcessingLocal = false;
  private notificationRouter = new NotificationRouter();

  async start(): Promise<void> {
    if (!config.redis.url) {
      console.log('[NotificationQueue] Redis URL not set. Using local in-memory fallback queue.');
      return;
    }

    try {
      // Connect to Redis using IORedis (required by BullMQ)
      const connection = new IORedis.default(config.redis.url, {
        maxRetriesPerRequest: null,
        retryStrategy: () => null,
        enableOfflineQueue: false,
        lazyConnect: true,
      });

      connection.on('error', () => {});
      await connection.connect();

      this.queue = new Queue('sentio-notifications', { connection });
      this.isRedisActive = true;
      console.log('[NotificationQueue] BullMQ Queue initialized');

      // Start background worker to process popped notification tasks
      this.worker = new Worker(
        'sentio-notifications',
        async (job: Job<NotificationJobData>) => {
          await this.processJob(job.data);
        },
        {
          connection,
          limiter: {
            max: 5, // Send maximum 5 alerts per second to respect API limits
            duration: 1000,
          }
        }
      );

      this.worker.on('completed', (job) => {
        console.log(`[NotificationQueue] Notification sent successfully for job ${job.id}`);
      });

      this.worker.on('failed', (job, err) => {
        console.error(`[NotificationQueue] Job failed for alert ${job?.data?.payload?.symbol}:`, err.message);
      });

      console.log('[NotificationQueue] BullMQ Worker started');
    } catch (err: any) {
      console.warn('[NotificationQueue] Redis unavailable. Falling back to local in-memory queue.');
      this.isRedisActive = false;
      this.queue = null;
      this.worker = null;
    }
  }

  /**
   * Enqueues a notification task to be processed asynchronously.
   */
  async enqueue(rule: AlertRule, payload: AlertPayload): Promise<void> {
    const jobData: NotificationJobData = { rule, payload };

    if (this.isRedisActive && this.queue) {
      try {
        await this.queue.add(`alert-${payload.symbol}-${Date.now()}`, jobData, {
          attempts: 3, // Auto-retry up to 3 times on network failure
          backoff: {
            type: 'exponential',
            delay: 5000, // Wait 5 seconds, then 10s, then 20s
          },
          removeOnComplete: true, // Keep Redis memory footprint clean
          removeOnFail: false,
        });
        console.log(`[NotificationQueue] Enqueued alert job in BullMQ for $${payload.symbol}`);
        return;
      } catch (err: any) {
        console.warn('[NotificationQueue] Failed to enqueue to BullMQ. Falling back to local queue:', err.message);
      }
    }

    // In-memory queue fallback (Offline/Demo Mode)
    this.localQueue.push(jobData);
    console.log(`[NotificationQueue] Enqueued alert job in local memory for $${payload.symbol} (queue size: ${this.localQueue.length})`);
    this.triggerLocalProcessing();
  }

  /**
   * Main task worker. Resolves API notification dispatches and DB logs.
   */
  private async processJob(data: NotificationJobData): Promise<void> {
    const { rule, payload } = data;
    console.log(`[NotificationQueue] Processing alert for $${payload.symbol}...`);

    try {
      // 0. Strict Cooldown Enforcement: Suppress duplicate dispatches within cooldown window
      const cooldownMins = Number(rule.cooldownMinutes) > 0 ? Number(rule.cooldownMinutes) : 60;
      if (rule.userId && rule.assetSymbol) {
        const recentAlert = await queryOne(
          `SELECT id, triggered_at FROM trigger_logs 
           WHERE user_id = $1 AND asset_symbol = $2 AND triggered_at > NOW() - ($3 || ' minutes')::INTERVAL 
           ORDER BY triggered_at DESC LIMIT 1`,
          [rule.userId, rule.assetSymbol, cooldownMins]
        );
        if (recentAlert) {
          console.log(`[NotificationQueue] Cooldown active (${cooldownMins}m) for ${rule.assetSymbol} (User: ${rule.userId}). Suppressing duplicate alert.`);
          return;
        }
      }

      // 1. Fetch user preferences from the database inside background worker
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
        };
      }

      // Map DB underscore properties to camelCase for the router
      const prefCamel: UserPreferences = {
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
      };

      // 2. Dispatch the notification to channels (Telegram, WhatsApp, Email, Discord)
      const { sent } = await this.notificationRouter.dispatch(rule, prefCamel, payload);

      // 3. Persist the alert to trigger_logs
      const alertId = payload.id || uuid();
      await query(
        `INSERT INTO trigger_logs (id, rule_id, user_id, asset_symbol, trigger_price, trigger_volume, trigger_rsi, sentiment_score, news_headline, confluence_score, alert_title, alert_body, channels_sent)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          alertId,
          rule.id.startsWith('r-') ? null : rule.id,
          rule.userId,
          rule.assetSymbol,
          parseFloat(payload.priceState.replace('$', '').replace(/,/g, '')) || 0,
          parseFloat(payload.volumeState?.replace(/[^0-9.]/g, '') || '0') || null,
          parseFloat(payload.technicalState?.replace(/[^0-9.]/g, '') || '0') || null,
          payload.newsContext || null,
          null, // confluenceScore removed
          payload.title,
          payload.whyItMatters,
          sent,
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
      console.error('[NotificationQueue] Error processing notification job:', err.message);
      throw err; // Rethrow to signal BullMQ that job failed and needs retry
    }
  }

  private triggerLocalProcessing() {
    if (this.isProcessingLocal) return;
    this.isProcessingLocal = true;

    setImmediate(async () => {
      while (this.localQueue.length > 0) {
        const job = this.localQueue.shift();
        if (job) {
          try {
            await this.processJob(job);
          } catch (err: any) {
            console.error(`[NotificationQueue] Local job processing failed for $${job.payload.symbol}:`, err.message);
          }
        }
      }
      this.isProcessingLocal = false;
    });
  }

  async stop(): Promise<void> {
    await this.queue?.close();
    await this.worker?.close();
  }
}

export const notificationQueue = new NotificationQueueService();
