// ============================================================================
// SENTIO TRADE — NEWS INGESTION SERVICE
// Fetches headlines from configured news APIs (Benzinga, FMP, NewsAPI)
// and pushes them through the ClusteringEngine pipeline.
// Falls back to a simulated news engine in demo mode.
// ============================================================================

import cron from 'node-cron';
import { EventEmitter } from 'events';
import { config } from '../config/index.js';
import type { ClusteringEngine } from './clusteringEngine.js';

interface RawArticle {
  headline: string;
  outlet: string;
  url?: string;
  publishedAt: string;
}

export class NewsIngestionService extends EventEmitter {
  private clusteringEngine: ClusteringEngine;
  private pollTask: cron.ScheduledTask | null = null;
  private simulationInterval: NodeJS.Timeout | null = null;

  constructor(clusteringEngine: ClusteringEngine) {
    super();
    this.clusteringEngine = clusteringEngine;
  }

  /**
   * Start ingestion based on configured provider.
   * Falls back to simulated news for demo mode.
   */
  async start(): Promise<void> {
    const provider = config.news.provider;

    if (provider === 'benzinga' && config.news.benzinga.apiKey) {
      console.log('[NewsIngestion] Starting Benzinga live feed (polling every 60s)');
      this.startBenzingaPoll();
    } else if (provider === 'fmp' && config.news.fmp.apiKey) {
      console.log('[NewsIngestion] Starting FMP live feed (polling every 60s)');
      this.startFMPPoll();
    } else if (provider === 'newsapi' && config.news.newsapi.apiKey) {
      console.log('[NewsIngestion] Starting NewsAPI live feed (polling every 60s)');
      this.startNewsAPIPoll();
    } else {
      console.log('[NewsIngestion] No news API key configured — running simulated news engine');
      this.startSimulatedEngine();
    }
  }

  // ── Benzinga ─────────────────────────────────────────────────────────────

  private startBenzingaPoll(): void {
    this.pollTask = cron.schedule('*/60 * * * * *', async () => {
      try {
        const since = new Date(Date.now() - 120_000).toISOString().split('T')[0];
        const url = `https://api.benzinga.com/api/v2/news?token=${config.news.benzinga.apiKey}&pageSize=10&displayOutput=headline&dateFrom=${since}`;
        const res = await fetch(url);
        if (!res.ok) return;

        const articles = await res.json() as any[];
        for (const art of articles) {
          await this.clusteringEngine.ingest({
            headline: art.title || art.headline,
            outlet: 'Benzinga',
            url: art.url,
            publishedAt: this.formatTimeAgo(new Date(art.created || art.updated)),
          });
        }
      } catch (err: any) {
        console.error('[NewsIngestion] Benzinga poll error:', err.message);
      }
    });
  }

  // ── Financial Modeling Prep ──────────────────────────────────────────────

  private startFMPPoll(): void {
    this.pollTask = cron.schedule('*/60 * * * * *', async () => {
      try {
        const url = `https://financialmodelingprep.com/api/v3/stock_news?limit=10&apikey=${config.news.fmp.apiKey}`;
        const res = await fetch(url);
        if (!res.ok) return;

        const articles = await res.json() as any[];
        for (const art of articles) {
          await this.clusteringEngine.ingest({
            headline: art.title,
            outlet: art.site || 'FMP',
            url: art.url,
            publishedAt: this.formatTimeAgo(new Date(art.publishedDate)),
          });
        }
      } catch (err: any) {
        console.error('[NewsIngestion] FMP poll error:', err.message);
      }
    });
  }

  // ── NewsAPI.org ──────────────────────────────────────────────────────────

  private startNewsAPIPoll(): void {
    this.pollTask = cron.schedule('*/60 * * * * *', async () => {
      try {
        const url = `https://newsapi.org/v2/everything?q=stocks+OR+crypto+OR+forex&language=en&pageSize=10&sortBy=publishedAt&apiKey=${config.news.newsapi.apiKey}`;
        const res = await fetch(url);
        if (!res.ok) return;

        const body = await res.json() as any;
        for (const art of (body.articles || [])) {
          await this.clusteringEngine.ingest({
            headline: art.title,
            outlet: art.source?.name || 'NewsAPI',
            url: art.url,
            publishedAt: this.formatTimeAgo(new Date(art.publishedAt)),
          });
        }
      } catch (err: any) {
        console.error('[NewsIngestion] NewsAPI poll error:', err.message);
      }
    });
  }

  // ── Simulated News Engine (Demo Mode) ───────────────────────────────────

  private startSimulatedEngine(): void {
    const events = SIMULATED_NEWS_EVENTS;
    let eventIndex = 0;

    // Emit a new headline every 15-45 seconds
    const emitNext = async () => {
      const event = events[eventIndex % events.length];
      const variant = eventIndex >= events.length ? ` (Update ${Math.floor(eventIndex / events.length)})` : '';

      await this.clusteringEngine.ingest({
        headline: event.headline + variant,
        outlet: event.outlet,
        url: undefined,
        publishedAt: 'Just now',
      });

      eventIndex++;
      const nextDelay = 15000 + Math.random() * 30000; // 15-45s
      this.simulationInterval = setTimeout(emitNext, nextDelay);
    };

    // Start after 10s warmup
    setTimeout(emitNext, 10000);

    // Also emit duplicate-ish headlines to demonstrate clustering
    setTimeout(async () => {
      await this.clusteringEngine.ingest({
        headline: 'Tesla receives EU regulatory clearance for Full Self-Driving beta program',
        outlet: 'Reuters',
        publishedAt: '5m ago',
      });
    }, 20000);

    setTimeout(async () => {
      await this.clusteringEngine.ingest({
        headline: 'European transport authority approves Tesla autonomous driving expansion',
        outlet: 'Bloomberg',
        publishedAt: '7m ago',
      });
    }, 35000);

    setTimeout(async () => {
      await this.clusteringEngine.ingest({
        headline: 'Tesla FSD gets green light in European Union markets',
        outlet: 'CNBC',
        publishedAt: '9m ago',
      });
    }, 50000);
  }

  private formatTimeAgo(date: Date): string {
    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }

  stop(): void {
    this.pollTask?.stop();
    if (this.simulationInterval) clearTimeout(this.simulationInterval);
  }
}

// ── Simulated headline bank ─────────────────────────────────────────────────

const SIMULATED_NEWS_EVENTS = [
  { headline: 'State Bank of Pakistan cuts policy interest rate by 150 basis points', outlet: 'Dawn News' },
  { headline: 'Federal Reserve hints at rate cuts starting at September meeting', outlet: 'Wall Street Journal' },
  { headline: 'Fauji Fertilizer reports all-time high quarterly profit on strong DAP demand', outlet: 'Business Recorder' },
  { headline: 'Nvidia next-gen Blackwell chips ship to cloud providers', outlet: 'Reuters' },
  { headline: 'Engro Corp announces mega chemical joint venture in Saudi Arabia', outlet: 'The News International' },
  { headline: 'Apple iPhone sales beat expectations in Q3 report', outlet: 'The Verge' },
  { headline: 'Systems Limited wins massive Middle East digital transformation contract', outlet: 'Profit Magazine' },
  { headline: 'Gold Spot surges to record highs on safe-haven buying', outlet: 'Bloomberg' },
  { headline: 'Silver Spot hits multi-year high as industrial solar demand rises', outlet: 'CNBC' },
  { headline: 'Hub Power Company to construct new solar power generation facility', outlet: 'Mettis Link' },
  { headline: 'Tesla receives regulatory approval for FSD expansion', outlet: 'Electrek' },
  { headline: 'Lucky Cement expands export capacity with new maritime terminal', outlet: 'Express Tribune' },
  { headline: 'Microsoft Cloud revenue surges 35% on AI integrations', outlet: 'TechCrunch' },
  { headline: 'WTI Crude Oil drops to $76 on OPEC production increase', outlet: 'Reuters' },
  { headline: 'Brent Crude spikes above $82 on Middle East pipeline disruption', outlet: 'Bloomberg' },
  { headline: 'Amazon Web Services launches local Pakistan cloud infrastructure region', outlet: 'TechCrunch' },
  { headline: 'US CPI inflation cools to 2.8% annually, matching projections', outlet: 'CNBC' },
  { headline: 'Pakistan CPI inflation slows to single digits at 9.6% year-on-year', outlet: 'Dawn News' },
];
