// ============================================================================
// SENTIO TRADE — NLP STORY CLUSTERING ENGINE
// Groups duplicate/similar news headlines into Master Story Clusters
// using TF-IDF Cosine Similarity (local) or OpenAI Embeddings (production).
// ============================================================================

import { EventEmitter } from 'events';
import { config } from '../config/index.js';
import { query } from '../config/database.js';
import type { NewsCluster, SourceHeadline, Urgency } from '../types/index.js';
import { v4 as uuid } from 'uuid';
import { OpenAI } from 'openai';

interface RawHeadline {
  headline: string;
  outlet: string;
  url?: string;
  publishedAt: string;
}

export class ClusteringEngine extends EventEmitter {
  private activeClusters: NewsCluster[] = [];
  private clusterWindow = 6 * 60 * 60 * 1000; // 6 hours
  private openai: OpenAI | null = null;

  constructor() {
    super();
    if (config.ai.openai.apiKey) {
      this.openai = new OpenAI({ apiKey: config.ai.openai.apiKey });
    }
  }

  /**
   * Ingest a new raw headline. Either merges it into an existing cluster
   * or creates a new master cluster.
   */
  async ingest(raw: RawHeadline): Promise<NewsCluster> {
    // Expire old clusters
    this.pruneExpiredClusters();

    // Find the most similar existing cluster
    let bestMatch: NewsCluster | null = null;
    let bestScore = 0;

    for (const cluster of this.activeClusters) {
      const similarity = this.cosineSimilarity(raw.headline, cluster.masterHeadline);
      if (similarity > bestScore) {
        bestScore = similarity;
        bestMatch = cluster;
      }
    }

    const threshold = config.ai.clusterThreshold;

    if (bestMatch && bestScore >= threshold) {
      // Merge into existing cluster
      bestMatch.articleCount += 1;
      bestMatch.sourceHeadlines.push({
        outlet: raw.outlet,
        headline: raw.headline,
        url: raw.url,
        publishedAt: raw.publishedAt,
      });

      this.emit('cluster:updated', bestMatch);
      return bestMatch;
    }

    // Create new master cluster
    const newCluster: NewsCluster = {
      id: uuid(),
      masterHeadline: raw.headline,
      sentimentScore: 0.5,
      urgency: 'LOW',
      affectedAssets: [],
      countryCode: 'US',
      aiSummary: null,
      articleCount: 1,
      sourceHeadlines: [{
        outlet: raw.outlet,
        headline: raw.headline,
        url: raw.url,
        publishedAt: raw.publishedAt,
      }],
      createdAt: new Date(),
    };

    // Run NLP extraction (sentiment, assets, urgency)
    const enriched = await this.enrichCluster(newCluster);
    this.activeClusters.push(enriched);

    this.emit('cluster:created', enriched);
    return enriched;
  }

  /**
   * TF-IDF Cosine Similarity between two headline strings.
   */
  private cosineSimilarity(text1: string, text2: string): number {
    const tokenize = (str: string): string[] =>
      str.toLowerCase()
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(w => w.length > 2 && !STOP_WORDS.has(w));

    const words1 = tokenize(text1);
    const words2 = tokenize(text2);

    const freq1: Record<string, number> = {};
    const freq2: Record<string, number> = {};

    words1.forEach(w => freq1[w] = (freq1[w] || 0) + 1);
    words2.forEach(w => freq2[w] = (freq2[w] || 0) + 1);

    const vocabulary = new Set([...Object.keys(freq1), ...Object.keys(freq2)]);

    let dot = 0, mag1 = 0, mag2 = 0;
    vocabulary.forEach(word => {
      const v1 = freq1[word] || 0;
      const v2 = freq2[word] || 0;
      dot += v1 * v2;
      mag1 += v1 * v1;
      mag2 += v2 * v2;
    });

    if (mag1 === 0 || mag2 === 0) return 0;
    return dot / (Math.sqrt(mag1) * Math.sqrt(mag2));
  }

  /**
   * Fetch active symbols from database, fallback to defaults if query fails.
   */
  private async fetchActiveSymbols(): Promise<string[]> {
    const defaultSymbols = [
      'TSLA', 'NVDA', 'AAPL', 'MSFT', 'AMZN',
      'FFC', 'ENGRO', 'SYS', 'HUBC', 'LUCK',
      'USOIL', 'UKOIL', 'GOLD', 'SILVER'
    ];
    try {
      const rows = await query('SELECT symbol FROM assets WHERE is_active = true');
      if (rows && rows.length > 0) {
        return rows.map((r: any) => r.symbol);
      }
    } catch {
      // Ignore database errors and use defaults
    }
    return defaultSymbols;
  }

  /**
   * Enrich a new cluster with NLP-extracted metadata.
   */
  private async enrichCluster(cluster: NewsCluster): Promise<NewsCluster> {
    const symbols = await this.fetchActiveSymbols();

    if (this.openai && config.ai.openai.apiKey) {
      try {
        const response = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content: `You are a financial asset intelligence classifier. Analyze the news headline and classify its impact.
You MUST output a valid JSON object matching this schema:
{
  "matched_assets": string[], // Choose ONLY from the allowed symbols list: ${JSON.stringify(symbols)}
  "macro_regions": string[], // Choose from ["US", "PK"]
  "is_macro_news": boolean, // Set to true if the headline describes macro-economic trends (GDP, central bank interest rates, inflation indices, etc.) affecting the entire regional market.
  "urgency": "BREAKING" | "WATCH" | "LOW",
  "sentiment_score": number // A float between 0.0 (bearish) and 1.0 (bullish)
  "ai_summary": string // A brief 1-sentence description summarizing the news event and its potential implications.
}

Allowed symbols catalog: ${JSON.stringify(symbols)}
Do NOT output any markdown blocks or other text outside the JSON object.`
            },
            {
              role: 'user',
              content: `Headline: "${cluster.masterHeadline}"`
            }
          ],
          response_format: { type: 'json_object' }
        });

        const content = response.choices[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          cluster.affectedAssets = Array.isArray(parsed.matched_assets) 
            ? parsed.matched_assets.filter((sym: string) => symbols.includes(sym)) 
            : [];
          
          if (cluster.affectedAssets.length === 0 && parsed.is_macro_news) {
            cluster.affectedAssets = ['MARKET'];
          } else if (cluster.affectedAssets.length === 0) {
            cluster.affectedAssets = ['MARKET'];
          }

          cluster.countryCode = Array.isArray(parsed.macro_regions) && parsed.macro_regions.includes('PK') ? 'PK' : 'US';
          cluster.urgency = ['BREAKING', 'WATCH', 'LOW'].includes(parsed.urgency) ? parsed.urgency : 'LOW';
          cluster.sentimentScore = typeof parsed.sentiment_score === 'number' ? Math.max(0, Math.min(1, parsed.sentiment_score)) : 0.5;
          cluster.aiSummary = parsed.ai_summary || null;

          console.log(`[ClusteringEngine] LLM Enriched Cluster: "${cluster.masterHeadline}" -> Assets: ${cluster.affectedAssets.join(', ')}, Urgency: ${cluster.urgency}, Sentiment: ${cluster.sentimentScore}`);
          return cluster;
        }
      } catch (err: any) {
        console.warn('[ClusteringEngine] LLM Enrichment failed, falling back to rules:', err.message);
      }
    }

    // Rule-based fallback
    return this.enrichClusterFallback(cluster, symbols);
  }

  private enrichClusterFallback(cluster: NewsCluster, symbols: string[]): NewsCluster {
    const headline = cluster.masterHeadline.toLowerCase();

    // Asset detection using simple mappings
    const assetKeywords: Record<string, string[]> = {
      'TSLA': ['tesla', 'tsla', 'elon musk', 'fsd', 'self-driving'],
      'NVDA': ['nvidia', 'nvda', 'gpu', 'cuda', 'ai chip'],
      'AAPL': ['apple', 'aapl', 'iphone', 'mac', 'ios'],
      'MSFT': ['microsoft', 'msft', 'azure', 'copilot'],
      'AMZN': ['amazon', 'amzn', 'aws'],
      'FFC': ['fauji', 'ffc', 'fertilizer', 'dap', 'urea'],
      'ENGRO': ['engro'],
      'SYS': ['systems limited', 'systems', 'sys'],
      'HUBC': ['hubco', 'hub power'],
      'LUCK': ['lucky cement', 'luck'],
      'USOIL': ['wti', 'usoil', 'crude oil', 'crude', 'oil'],
      'UKOIL': ['brent', 'ukoil'],
      'GOLD': ['gold', 'precious metal', 'bullion'],
      'SILVER': ['silver'],
    };

    const detected: string[] = [];
    for (const [symbol, keywords] of Object.entries(assetKeywords)) {
      if (symbols.includes(symbol) && keywords.some(kw => headline.includes(kw))) {
        detected.push(symbol);
      }
    }
    cluster.affectedAssets = detected.length > 0 ? detected : ['MARKET'];

    // Urgency classification
    const breakingKeywords = ['breaking', 'urgent', 'just in', 'alert', 'announced', 'approved', 'acquisition', 'crash', 'surge'];
    const watchKeywords = ['signal', 'consider', 'report', 'update', 'guidance', 'forecast'];

    if (breakingKeywords.some(kw => headline.includes(kw))) {
      cluster.urgency = 'BREAKING';
    } else if (watchKeywords.some(kw => headline.includes(kw))) {
      cluster.urgency = 'WATCH';
    } else {
      cluster.urgency = 'LOW';
    }

    // Sentiment scoring (keyword-based fallback)
    const bullishWords = ['approved', 'surge', 'growth', 'record', 'beat', 'expansion', 'profit', 'upgrade', 'bullish', 'clearance', 'partnership'];
    const bearishWords = ['crash', 'decline', 'loss', 'downgrade', 'warning', 'bearish', 'layoff', 'investigation', 'recall'];

    let score = 0.5;
    bullishWords.forEach(w => { if (headline.includes(w)) score += 0.08; });
    bearishWords.forEach(w => { if (headline.includes(w)) score -= 0.08; });
    cluster.sentimentScore = Math.max(0, Math.min(1, parseFloat(score.toFixed(3))));

    // Auto-generate summary
    cluster.aiSummary = `${cluster.affectedAssets.join(', ')} affected by ${cluster.urgency.toLowerCase()} market event. Sentiment: ${(cluster.sentimentScore * 100).toFixed(0)}% ${cluster.sentimentScore > 0.6 ? 'bullish' : cluster.sentimentScore < 0.4 ? 'bearish' : 'neutral'}.`;

    return cluster;
  }

  private pruneExpiredClusters(): void {
    const cutoff = Date.now() - this.clusterWindow;
    this.activeClusters = this.activeClusters.filter(c => c.createdAt.getTime() > cutoff);
  }

  getActiveClusters(): NewsCluster[] {
    this.pruneExpiredClusters();
    return [...this.activeClusters];
  }

  getClustersByAsset(symbol: string): NewsCluster[] {
    return this.activeClusters.filter(c => c.affectedAssets.includes(symbol));
  }
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
  'should', 'may', 'might', 'shall', 'can', 'need', 'dare', 'ought',
  'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from', 'as',
  'into', 'through', 'during', 'before', 'after', 'above', 'below',
  'and', 'but', 'or', 'nor', 'not', 'so', 'yet', 'both', 'either',
  'this', 'that', 'these', 'those', 'its', 'it', 'they', 'them',
]);
