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
import {
  calculateRSI, calculateEMA, calculateMACD, calculateBollingerBands,
  calculateStochastic, calculateCCI, calculateADX, calculateAO,
  calculateStochRSI, calculateWilliamsR, calculateUltimateOscillator,
  calculateIchimokuBaseLine, calculateVWMA, calculateHMA, calculateSMA
} from '../utils/technicals.js';

export class MarketDataService extends EventEmitter {
  private static instance: MarketDataService | null = null;
  private ws: WebSocket | null = null;
  private wsFutures: WebSocket | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private reconnectTimerFutures: NodeJS.Timeout | null = null;
  private pollTimer: NodeJS.Timeout | null = null;
  private activeCandles: Map<string, { open: number; high: number; low: number; close: number; volume: number; buyVolume: number; sellVolume: number; timestamp: number }> = new Map();
  private candlePriceHistory: Map<string, number[]> = new Map();
  private candleVolumeHistory: Map<string, number[]> = new Map();
  private candleBuyVolumeHistory: Map<string, number[]> = new Map();
  private candleSellVolumeHistory: Map<string, number[]> = new Map();
  private candleHighHistory: Map<string, number[]> = new Map();
  private candleLowHistory: Map<string, number[]> = new Map();
  private subscribedSymbols: Set<string> = new Set();
  private latestTicks: Map<string, MarketTick> = new Map();
  private lastCumulativeVolume: Map<string, number> = new Map();
  private lastTickPrice: Map<string, number> = new Map();

  // Reliability & Lifecycle Tracking (Binance 24h limit, Heartbeat & Watchdogs)
  private lastSpotMessageTime: number = Date.now();
  private lastFuturesMessageTime: number = Date.now();
  private spotReconnectCount: number = 0;
  private futuresReconnectCount: number = 0;
  private spotConnectedAt: number = 0;
  private futuresConnectedAt: number = 0;
  private spotRolloverTimer: NodeJS.Timeout | null = null;
  private futuresRolloverTimer: NodeJS.Timeout | null = null;
  private watchdogTimer: NodeJS.Timeout | null = null;

  constructor() {
    super();
    MarketDataService.instance = this;
  }

  public static getInstance(): MarketDataService | null {
    return MarketDataService.instance;
  }

  public getLatestTick(symbol: string): MarketTick | undefined {
    return this.latestTicks.get(symbol.toUpperCase());
  }

  public getAllLatestTicks(): MarketTick[] {
    return Array.from(this.latestTicks.values());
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

  private async seedHistoryFromBinance(symbol: string, timeframe: string): Promise<void> {
    try {
      const isFutures = symbol.toUpperCase().endsWith('_PERP');
      const baseSymbol = isFutures ? symbol.replace(/_PERP/i, '') : symbol;
      const url = isFutures
        ? `https://fapi.binance.com/fapi/v1/klines?symbol=${baseSymbol.toUpperCase()}&interval=${timeframe}&limit=300`
        : `https://api.binance.com/api/v3/klines?symbol=${symbol.toUpperCase()}&interval=${timeframe}&limit=300`;
      
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch Binance klines: ${res.status}`);
      }
      const data = await res.json() as any[];
      if (!Array.isArray(data) || data.length === 0) return;

      // The last kline in Binance REST response is the in-progress candle for the current timeframe.
      // Preceding klines are completed historical candles.
      const closedKlines = data.length > 1 ? data.slice(0, -1) : data;
      const activeKline = data[data.length - 1];
      
      const prices: number[] = [];
      const highs: number[] = [];
      const lows: number[] = [];
      const volumes: number[] = [];
      const buyVolumes: number[] = [];
      const sellVolumes: number[] = [];
      
      for (const kline of closedKlines) {
        const highPrice = parseFloat(kline[2]);
        const lowPrice = parseFloat(kline[3]);
        const closePrice = parseFloat(kline[4]);
        const volume = parseFloat(kline[5]);
        const takerBuyVolume = parseFloat(kline[9]); // Taker buy base asset volume
        const takerSellVolume = Math.max(0, volume - takerBuyVolume);

        if (!isNaN(closePrice)) prices.push(closePrice);
        if (!isNaN(highPrice)) highs.push(highPrice);
        if (!isNaN(lowPrice)) lows.push(lowPrice);
        if (!isNaN(volume)) {
          volumes.push(volume);
          buyVolumes.push(takerBuyVolume);
          sellVolumes.push(takerSellVolume);
        }
      }

      const key = `${symbol.toUpperCase()}_${timeframe}`;
      this.candlePriceHistory.set(key, prices);
      this.candleHighHistory.set(key, highs);
      this.candleLowHistory.set(key, lows);
      this.candleVolumeHistory.set(key, volumes);
      this.candleBuyVolumeHistory.set(key, buyVolumes);
      this.candleSellVolumeHistory.set(key, sellVolumes);

      // Pre-seed active in-progress candle with actual accumulated volume and buy/sell delta
      if (activeKline) {
        const kOpenTime = parseInt(activeKline[0]);
        const kOpen = parseFloat(activeKline[1]);
        const kHigh = parseFloat(activeKline[2]);
        const kLow = parseFloat(activeKline[3]);
        const kClose = parseFloat(activeKline[4]);
        const kVol = parseFloat(activeKline[5]);
        const kTakerBuy = parseFloat(activeKline[9]);
        const kTakerSell = Math.max(0, kVol - kTakerBuy);

        this.activeCandles.set(key, {
          open: !isNaN(kOpen) ? kOpen : kClose,
          high: !isNaN(kHigh) ? kHigh : kClose,
          low: !isNaN(kLow) ? kLow : kClose,
          close: kClose,
          volume: !isNaN(kVol) ? kVol : 0,
          buyVolume: !isNaN(kTakerBuy) ? kTakerBuy : 0,
          sellVolume: !isNaN(kTakerSell) ? kTakerSell : 0,
          timestamp: kOpenTime,
        });
      }

      console.log(`[MarketData] Successfully pre-seeded history for ${key} with ${prices.length} closed candles + active candle from Binance REST`);
    } catch (err: any) {
      console.warn(`[MarketData] Warning: Failed to pre-seed history for ${symbol} (${timeframe}):`, err.message);
    }
  }

  private connectBinance(symbols: string[]): void {
    const spotSymbols = symbols.filter(s => !s.toUpperCase().endsWith('_PERP'));
    const futuresSymbols = symbols.filter(s => s.toUpperCase().endsWith('_PERP'));

    this.connectBinanceSpot(spotSymbols);
    this.connectBinanceFutures(futuresSymbols);
  }

  private connectBinanceSpot(symbols: string[]): void {
    if (symbols.length === 0) {
      console.log('[MarketData] Binance Spot: No symbols subscribed.');
      return;
    }

    // Pre-seed Binance Spot candle history for all active timeframes in background with rate-limit protection
    const timeframes = ['1m', '5m', '15m', '30m', '1h', '2h', '4h', '1d', '1w', '1M'];
    (async () => {
      for (const s of symbols) {
        const upper = s.toUpperCase();
        for (const tf of timeframes) {
          const key = `${upper}_${tf}`;
          if (!this.candlePriceHistory.has(key) || this.candlePriceHistory.get(key)!.length === 0) {
            await this.seedHistoryFromBinance(upper, tf);
            await new Promise(r => setTimeout(r, 60));
          }
        }
      }
    })().catch(err => console.warn('[MarketData] Spot pre-seeding warning:', err.message));

    // Combined ticker streams emit 1000ms aggregated ticks with zero backpressure
    const streamsList = symbols
      .map(s => `${s.toLowerCase().replace('-', '').replace('/', '')}@ticker`);
    
    const streamsParam = streamsList.length > 0 ? streamsList.join('/') : 'btcusdt@ticker';
    const baseUrl = config.marketData.binance.wsUrl.replace('/ws', '/stream');
    const url = `${baseUrl}?streams=${streamsParam}`;

    console.log(`[MarketData] Connecting to Binance Spot WebSocket: ${url}`);
    this.ws = new WebSocket(url);

    this.ws.on('open', () => {
      this.spotConnectedAt = Date.now();
      this.lastSpotMessageTime = Date.now();
      console.log('[MarketData] Connected to Binance Spot WebSocket');

      // Proactive 23-hour lifecycle rollover to prevent Binance 24h hard disconnect
      if (this.spotRolloverTimer) clearTimeout(this.spotRolloverTimer);
      this.spotRolloverTimer = setTimeout(() => {
        console.log('[MarketData] 23-Hour Binance Spot rollover reached. Gracefully renewing connection...');
        this.ws?.close(1000, '23-hour rollover');
      }, 23 * 60 * 60 * 1000);

      this.ensureWatchdogRunning();
    });

    this.ws.on('message', (raw: Buffer) => {
      this.lastSpotMessageTime = Date.now();
      try {
        const msg = JSON.parse(raw.toString());
        const data = msg.data || msg;
        if (data.e === '24hrTicker') {
          const sym = data.s.toUpperCase();
          const price = parseFloat(data.c);
          const change24h = parseFloat(data.P);
          const high24h = parseFloat(data.h);
          const low24h = parseFloat(data.l);
          const cumVol = parseFloat(data.v);

          // Calculate incremental volume since last tick
          const prevVol = this.lastCumulativeVolume.get(sym);
          let tickVol = 0;
          if (prevVol !== undefined && cumVol >= prevVol) {
            tickVol = cumVol - prevVol;
          }
          this.lastCumulativeVolume.set(sym, cumVol);

          // Infer buyer/seller aggression from tick direction (Lee-Ready rule)
          const prevPrice = this.lastTickPrice.get(sym) ?? price;
          const isBuyerMaker = price < prevPrice;
          const isPriceUnchanged = price === prevPrice;
          this.lastTickPrice.set(sym, price);

          this.processTick(sym, price, tickVol, isBuyerMaker, change24h, high24h, low24h, isPriceUnchanged);
        } else if (data.e === 'trade') {
          this.processTick(data.s.toUpperCase(), parseFloat(data.p), parseFloat(data.q), data.m);
        }
      } catch { /* skip */ }
    });

    this.ws.on('close', () => this.scheduleReconnectSpot());
    this.ws.on('error', (err) => {
      console.error('[MarketData] Binance Spot WebSocket error:', err.message);
    });
  }

  private connectBinanceFutures(symbols: string[]): void {
    if (symbols.length === 0) {
      console.log('[MarketData] Binance Futures: No symbols subscribed.');
      return;
    }

    // Pre-seed Binance Futures candle history in background with rate-limit protection
    const timeframes = ['1m', '5m', '15m', '30m', '1h', '2h', '4h', '1d', '1w', '1M'];
    (async () => {
      for (const s of symbols) {
        const upper = s.toUpperCase();
        for (const tf of timeframes) {
          const key = `${upper}_${tf}`;
          if (!this.candlePriceHistory.has(key) || this.candlePriceHistory.get(key)!.length === 0) {
            await this.seedHistoryFromBinance(upper, tf);
            await new Promise(r => setTimeout(r, 60));
          }
        }
      }
    })().catch(err => console.warn('[MarketData] Futures pre-seeding warning:', err.message));

    const streamsList = symbols
      .map(s => `${s.toLowerCase().replace('_perp', '')}@ticker`);
    
    const streamsParam = streamsList.length > 0 ? streamsList.join('/') : 'btcusdt@ticker';
    const url = `wss://fstream.binance.com/market/stream?streams=${streamsParam}`;

    console.log(`[MarketData] Connecting to Binance Futures WebSocket: ${url}`);
    this.wsFutures = new WebSocket(url);

    this.wsFutures.on('open', () => {
      this.futuresConnectedAt = Date.now();
      this.lastFuturesMessageTime = Date.now();
      console.log('[MarketData] Connected to Binance Futures WebSocket');

      // Proactive 23-hour lifecycle rollover to prevent Binance 24h hard disconnect
      if (this.futuresRolloverTimer) clearTimeout(this.futuresRolloverTimer);
      this.futuresRolloverTimer = setTimeout(() => {
        console.log('[MarketData] 23-Hour Binance Futures rollover reached. Gracefully renewing connection...');
        this.wsFutures?.close(1000, '23-hour rollover');
      }, 23 * 60 * 60 * 1000);

      this.ensureWatchdogRunning();
    });

    this.wsFutures.on('message', (raw: Buffer) => {
      this.lastFuturesMessageTime = Date.now();
      try {
        const msg = JSON.parse(raw.toString());
        const data = msg.data || msg;
        if (data.e === '24hrTicker') {
          const sym = `${data.s.toUpperCase()}_PERP`;
          const price = parseFloat(data.c);
          const change24h = parseFloat(data.P);
          const high24h = parseFloat(data.h);
          const low24h = parseFloat(data.l);
          const cumVol = parseFloat(data.v);

          const prevVol = this.lastCumulativeVolume.get(sym);
          let tickVol = 0;
          if (prevVol !== undefined && cumVol >= prevVol) {
            tickVol = cumVol - prevVol;
          }
          this.lastCumulativeVolume.set(sym, cumVol);

          const prevPrice = this.lastTickPrice.get(sym) ?? price;
          const isBuyerMaker = price < prevPrice;
          const isPriceUnchanged = price === prevPrice;
          this.lastTickPrice.set(sym, price);

          this.processTick(sym, price, tickVol, isBuyerMaker, change24h, high24h, low24h, isPriceUnchanged);
        } else if (data.e === 'trade') {
          const symbolWithSuffix = `${data.s.toUpperCase()}_PERP`;
          this.processTick(symbolWithSuffix, parseFloat(data.p), parseFloat(data.q), data.m);
        }
      } catch { /* skip */ }
    });

    this.wsFutures.on('close', () => this.scheduleReconnectFutures());
    this.wsFutures.on('error', (err) => {
      console.error('[MarketData] Binance Futures WebSocket error:', err.message);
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
      
      // Close the previous sockets and open new ones with the updated streams list
      if (this.ws) {
        this.ws.removeAllListeners('close');
        this.ws.close();
        this.ws = null;
      }
      if (this.wsFutures) {
        this.wsFutures.removeAllListeners('close');
        this.wsFutures.close();
        this.wsFutures = null;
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

    // Pre-seed mock history for active symbols across all timeframes
    const activeSymbolsList = Array.from(this.subscribedSymbols);
    const timeframes = ['1m', '5m', '15m', '30m', '1h', '2h', '4h', '1d', '1w', '1M'];
    for (const symbol of activeSymbolsList) {
      const isFutures = symbol.endsWith('_PERP');
      const baseSymbol = isFutures ? symbol.replace('_PERP', '') : symbol;
      const base = basePrices[baseSymbol] || basePrices[baseSymbol.replace('-USD', '')] || 100;
      
      for (const tf of timeframes) {
        const key = `${symbol}_${tf}`;
        if (!this.candlePriceHistory.has(key) || this.candlePriceHistory.get(key)!.length === 0) {
          const prices: number[] = [];
          const highs: number[] = [];
          const lows: number[] = [];
          const volumes: number[] = [];
          const buyVolumes: number[] = [];
          const sellVolumes: number[] = [];
          for (let i = 0; i < 300; i++) {
            const p = base + (Math.random() * 2 - 1) * base * 0.01;
            const v = 50000 + Math.random() * 100000;
            const bv = v * (0.4 + Math.random() * 0.2); // 50/50 buy/sell split approx
            const sv = v - bv;
            prices.push(p);
            highs.push(p * (1 + Math.random() * 0.005));
            lows.push(p * (1 - Math.random() * 0.005));
            volumes.push(v);
            buyVolumes.push(bv);
            sellVolumes.push(sv);
          }
          this.candlePriceHistory.set(key, prices);
          this.candleHighHistory.set(key, highs);
          this.candleLowHistory.set(key, lows);
          this.candleVolumeHistory.set(key, volumes);
          this.candleBuyVolumeHistory.set(key, buyVolumes);
          this.candleSellVolumeHistory.set(key, sellVolumes);
        }
      }
    }

    setInterval(() => {
      const activeSymbols = Array.from(this.subscribedSymbols);
      for (const symbol of activeSymbols) {
        const isFutures = symbol.endsWith('_PERP');
        const baseSymbol = isFutures ? symbol.replace('_PERP', '') : symbol;
        if (!currentPrices.has(symbol)) {
          const base = basePrices[baseSymbol] || basePrices[baseSymbol.replace('-USD', '')] || 100;
          currentPrices.set(symbol, base);
          for (const tf of timeframes) {
            const key = `${symbol}_${tf}`;
            if (!this.candlePriceHistory.has(key)) {
              this.candlePriceHistory.set(key, Array(300).fill(base));
              this.candleHighHistory.set(key, Array(300).fill(base * 1.002));
              this.candleLowHistory.set(key, Array(300).fill(base * 0.998));
              this.candleVolumeHistory.set(key, Array(300).fill(75000));
              this.candleBuyVolumeHistory.set(key, Array(300).fill(37500));
              this.candleSellVolumeHistory.set(key, Array(300).fill(37500));
            }
          }
        }
        const current = currentPrices.get(symbol) || 100;
        const volatility = baseSymbol.includes('BTC') ? 0.003 : 0.001;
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
  private processTick(
    symbol: string,
    price: number,
    volume: number,
    isBuyerMaker: boolean = false,
    change24h?: number,
    high24h?: number,
    low24h?: number,
    isPriceUnchanged: boolean = false
  ): void {
    const now = Date.now();
    const timeframes = ['1m', '5m', '15m', '30m', '1h', '2h', '4h', '1d', '1w', '1M'];
    const tfData: Record<string, any> = {};

    for (const tf of timeframes) {
      const key = `${symbol}_${tf}`;
      if (!this.candlePriceHistory.has(key)) this.candlePriceHistory.set(key, []);
      if (!this.candleHighHistory.has(key)) this.candleHighHistory.set(key, []);
      if (!this.candleLowHistory.has(key)) this.candleLowHistory.set(key, []);
      if (!this.candleVolumeHistory.has(key)) this.candleVolumeHistory.set(key, []);
      if (!this.candleBuyVolumeHistory.has(key)) this.candleBuyVolumeHistory.set(key, []);
      if (!this.candleSellVolumeHistory.has(key)) this.candleSellVolumeHistory.set(key, []);

      let duration = 60000;
      if (tf === '5m') duration = 300000;
      else if (tf === '15m') duration = 900000;
      else if (tf === '30m') duration = 1800000;
      else if (tf === '1h') duration = 3600000;
      else if (tf === '2h') duration = 7200000;
      else if (tf === '4h') duration = 14400000;
      else if (tf === '1d') duration = 86400000;
      else if (tf === '1w') duration = 604800000;
      else if (tf === '1M') duration = 2592000000;

      const candleStart = Math.floor(now / duration) * duration;

      let active = this.activeCandles.get(key);
      const priceHist = this.candlePriceHistory.get(key)!;
      const highHist = this.candleHighHistory.get(key)!;
      const lowHist = this.candleLowHistory.get(key)!;
      const volumeHist = this.candleVolumeHistory.get(key)!;
      const buyHist = this.candleBuyVolumeHistory.get(key)!;
      const sellHist = this.candleSellVolumeHistory.get(key)!;

      let buyAdd = 0;
      let sellAdd = 0;
      if (isPriceUnchanged) {
        buyAdd = volume * 0.5;
        sellAdd = volume * 0.5;
      } else if (isBuyerMaker) {
        sellAdd = volume;
      } else {
        buyAdd = volume;
      }

      if (!active) {
        active = { 
          open: price, 
          high: price, 
          low: price, 
          close: price, 
          volume, 
          buyVolume: buyAdd, 
          sellVolume: sellAdd, 
          timestamp: candleStart 
        };
        this.activeCandles.set(key, active);
      } else if (candleStart > active.timestamp) {
        // Close active candle and push to history
        priceHist.push(active.close);
        highHist.push(active.high);
        lowHist.push(active.low);
        volumeHist.push(active.volume);
        buyHist.push(active.buyVolume);
        sellHist.push(active.sellVolume);

        if (priceHist.length > 300) priceHist.shift();
        if (highHist.length > 300) highHist.shift();
        if (lowHist.length > 300) lowHist.shift();
        if (volumeHist.length > 300) volumeHist.shift();
        if (buyHist.length > 300) buyHist.shift();
        if (sellHist.length > 300) sellHist.shift();

        // Start new candle
        active = { 
          open: price, 
          high: price, 
          low: price, 
          close: price, 
          volume, 
          buyVolume: buyAdd, 
          sellVolume: sellAdd, 
          timestamp: candleStart 
        };
        this.activeCandles.set(key, active);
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
      const candleHighs = [...highHist, active.high];
      const candleLows = [...lowHist, active.low];
      const candleVolumes = [...volumeHist, active.volume];

      const rsi14 = candlePrices.length >= 14 ? calculateRSI(candlePrices, 14) : null;
      const ema20 = candlePrices.length >= 20 ? calculateEMA(candlePrices, 20) : null;
      const ema50 = candlePrices.length >= 50 ? calculateEMA(candlePrices, 50) : null;
      const smaVolume20 = volumeHist.length >= 20
        ? volumeHist.slice(-20).reduce((a, b) => a + b, 0) / 20
        : (volumeHist.length > 0 ? volumeHist.reduce((a, b) => a + b, 0) / volumeHist.length : null);

      let buyerSellerControl: 'BUYERS' | 'SELLERS' | 'NEUTRAL' = 'NEUTRAL';
      const totalFlow = active.buyVolume + active.sellVolume;
      if (totalFlow > 0) {
        const buyRatio = active.buyVolume / totalFlow;
        if (buyRatio >= 0.505) {
          buyerSellerControl = 'BUYERS';
        } else if (buyRatio <= 0.495) {
          buyerSellerControl = 'SELLERS';
        } else {
          buyerSellerControl = 'NEUTRAL';
        }
      }

      // Time-elapsed pacing volume surge calculation
      let surgeRatio = 1.0;
      if (smaVolume20 && smaVolume20 > 0) {
        const elapsed = Math.max(1000, now - active.timestamp);
        const fractionElapsed = Math.min(1.0, elapsed / duration);
        
        // Expected volume accumulated up to this moment in the candle
        const expectedVolume = smaVolume20 * Math.max(0.05, fractionElapsed);
        const pacingSurge = active.volume / expectedVolume;

        // Last completed candle's surge ratio for smooth blending in opening minutes
        const lastCompletedVolume = volumeHist.length > 0 ? volumeHist[volumeHist.length - 1] : smaVolume20;
        const lastCompletedSurge = lastCompletedVolume / smaVolume20;

        if (fractionElapsed < 0.10) {
          const weight = fractionElapsed / 0.10;
          surgeRatio = (1 - weight) * lastCompletedSurge + weight * pacingSurge;
        } else {
          surgeRatio = pacingSurge;
        }
      }
      const macd = calculateMACD(candlePrices);
      const bb = calculateBollingerBands(candlePrices);

      // Advanced Technical Indicators
      const stoch = calculateStochastic(candleHighs, candleLows, candlePrices);
      const cci = calculateCCI(candleHighs, candleLows, candlePrices);
      const adx = calculateADX(candleHighs, candleLows, candlePrices);
      const ao = calculateAO(candleHighs, candleLows);
      const momentum = candlePrices.length >= 10 ? candlePrices[candlePrices.length - 1] - candlePrices[candlePrices.length - 10] : null;
      const stochRsi = calculateStochRSI(candlePrices);
      const williamsR = calculateWilliamsR(candleHighs, candleLows, candlePrices);
      const ultimateOscillator = calculateUltimateOscillator(candleHighs, candleLows, candlePrices);
      const ichimoku = calculateIchimokuBaseLine(candleHighs, candleLows);
      const vwma = calculateVWMA(candlePrices, candleVolumes, 20);
      const hma = calculateHMA(candlePrices, 9);

      // Dynamic Simple / Exponential Moving Averages
      const periods = [10, 20, 30, 50, 100, 200];
      const smaValues: Record<number, number> = {};
      const emaValues: Record<number, number> = {};
      for (const p of periods) {
        if (candlePrices.length >= p) {
          smaValues[p] = calculateSMA(candlePrices, p);
          emaValues[p] = calculateEMA(candlePrices, p);
        }
      }

      tfData[tf] = {
        rsi14,
        ema20,
        ema50,
        smaVolume20,
        volume: `${surgeRatio.toFixed(1)}x`,
        buyerSellerControl,
        macd,
        bb,
        stoch,
        cci,
        adx,
        ao,
        momentum,
        stochRsi,
        williamsR,
        ultimateOscillator,
        ichimoku,
        vwma,
        hma,
        sma: smaValues,
        ema: emaValues
      };
    }

    const tick: MarketTick = {
      assetId: symbol,
      price,
      volume: tfData['1m'].volume ? volume : 0, // baseline legacy volume placeholder
      high: high24h !== undefined ? high24h : price,
      low: low24h !== undefined ? low24h : price,
      change24h,
      rsi14: tfData['1m'].rsi14,
      ema20: tfData['1m'].ema20,
      ema50: tfData['1m'].ema50,
      smaVolume20: tfData['1m'].smaVolume20,
      buyerSellerControl: tfData['1m'].buyerSellerControl,
      timeframes: tfData,
      timestamp: new Date(),
    };

    this.latestTicks.set(symbol.toUpperCase(), tick);
    this.emit('tick', tick);
  }

  private ensureWatchdogRunning(): void {
    if (this.watchdogTimer) return;
    this.watchdogTimer = setInterval(() => {
      const now = Date.now();
      // Watchdog: detect dead TCP sockets (no tick message in > 45s when subscribed)
      if (this.ws && this.ws.readyState === WebSocket.OPEN && this.subscribedSymbols.size > 0) {
        if (now - this.lastSpotMessageTime > 45000) {
          console.warn('[MarketData] Watchdog: Zero Binance Spot ticks in 45s. Forcing reconnect...');
          this.ws.terminate();
        }
      }

      if (this.wsFutures && this.wsFutures.readyState === WebSocket.OPEN && this.subscribedSymbols.size > 0) {
        if (now - this.lastFuturesMessageTime > 45000) {
          console.warn('[MarketData] Watchdog: Zero Binance Futures ticks in 45s. Forcing reconnect...');
          this.wsFutures.terminate();
        }
      }
    }, 20000);
  }

  private scheduleReconnectSpot(): void {
    this.spotReconnectCount++;
    console.log(`[MarketData] Binance Spot Connection lost (Reconnect #${this.spotReconnectCount}). Reconnecting in 5s...`);
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      const activeSymbols = Array.from(this.subscribedSymbols);
      this.connectBinanceSpot(activeSymbols.filter(s => !s.toUpperCase().endsWith('_PERP')));
    }, 5000);
  }

  private scheduleReconnectFutures(): void {
    this.futuresReconnectCount++;
    console.log(`[MarketData] Binance Futures Connection lost (Reconnect #${this.futuresReconnectCount}). Reconnecting in 5s...`);
    if (this.reconnectTimerFutures) clearTimeout(this.reconnectTimerFutures);
    this.reconnectTimerFutures = setTimeout(() => {
      const activeSymbols = Array.from(this.subscribedSymbols);
      this.connectBinanceFutures(activeSymbols.filter(s => s.toUpperCase().endsWith('_PERP')));
    }, 5000);
  }

  private scheduleReconnect(): void {
    console.log('[MarketData] Connection lost. Reconnecting in 5s...');
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => {
      const activeSymbols = Array.from(this.subscribedSymbols);
      this.start(activeSymbols);
    }, 5000);
  }

  public getReliabilityStats() {
    const now = Date.now();
    return {
      provider: config.marketData.provider,
      spot: {
        connected: this.ws?.readyState === WebSocket.OPEN,
        uptimeSeconds: this.spotConnectedAt ? Math.floor((now - this.spotConnectedAt) / 1000) : 0,
        reconnectCount: this.spotReconnectCount,
        lastMessageSecondsAgo: Math.floor((now - this.lastSpotMessageTime) / 1000),
        lifecycleRolloverConfigured: true,
        maxLifecycleHours: 23,
      },
      futures: {
        connected: this.wsFutures?.readyState === WebSocket.OPEN,
        uptimeSeconds: this.futuresConnectedAt ? Math.floor((now - this.futuresConnectedAt) / 1000) : 0,
        reconnectCount: this.futuresReconnectCount,
        lastMessageSecondsAgo: Math.floor((now - this.lastFuturesMessageTime) / 1000),
        lifecycleRolloverConfigured: true,
        maxLifecycleHours: 23,
      },
      monitoredSymbols: Array.from(this.subscribedSymbols),
    };
  }

  stop(): void {
    this.ws?.close();
    this.wsFutures?.close();
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.reconnectTimerFutures) clearTimeout(this.reconnectTimerFutures);
    if (this.spotRolloverTimer) clearTimeout(this.spotRolloverTimer);
    if (this.futuresRolloverTimer) clearTimeout(this.futuresRolloverTimer);
    if (this.watchdogTimer) clearInterval(this.watchdogTimer);
    if (this.pollTimer) clearInterval(this.pollTimer);
  }
}
