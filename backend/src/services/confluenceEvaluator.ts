// ============================================================================
// SENTIO TRADE — CONFLUENCE RULE EVALUATOR ENGINE
// Evaluates multi-condition alert rules against live market state.
// Fires when all (AND) or any (OR) conditions match.
// ============================================================================

import { EventEmitter } from 'events';
import type {
  AlertRule, MarketTick, NewsCluster, ConfluenceEvaluation,
  RuleCondition, AlertPayload,
} from '../types/index.js';
import { detectVolumeSurge } from '../utils/technicals.js';

export class ConfluenceEvaluator extends EventEmitter {
  private rules: AlertRule[] = [];
  private latestTicks: Map<string, MarketTick> = new Map();
  private latestClusters: Map<string, NewsCluster> = new Map();
  private cooldowns: Map<string, number> = new Map(); // ruleId -> last trigger timestamp

  constructor() {
    super();
  }

  /**
   * Load all enabled rules from the database (or set them in-memory).
   */
  loadRules(rules: AlertRule[]): void {
    this.rules = rules.filter(r => r.isEnabled);
    console.log(`[Confluence] Loaded ${this.rules.length} active rules`);
  }

  addRule(rule: AlertRule): void {
    this.rules.push(rule);
  }

  removeRule(ruleId: string): void {
    this.rules = this.rules.filter(r => r.id !== ruleId);
  }

  /**
   * Called on every market tick. Updates latest state and evaluates all
   * matching rules for that asset.
   */
  onTick(tick: MarketTick): void {
    this.latestTicks.set(tick.assetId, tick);
    this.evaluateRulesForAsset(tick.assetId);
  }

  /**
   * Called when a new cluster is created or updated.
   */
  onClusterEvent(cluster: NewsCluster): void {
    for (const symbol of cluster.affectedAssets) {
      this.latestClusters.set(symbol, cluster);
    }
  }

  /**
   * Core evaluation loop: checks all rules matching the given asset symbol.
   */
  private evaluateRulesForAsset(symbol: string): void {
    const matchingRules = this.rules.filter(r => r.assetSymbol === symbol);
    const tick = this.latestTicks.get(symbol);

    if (!tick || matchingRules.length === 0) return;

    for (const rule of matchingRules) {
      // Cooldown check
      if (this.isInCooldown(rule)) continue;

      const evaluation = this.evaluateRule(rule, tick);

      if (evaluation.matched) {
        this.cooldowns.set(rule.id, Date.now());

        const payload = this.buildAlertPayload(rule, evaluation, tick);
        this.emit('confluence:triggered', { rule, evaluation, payload });
      }
    }
  }

  /**
   * Evaluate a single rule against current market state.
   */
  private evaluateRule(rule: AlertRule, tick: MarketTick): ConfluenceEvaluation {
    const matchedConditions: string[] = [];
    const failedConditions: string[] = [];
    const cluster = this.latestClusters.get(rule.assetSymbol);

    for (const condition of rule.conditions) {
      const result = this.evaluateCondition(condition, tick, cluster);
      if (result) {
        matchedConditions.push(this.describeCondition(condition));
      } else {
        failedConditions.push(this.describeCondition(condition));
      }
    }

    const totalConditions = rule.conditions.length;
    const matchCount = matchedConditions.length;

    let matched = false;
    if (rule.confluenceOperator === 'AND') {
      matched = matchCount === totalConditions;
    } else {
      matched = matchCount > 0;
    }

    const score = totalConditions > 0
      ? Math.round((matchCount / totalConditions) * 100)
      : 0;

    return {
      ruleId: rule.id,
      matched,
      score,
      matchedConditions,
      failedConditions,
      snapshot: {
        price: tick.price,
        volume: tick.volume,
        rsi: tick.rsi14,
        sentiment: cluster?.sentimentScore ?? null,
        headline: cluster?.masterHeadline ?? null,
      },
    };
  }

  /**
   * Evaluate a single condition against tick + cluster data.
   */
  private evaluateCondition(
    condition: RuleCondition,
    tick: MarketTick,
    cluster: NewsCluster | undefined
  ): boolean {
    const { type, params } = condition;
    const tf = params.timeframe || '1m';

    switch (type) {
      case 'PRICE_ABOVE':
        return tick.price >= params.value;

      case 'PRICE_BELOW':
        return tick.price <= params.value;

      case 'PRICE_ZONE':
        return tick.price >= params.min && tick.price <= params.max;

      case 'VOLUME_SPIKE': {
        if (tf === '1m') {
          if (!tick.smaVolume20 || tick.smaVolume20 <= 0) return false;
          const surge = detectVolumeSurge(tick.volume, tick.smaVolume20);
          return surge >= params.multiplier;
        } else {
          const tfVal = tick.timeframes?.[tf];
          if (!tfVal || !tfVal.volume) return false;
          const surge = parseFloat(tfVal.volume);
          return !isNaN(surge) && surge >= params.multiplier;
        }
      }

      case 'RSI_THRESHOLD': {
        const rsiVal = tf === '1m' ? tick.rsi14 : tick.timeframes?.[tf]?.rsi14;
        if (rsiVal === null || rsiVal === undefined) return false;
        const op = params.operator || '<=';
        if (op === '<=') return rsiVal <= params.value;
        if (op === '>=') return rsiVal >= params.value;
        return false;
      }

      case 'EMA_CROSSOVER': {
        const ema20 = tf === '1m' ? tick.ema20 : tick.timeframes?.[tf]?.ema20;
        const ema50 = tf === '1m' ? tick.ema50 : tick.timeframes?.[tf]?.ema50;
        if (ema20 === null || ema20 === undefined || ema50 === null || ema50 === undefined) return false;
        const op = params.operator || '>';
        if (op === '>') return ema20 >= ema50;
        if (op === '<') return ema20 <= ema50;
        return false;
      }

      case 'MACD_CROSSOVER': {
        const tfVal = tf === '1m' ? tick.timeframes?.['1m'] : tick.timeframes?.[tf];
        if (!tfVal || !tfVal.macd) return false;
        const op = params.operator || '>';
        if (op === '>') return tfVal.macd.macd >= tfVal.macd.signal;
        if (op === '<') return tfVal.macd.macd <= tfVal.macd.signal;
        return false;
      }

      case 'BOLLINGER_BAND_BREAKOUT': {
        const tfVal = tf === '1m' ? tick.timeframes?.['1m'] : tick.timeframes?.[tf];
        if (!tfVal || !tfVal.bb) return false;
        const checkType = params.checkType || 'UPPER';
        if (checkType === 'UPPER') return tick.price >= tfVal.bb.upper;
        if (checkType === 'LOWER') return tick.price <= tfVal.bb.lower;
        return false;
      }

      case 'PERCENTAGE_MOVE': {
        // Would require previous close data — simplified check
        return Math.abs(tick.price) > 0; // placeholder
      }

      case 'NEWS_SENTIMENT': {
        if (!cluster) return false;
        const meetsScore = cluster.sentimentScore >= (params.minScore || 0);
        const meetsUrgency = params.urgencyLevels
          ? params.urgencyLevels.includes(cluster.urgency)
          : true;
        return meetsScore && meetsUrgency;
      }

      case 'BREAKOUT': {
        const ema20 = tf === '1m' ? tick.ema20 : tick.timeframes?.[tf]?.ema20;
        if (!ema20) return false;
        return tick.price > ema20 * (1 + (params.threshold || 0.01));
      }

      default:
        return false;
    }
  }

  private describeCondition(condition: RuleCondition): string {
    const { type, params } = condition;
    const tf = params.timeframe ? ` (${params.timeframe})` : '';
    switch (type) {
      case 'PRICE_ZONE': return `Price in zone $${params.min} - $${params.max}`;
      case 'VOLUME_SPIKE': return `Volume surge > ${params.multiplier}x${tf}`;
      case 'RSI_THRESHOLD': return `RSI(14) ${params.operator || '<='} ${params.value}${tf}`;
      case 'EMA_CROSSOVER': return `EMA20 ${params.operator === '>' ? 'crossed above' : 'crossed below'} EMA50${tf}`;
      case 'MACD_CROSSOVER': return `MACD Line ${params.operator === '>' ? 'crossed above' : 'crossed below'} Signal Line${tf}`;
      case 'BOLLINGER_BAND_BREAKOUT': return `Price broke ${params.checkType === 'UPPER' ? 'above Upper' : 'below Lower'} Bollinger Band${tf}`;
      case 'NEWS_SENTIMENT': return `News sentiment >= ${(params.minScore * 100).toFixed(0)}%`;
      case 'PRICE_ABOVE': return `Price above $${params.value}`;
      case 'PRICE_BELOW': return `Price below $${params.value}`;
      default: return type;
    }
  }

  private buildAlertPayload(
    rule: AlertRule,
    evaluation: ConfluenceEvaluation,
    tick: MarketTick
  ): AlertPayload {
    const { snapshot } = evaluation;
    const cluster = this.latestClusters.get(rule.assetSymbol);
    const volumeSurge = tick.smaVolume20
      ? detectVolumeSurge(tick.volume, tick.smaVolume20)
      : 1;

    return {
      symbol: rule.assetSymbol,
      title: `${rule.assetSymbol} — Confluence Signal Triggered (Score: ${evaluation.score}/100)`,
      urgency: cluster?.urgency || 'WATCH',
      confluenceScore: evaluation.score,
      priceState: `$${snapshot.price.toFixed(2)}`,
      volumeState: `${volumeSurge.toFixed(1)}x 20-period average`,
      technicalState: snapshot.rsi !== null ? `RSI(14) ${snapshot.rsi.toFixed(1)}` : 'N/A',
      newsContext: snapshot.headline || 'No recent news cluster',
      whyItMatters: `${evaluation.matchedConditions.length} of ${rule.conditions.length} confluence conditions matched simultaneously.`,
      historicalPrecedent: null,
      watchNext: `Monitor for continuation. Rule cooldown: ${rule.cooldownMinutes} minutes.`,
    };
  }

  private isInCooldown(rule: AlertRule): boolean {
    const lastTrigger = this.cooldowns.get(rule.id);
    if (!lastTrigger) return false;
    return (Date.now() - lastTrigger) < rule.cooldownMinutes * 60 * 1000;
  }
}
