// ============================================================================
// SENTIO TRADE — MARKET DATA INGESTION SERVICE
// Connects to WebSocket feeds (Polygon, Binance, Alpaca) and publishes
// normalized ticks to the internal event bus.
// Supports dynamic subscribe/unsubscribe on active watchdog loops.
// ============================================================================

import WebSocket from 'ws';
import { EventEmitter } from 'events';
import { config } from '../config/index.js';
import type { MarketTick } from '../types/index.js';
import { calculateRSI, calculateEMA } from '../utils/technicals.js';

export class MarketDataService extends EventEmitter {
  private ws: WebSocket | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private pollTimer: NodeJS.Timeout | null = null;
  private activeCandles: Map<string, { open: number; high: number; low: number; close: number; volume: number; buyVolume: number; sellVolume: number; timestamp: number }> = new Map();
  private candlePriceHistory: Map<string, number[]> = new Map();
  private candleVolumeHistory: Map<string, number[]> = new Map();
  private subscribedSymbols: Set<string> = new Set();

  constructor() {
    super();
  }

  /**
   * Start ingesting market data from the configured provider.
   * Falls back to simulated data if no API key is set.
   */
  async start(symbols: string[]): Promise<void> {
    const provider = config.marketData.provider;

    // Load initial list into subscription set
    symbols.forEach(s => this.subscribedSymbols.add(s.toUpperCase()));

    if (provider === 'polygon' && config.marketData.polygon.apiKey) {
      this.connectPolygon();
    } else if (provider === 'alpaca' && config.marketData.alpaca.apiKey && config.marketData.alpaca.secretKey) {
      this.connectAlpaca();
    } else if (provider === 'finnhub' && config.marketData.finnhub.apiKey) {
      this.connectFinnhub();
    } else if (provider === 'marketstack' && config.marketData.marketstack.apiKey) {
      this.startMarketstackPolling();
    } else if (provider === 'binance') {
      this.connectBinance(Array.from(this.subscribedSymbols));
    } else {
      console.log('[MarketData] No API key configured — running simulated tick engine');
      this.startSimulatedEngine();
    }
  }

  private connectPolygon(): void {
    const url = `${config.marketData.polygon.wsUrl}/stocks`;
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[MarketData] Connected to Polygon.io WebSocket');
      this.ws?.send(JSON.stringify({ action: 'auth', params: config.marketData.polygon.apiKey }));
      
      const symbols = Array.from(this.subscribedSymbols);
      if (symbols.length > 0) {
        this.ws?.send(JSON.stringify({ action: 'subscribe', params: symbols.map(s => `T.${s}`).join(',') }));
      }
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const messages = JSON.parse(raw.toString());
        for (const msg of messages) {
          if (msg.ev === 'status') {
            console.log(`[MarketData] Polygon WebSocket status: ${msg.status} - ${msg.message}`);
          } else if (msg.ev === 'T') {
            this.processTick(msg.sym, msg.p, msg.s || 0);
          }
        }
      } catch { /* skip malformed */ }
    });

    this.ws.on('close', () => this.scheduleReconnect());
    this.ws.on('error', (err) => {
      console.error('[MarketData] WebSocket error:', err.message);
    });
  }

  private async seedHistoryFromBinance(symbol: string): Promise<void> {
    try {
      const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=1m&limit=100`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch Binance klines: ${res.status}`);
      }
      const data = await res.json() as any[];
      
      const prices: number[] = [];
      const volumes: number[] = [];
      
      for (const kline of data) {
        const closePrice = parseFloat(kline[4]);
        const volume = parseFloat(kline[5]);
        if (!isNaN(closePrice)) prices.push(closePrice);
        if (!isNaN(volume)) volumes.push(volume);
      }

      this.candlePriceHistory.set(symbol, prices);
      this.candleVolumeHistory.set(symbol, volumes);
      console.log(`[MarketData] Successfully pre-seeded history for ${symbol} with ${prices.length} candles from Binance REST`);
    } catch (err: any) {
      console.warn(`[MarketData] Warning: Failed to pre-seed history for ${symbol}:`, err.message);
    }
  }

  private connectBinance(symbols: string[]): void {
    if (symbols.length === 0) {
      // Connect to a dummy stream or wait
      console.log('[MarketData] Binance: No symbols subscribed yet.');
    }

    // Pre-seed Binance candle history in the background so calculations work instantly
    for (const s of symbols) {
      const upper = s.toUpperCase();
      if (!this.candlePriceHistory.has(upper) || this.candlePriceHistory.get(upper)!.length === 0) {
        this.seedHistoryFromBinance(upper);
      }
    }

    // For combined streams, the base URL format is wss://stream.binance.com:9443/stream?streams=btcusdt@trade/ethusdt@trade
    const streamsList = symbols
      .map(s => `${s.toLowerCase().replace('-', '').replace('/', '')}@trade`);
    
    // Fallback default stream if list is empty, just to keep the connection alive
    const streamsParam = streamsList.length > 0 ? streamsList.join('/') : 'btcusdt@trade';
    const baseUrl = config.marketData.binance.wsUrl.replace('/ws', '/stream');
    const url = `${baseUrl}?streams=${streamsParam}`;

    console.log(`[MarketData] Connecting to Binance WebSocket: ${url}`);
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[MarketData] Connected to Binance WebSocket');
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const msg = JSON.parse(raw.toString());
        // Handle combined stream wrapper: { stream: 'btcusdt@trade', data: { ... } }
        const data = msg.data || msg;
        if (data.e === 'trade') {
          this.processTick(data.s.toUpperCase(), parseFloat(data.p), parseFloat(data.q), data.m);
        }
      } catch { /* skip */ }
    });

    this.ws.on('close', () => this.scheduleReconnect());
    this.ws.on('error', (err) => {
      console.error('[MarketData] Binance WebSocket error:', err.message);
    });
  }

  private connectAlpaca(): void {
    const url = `${config.marketData.alpaca.wsUrl}/iex`;
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[MarketData] Connected to Alpaca WebSocket');
      this.ws?.send(JSON.stringify({
        action: 'auth',
        key: config.marketData.alpaca.apiKey,
        secret: config.marketData.alpaca.secretKey
      }));
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const messages = JSON.parse(raw.toString());
        for (const msg of messages) {
          if (msg.T === 'success' && msg.msg === 'authenticated') {
            console.log('[MarketData] Alpaca authenticated successfully');
            const symbols = Array.from(this.subscribedSymbols);
            if (symbols.length > 0) {
              this.ws?.send(JSON.stringify({
                action: 'subscribe',
                trades: symbols
              }));
            }
          } else if (msg.T === 't') {
            this.processTick(msg.S, msg.p, msg.s || 0);
          } else if (msg.T === 'error') {
            console.warn(`[MarketData] Alpaca WebSocket error message: ${msg.msg} (Code: ${msg.code})`);
          }
        }
      } catch { /* skip */ }
    });

    this.ws.on('close', () => this.scheduleReconnect());
    this.ws.on('error', (err) => {
      console.error('[MarketData] Alpaca WebSocket error:', err.message);
    });
  }

  private connectFinnhub(): void {
    const url = `${config.marketData.finnhub.wsUrl}?token=${config.marketData.finnhub.apiKey}`;
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      console.log('[MarketData] Connected to Finnhub WebSocket');
      const symbols = Array.from(this.subscribedSymbols);
      for (const symbol of symbols) {
        this.ws?.send(JSON.stringify({ type: 'subscribe', symbol }));
      }
    });

    this.ws.on('message', (raw: Buffer) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'trade' && Array.isArray(msg.data)) {
          for (const trade of msg.data) {
            this.processTick(trade.s, trade.p, trade.v || 0);
          }
        }
      } catch { /* skip */ }
    });

    this.ws.on('close', () => this.scheduleReconnect());
    this.ws.on('error', (err) => {
      console.error('[MarketData] Finnhub WebSocket error:', err.message);
    });
  }

  private startMarketstackPolling(): void {
    if (this.pollTimer) clearInterval(this.pollTimer);

    const poll = async () => {
      try {
        const symbols = Array.from(this.subscribedSymbols);
        if (symbols.length === 0) return;

        const symbolsString = symbols.join(',');
        const apiKey = config.marketData.marketstack.apiKey;
        const baseUrl = config.marketData.marketstack.baseUrl;

        if (!apiKey) {
          console.warn('[MarketData] Marketstack API key missing');
          return;
        }

        const url = `${baseUrl}/intraday/latest?access_key=${apiKey}&symbols=${symbolsString}`;
        const res = await fetch(url);
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error((errBody as any).error?.message || `HTTP error ${res.status}`);
        }

        const body = await res.json() as any;
        if (body && Array.isArray(body.data)) {
          for (const item of body.data) {
            const symbol = item.symbol;
            const price = item.last !== null && item.last !== undefined ? item.last : (item.close || item.open || 0);
            const volume = item.volume || 0;
            if (symbol && price > 0) {
              this.processTick(symbol, price, volume);
            }
          }
        }
      } catch (err: any) {
        console.error('[MarketData] Marketstack polling failed:', err.message);
      }
    };

    // Execute immediately on start
    poll();

    // Poll dynamically based on config
    const interval = config.marketData.marketstack.pollInterval;
    this.pollTimer = setInterval(poll, interval);
    console.log(`[MarketData] Marketstack REST polling started (${interval / 1000}s interval)`);
  }

  /**
   * Sync active subscriptions on the fly based on watchlists union updates.
   */
  syncSubscriptions(symbols: string[]): void {
    const target = symbols.map(s => s.toUpperCase());
    
    const toAdd = target.filter(s => !this.subscribedSymbols.has(s));
    const toRemove = Array.from(this.subscribedSymbols).filter(s => !target.includes(s));

    if (toAdd.length === 0 && toRemove.length === 0) return;

    console.log(`[MarketData] Syncing subscriptions. Adding: ${toAdd.join(', ')}, Removing: ${toRemove.join(', ')}`);

    const provider = config.marketData.provider;
    if (provider === 'polygon' && config.marketData.polygon.apiKey && this.ws?.readyState === WebSocket.OPEN) {
      try {
        if (toAdd.length > 0) {
          this.ws.send(JSON.stringify({ action: 'subscribe', params: toAdd.map(s => `T.${s}`).join(',') }));
        }
        if (toRemove.length > 0) {
          this.ws.send(JSON.stringify({ action: 'unsubscribe', params: toRemove.map(s => `T.${s}`).join(',') }));
        }
      } catch (err: any) {
        console.error('[MarketData] Failed to update socket subscriptions:', err.message);
      }
    } else if (provider === 'alpaca' && config.marketData.alpaca.apiKey && this.ws?.readyState === WebSocket.OPEN) {
      try {
        if (toAdd.length > 0) {
          this.ws.send(JSON.stringify({ action: 'subscribe', trades: toAdd }));
        }
        if (toRemove.length > 0) {
          this.ws.send(JSON.stringify({ action: 'unsubscribe', trades: toRemove }));
        }
      } catch (err: any) {
        console.error('[MarketData] Failed to update Alpaca socket subscriptions:', err.message);
      }
    } else if (provider === 'finnhub' && config.marketData.finnhub.apiKey && this.ws?.readyState === WebSocket.OPEN) {
      try {
        if (toAdd.length > 0) {
          for (const s of toAdd) {
            this.ws.send(JSON.stringify({ type: 'subscribe', symbol: s }));
          }
        }
        if (toRemove.length > 0) {
          for (const s of toRemove) {
            this.ws.send(JSON.stringify({ type: 'unsubscribe', symbol: s }));
          }
        }
      } catch (err: any) {
        console.error('[MarketData] Failed to update Finnhub socket subscriptions:', err.message);
      }
    } else if (provider === 'binance') {
      // For Binance, we update the symbols register first
      toAdd.forEach(s => this.subscribedSymbols.add(s));
      toRemove.forEach(s => this.subscribedSymbols.delete(s));
      
      // Close the previous socket and open a new one with the updated streams list
      if (this.ws) {
        this.ws.removeAllListeners('close'); // Prevent triggering reconnect scheduling
        this.ws.close();
      }
      this.connectBinance(Array.from(this.subscribedSymbols));
      return;
    } else if (provider === 'marketstack') {
      toAdd.forEach(s => this.subscribedSymbols.add(s));
      toRemove.forEach(s => this.subscribedSymbols.delete(s));
      setTimeout(() => {
        if (config.marketData.marketstack.apiKey) {
          this.startMarketstackPolling();
        }
      }, 0);
      return;
    }

    // Update internal active registry
    toAdd.forEach(s => this.subscribedSymbols.add(s));
    toRemove.forEach(s => this.subscribedSymbols.delete(s));
  }

  /**
   * Simulated tick engine for development / demo mode.
   * Generates realistic price walks dynamically matching our subscriptions array.
   */
  private startSimulatedEngine(): void {
    const basePrices: Record<string, number> = {
      'TSLA': 220.45, 'NVDA': 122.10, 'AAPL': 224.50, 'MSFT': 420.30,
      'AMZN': 185.70, 'GOOGL': 175.20, 'META': 510.40,
      'BTC-USD': 64250, 'ETH-USD': 3480, 'SOL-USD': 148.50,
      'EUR/USD': 1.0885, 'GBP/JPY': 202.40,
      'GOLD': 2415.80, 'SILVER': 28.50, 'USOIL': 78.30, 'UKOIL': 82.50,
      'SYS': 388.90, 'FFC': 218.40, 'ENGRO': 335.50, 'HUBC': 118.20, 'LUCK': 612.00
    };

    const currentPrices = new Map<string, number>();

    // Pre-seed mock history for active symbols
    const activeSymbolsList = Array.from(this.subscribedSymbols);
    for (const symbol of activeSymbolsList) {
      if (!this.candlePriceHistory.has(symbol) || this.candlePriceHistory.get(symbol)!.length === 0) {
        const base = basePrices[symbol] || 100;
        const prices: number[] = [];
        const volumes: number[] = [];
        for (let i = 0; i < 50; i++) {
          prices.push(base + (Math.random() * 2 - 1) * base * 0.01);
          volumes.push(50000 + Math.random() * 100000);
        }
        this.candlePriceHistory.set(symbol, prices);
        this.candleVolumeHistory.set(symbol, volumes);
      }
    }

    setInterval(() => {
      const activeSymbols = Array.from(this.subscribedSymbols);
      for (const symbol of activeSymbols) {
        if (!currentPrices.has(symbol)) {
          currentPrices.set(symbol, basePrices[symbol] || 100);
        }
        const current = currentPrices.get(symbol) || 100;
        const volatility = symbol.includes('BTC') ? 0.003 : 0.001;
        const delta = current * volatility * (Math.random() * 2 - 1);
        const newPrice = Math.max(0.01, current + delta);
        currentPrices.set(symbol, newPrice);

        // Occasional volume spike (5% chance)
        const baseVolume = 50000 + Math.random() * 100000;
        const volumeMultiplier = Math.random() < 0.05 ? (2 + Math.random() * 3) : 1;
        const volume = baseVolume * volumeMultiplier;

        this.processTick(symbol, newPrice, volume, Math.random() < 0.5);
      }
    }, 2000);
  }

  /**
   * Normalizes and enriches each tick with RSI / EMA indicators based on 
   * 1-minute aggregated candles, then emits to downstream listeners.
   */
  private processTick(symbol: string, price: number, volume: number, isBuyerMaker: boolean = false): void {
    if (!this.candlePriceHistory.has(symbol)) this.candlePriceHistory.set(symbol, []);
    if (!this.candleVolumeHistory.has(symbol)) this.candleVolumeHistory.set(symbol, []);

    const now = Date.now();
    const minuteStart = Math.floor(now / 60000) * 60000;

    let active = this.activeCandles.get(symbol);
    const priceHist = this.candlePriceHistory.get(symbol)!;
    const volumeHist = this.candleVolumeHistory.get(symbol)!;

    const buyAdd = !isBuyerMaker ? volume : 0;
    const sellAdd = isBuyerMaker ? volume : 0;

    if (!active) {
      active = { 
        open: price, 
        high: price, 
        low: price, 
        close: price, 
        volume, 
        buyVolume: buyAdd, 
        sellVolume: sellAdd, 
        timestamp: minuteStart 
      };
      this.activeCandles.set(symbol, active);
    } else if (minuteStart > active.timestamp) {
      // Close active candle and push to history
      priceHist.push(active.close);
      volumeHist.push(active.volume);

      if (priceHist.length > 200) priceHist.shift();
      if (volumeHist.length > 200) volumeHist.shift();

      // Start new candle
      active = { 
        open: price, 
        high: price, 
        low: price, 
        close: price, 
        volume, 
        buyVolume: buyAdd, 
        sellVolume: sellAdd, 
        timestamp: minuteStart 
      };
      this.activeCandles.set(symbol, active);
    } else {
      // Update active candle values
      active.high = Math.max(active.high, price);
      active.low = Math.min(active.low, price);
      active.close = price;
      active.volume += volume;
      active.buyVolume += buyAdd;
      active.sellVolume += sellAdd;
    }

    const candlePrices = [...priceHist, active.close];
    const candleVolumes = [...volumeHist, active.volume];

    const rsi14 = candlePrices.length >= 14 ? calculateRSI(candlePrices, 14) : null;
    const ema20 = candlePrices.length >= 20 ? calculateEMA(candlePrices, 20) : null;
    const ema50 = candlePrices.length >= 50 ? calculateEMA(candlePrices, 50) : null;
    const smaVolume20 = candleVolumes.length >= 20
      ? candleVolumes.slice(-20).reduce((a, b) => a + b, 0) / 20
      : null;

    let buyerSellerControl: 'BUYERS' | 'SELLERS' | 'NEUTRAL' = 'NEUTRAL';
    if (active.buyVolume > active.sellVolume) {
      buyerSellerControl = 'BUYERS';
    } else if (active.sellVolume > active.buyVolume) {
      buyerSellerControl = 'SELLERS';
    }

    const tick: MarketTick = {
      assetId: symbol,
      price,
      volume: active.volume,
      high: active.high,
      low: active.low,
      rsi14,
      ema20,
      ema50,
      smaVolume20,
      buyerSellerControl,
      timestamp: new Date(),
    };

    this.emit('tick', tick);
  }

  private scheduleReconnect(): void {
    console.log('[MarketData] Connection lost. Reconnecting in 5s...');
    this.reconnectTimer = setTimeout(() => {
      const activeSymbols = Array.from(this.subscribedSymbols);
      this.start(activeSymbols);
    }, 5000);
  }

  stop(): void {
    this.ws?.close();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.pollTimer) clearInterval(this.pollTimer);
  }
}
