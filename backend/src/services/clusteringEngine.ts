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

interface RawHeadline {
  headline: string;
  outlet: string;
  url?: string;
  publishedAt: string;
}

export class ClusteringEngine extends EventEmitter {
  private activeClusters: NewsCluster[] = [];
  private clusterWindow = 6 * 60 * 60 * 1000; // 6 hours

  constructor() {
    super();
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
      sentimentScore: 0,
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
   * For production, swap with OpenAI embedding distance.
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
   * Enrich a new cluster with NLP-extracted metadata.
   * In production, call OpenAI / Claude for structured extraction.
   * This is a rule-based fallback.
   */
  private async enrichCluster(cluster: NewsCluster): Promise<NewsCluster> {
    const headline = cluster.masterHeadline.toLowerCase();

    // Asset detection
    const assetKeywords: Record<string, string[]> = {
      'TSLA': ['tesla', 'tsla', 'elon musk', 'fsd', 'self-driving'],
      'NVDA': ['nvidia', 'nvda', 'gpu', 'cuda', 'ai chip'],
      'AAPL': ['apple', 'aapl', 'iphone', 'mac', 'ios'],
      'MSFT': ['microsoft', 'msft', 'azure', 'copilot'],
      'BTC-USD': ['bitcoin', 'btc', 'crypto', 'satoshi'],
      'ETH-USD': ['ethereum', 'eth', 'defi'],
      'GOLD': ['gold', 'precious metal', 'bullion'],
      'EUR/USD': ['euro', 'ecb', 'european central'],
    };

    const detected: string[] = [];
    for (const [symbol, keywords] of Object.entries(assetKeywords)) {
      if (keywords.some(kw => headline.includes(kw))) {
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
