// ============================================================================
// SENTIO TRADE — MARKET DATA INGESTION SERVICE
// Connects to WebSocket feeds (Polygon, Binance, Alpaca) and publishes
// normalized ticks to the internal event bus.
// ============================================================================

import WebSocket from 'ws';
import { EventEmitter } from 'events';
import { config } from '../config/index.js';
import type { MarketTick } from '../types/index.js';
import { calculateRSI, calculateEMA } from '../utils/technicals.js';

export class MarketDataService extends EventEmitter {
  private ws: WebSocket | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private priceHistory: Map<string, number[]> = new Map();
  private volumeHistory: Map<string, number[]> = new Map();

  constructor() {
    super();
  }

  /**
   * Start ingesting market data from the configured provider.
   * Falls back to simulated data if no API key is set.
   */
  async start(symbols: string[]): Promise<void> {
    const provider = config.marketData.provider;

    if (provider === 'polygon' && config.marketData.polygon.apiKey) {
      this.connectPolygon(symbols);
    } else if (provider === 'binance' && config.marketData.binance.apiKey) {
      this.connectBinance(symbols);
    } else {
      console.log('[MarketData] No API key configured — running simulated tick engine');
      this.startSimulatedEngine(symbols);
    }
  }

  private connectPolygon(symbols: string[]): void {
    const url = `${config.marketData.polygon.wsUrl}/stocks`;
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[MarketData] Connected to Polygon.io WebSocket');
      this.ws?.send(JSON.stringify({ action: 'auth', params: config.marketData.polygon.apiKey }));
      this.ws?.send(JSON.stringify({ action: 'subscribe', params: symbols.map(s => `T.${s}`) }));
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const messages = JSON.parse(raw.toString());
        for (const msg of messages) {
          if (msg.ev === 'T') {
            this.processTick(msg.sym, msg.p, msg.s || 0);
          }
        }
      } catch { /* skip malformed */ }
    });

    this.ws.on('close', () => this.scheduleReconnect(symbols));
    this.ws.on('error', (err) => {
      console.error('[MarketData] WebSocket error:', err.message);
    });
  }

  private connectBinance(symbols: string[]): void {
    const streams = symbols
      .filter(s => !s.includes('/'))
      .map(s => `${s.toLowerCase().replace('-', '')}@trade`)
      .join('/');

    const url = `${config.marketData.binance.wsUrl}/${streams}`;
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[MarketData] Connected to Binance WebSocket');
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.e === 'trade') {
          this.processTick(msg.s, parseFloat(msg.p), parseFloat(msg.q));
        }
      } catch { /* skip */ }
    });

    this.ws.on('close', () => this.scheduleReconnect(symbols));
  }

  /**
   * Simulated tick engine for development / demo mode.
   * Generates realistic price walks with occasional volume spikes.
   */
  private startSimulatedEngine(symbols: string[]): void {
    const basePrices: Record<string, number> = {
      'TSLA': 220.45, 'NVDA': 122.10, 'AAPL': 224.50, 'MSFT': 420.30,
      'AMZN': 185.70, 'GOOGL': 175.20, 'META': 510.40,
      'BTC-USD': 64250, 'ETH-USD': 3480, 'SOL-USD': 148.50,
      'EUR/USD': 1.0885, 'GBP/JPY': 202.40,
      'GOLD': 2415.80, 'OIL': 78.30,
    };

    const currentPrices = new Map<string, number>();
    symbols.forEach(s => currentPrices.set(s, basePrices[s] || 100));

    setInterval(() => {
      for (const symbol of symbols) {
        const current = currentPrices.get(symbol) || 100;
        const volatility = symbol.includes('BTC') ? 0.003 : 0.001;
        const delta = current * volatility * (Math.random() * 2 - 1);
        const newPrice = Math.max(0.01, current + delta);
        currentPrices.set(symbol, newPrice);

        // Occasional volume spike (5% chance)
        const baseVolume = 50000 + Math.random() * 100000;
        const volumeMultiplier = Math.random() < 0.05 ? (2 + Math.random() * 3) : 1;
        const volume = baseVolume * volumeMultiplier;

        this.processTick(symbol, newPrice, volume);
      }
    }, 2000);
  }

  /**
   * Normalizes and enriches each tick with RSI / EMA indicators,
   * then emits to downstream listeners (confluence evaluator, WebSocket clients).
   */
  private processTick(symbol: string, price: number, volume: number): void {
    // Maintain rolling price/volume windows
    if (!this.priceHistory.has(symbol)) this.priceHistory.set(symbol, []);
    if (!this.volumeHistory.has(symbol)) this.volumeHistory.set(symbol, []);

    const prices = this.priceHistory.get(symbol)!;
    const volumes = this.volumeHistory.get(symbol)!;

    prices.push(price);
    volumes.push(volume);

    // Keep last 200 data points
    if (prices.length > 200) prices.shift();
    if (volumes.length > 200) volumes.shift();

    // Calculate indicators
    const rsi14 = prices.length >= 15 ? calculateRSI(prices, 14) : null;
    const ema20 = prices.length >= 21 ? calculateEMA(prices, 20) : null;
    const ema50 = prices.length >= 51 ? calculateEMA(prices, 50) : null;
    const smaVolume20 = volumes.length >= 20
      ? volumes.slice(-20).reduce((a, b) => a + b, 0) / 20
      : null;

    const tick: MarketTick = {
      assetId: symbol,
      price,
      volume,
      high: Math.max(...prices.slice(-20)),
      low: Math.min(...prices.slice(-20)),
      rsi14,
      ema20,
      ema50,
      smaVolume20,
      timestamp: new Date(),
    };

    this.emit('tick', tick);
  }

  private scheduleReconnect(symbols: string[]): void {
    console.log('[MarketData] Connection lost. Reconnecting in 5s...');
    this.reconnectTimer = setTimeout(() => this.start(symbols), 5000);
  }

  stop(): void {
    this.ws?.close();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
  }
}
