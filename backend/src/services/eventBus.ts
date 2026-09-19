// ============================================================================
// SENTIO TRADE — REDIS EVENT BUS SERVICE
// Handles real-time distributed Pub/Sub messaging for scaling.
// Falls back to in-memory EventEmitters if Redis is unavailable.
// ============================================================================

import { createClient, type RedisClientType } from 'redis';
import { EventEmitter } from 'events';
import { config } from '../config/index.js';

export class RedisEventBus extends EventEmitter {
  private publisher: RedisClientType | null = null;
  private subscriber: RedisClientType | null = null;
  private active = false;

  constructor() {
    super();
  }

  async connect(): Promise<boolean> {
    if (!config.redis.url) {
      console.log('[EventBus] Redis URL not set. Using local in-memory event routing.');
      return false;
    }

    try {
      this.publisher = createClient({
        url: config.redis.url,
        socket: { reconnectStrategy: false },
      });
      this.subscriber = createClient({
        url: config.redis.url,
        socket: { reconnectStrategy: false },
      });

      this.publisher.on('error', () => {});
      this.subscriber.on('error', () => {});

      await Promise.all([
        this.publisher.connect(),
        this.subscriber.connect()
      ]);

      this.active = true;
      console.log('[EventBus] Cloud Redis Pub/Sub Event Bus active');

      await this.setupSubscriptions();
      return true;
    } catch (err: any) {
      console.warn('[EventBus] Redis unavailable. Falling back to local in-memory event routing.');
      try {
        await this.publisher?.disconnect();
        await this.subscriber?.disconnect();
      } catch {}
      this.publisher = null;
      this.subscriber = null;
      this.active = false;
      return false;
    }
  }

  private async setupSubscriptions() {
    if (!this.subscriber) return;

    await this.subscriber.subscribe('sentio:ticks', (message) => {
      try {
        const tick = JSON.parse(message);
        this.emit('redis:tick', tick);
      } catch { /* skip */ }
    });

    await this.subscriber.subscribe('sentio:clusters:created', (message) => {
      try {
        const cluster = JSON.parse(message);
        this.emit('redis:cluster:created', cluster);
      } catch { /* skip */ }
    });

    await this.subscriber.subscribe('sentio:clusters:updated', (message) => {
      try {
        const cluster = JSON.parse(message);
        this.emit('redis:cluster:updated', cluster);
      } catch { /* skip */ }
    });

    await this.subscriber.subscribe('sentio:alerts:triggered', (message) => {
      try {
        const alertData = JSON.parse(message);
        this.emit('redis:confluence:triggered', alertData);
      } catch { /* skip */ }
    });

    await this.subscriber.subscribe('sentio:rules:updated', () => {
      this.emit('redis:rules:updated');
    });
  }

  async publish(channel: string, message: any): Promise<void> {
    if (this.active && this.publisher) {
      try {
        await this.publisher.publish(channel, JSON.stringify(message));
      } catch (err: any) {
        console.error(`[EventBus] Publish error on channel ${channel}:`, err.message);
      }
    }
  }

  isActive(): boolean {
    return this.active;
  }
}

export const eventBus = new RedisEventBus();
