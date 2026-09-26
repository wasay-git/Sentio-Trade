// ============================================================================
// SENTIO TRADE — CONFLUENCE RULE EVALUATOR ENGINE
// Evaluates multi-condition alert rules against live market state.
// Fires when all (AND) or any (OR) conditions match.
// ============================================================================

import { EventEmitter } from 'events';
import type {
  AlertRule, MarketTick, ConfluenceEvaluation,
  RuleCondition, AlertPayload,
} from '../types/index.js';
import { detectVolumeSurge } from '../utils/technicals.js';

export class ConfluenceEvaluator extends EventEmitter {
  private rules: AlertRule[] = [];
  private latestTicks: Map<string, MarketTick> = new Map();
  private cooldowns: Map<string, number> = new Map(); // ruleId -> last trigger timestamp

  constructor() {
    super();
  }

  /**
   * Load all enabled rules from the database (or set them in-memory).
   */
  loadRules(rules: AlertRule[]): void {
    this.rules = rules.filter(r => r.isEnabled);
    // Populate cooldowns from rule.lastTriggeredAt so server restarts / reloads never lose cooldown!
    for (const rule of this.rules) {
      if (rule.lastTriggeredAt) {
        const lastTriggerTime = new Date(rule.lastTriggeredAt).getTime();
        const existing = this.cooldowns.get(rule.id) || 0;
        if (lastTriggerTime > existing) {
          this.cooldowns.set(rule.id, lastTriggerTime);
        }
      }
    }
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

    for (const condition of rule.conditions) {
      const result = this.evaluateCondition(condition, tick);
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

    return {
      ruleId: rule.id,
      matched,
      matchedConditions,
      failedConditions,
      snapshot: {
        price: tick.price,
        volume: tick.volume,
        rsi: tick.rsi14,
        sentiment: null,
        headline: null,
      },
    };
  }

  /**
   * Evaluate a single condition against tick + cluster data.
   */
  private evaluateCondition(
    condition: RuleCondition,
    tick: MarketTick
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
        const tfVal = tf === '1m' ? tick.timeframes?.['1m'] : tick.timeframes?.[tf];
        const op = params.operator || '>';
        if (params.period) {
          const period = params.period;
          if (!tfVal || !tfVal.ema || tfVal.ema[period] === undefined) return false;
          if (op === '>') return tick.price >= tfVal.ema[period];
          if (op === '<') return tick.price <= tfVal.ema[period];
          return false;
        }
        const ema20 = tf === '1m' ? tick.ema20 : tick.timeframes?.[tf]?.ema20;
        const ema50 = tf === '1m' ? tick.ema50 : tick.timeframes?.[tf]?.ema50;
        if (ema20 === null || ema20 === undefined || ema50 === null || ema50 === undefined) return false;
        if (op === '>') return ema20 >= ema50;
        if (op === '<') return ema20 <= ema50;
        return false;
      }

      case 'SMA_CROSSOVER': {
        const tfVal = tick.timeframes?.[tf];
        const period = params.period || 20;
        if (!tfVal || !tfVal.sma || tfVal.sma[period] === undefined) return false;
        const op = params.operator || '>';
        if (op === '>') return tick.price >= tfVal.sma[period];
        if (op === '<') return tick.price <= tfVal.sma[period];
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

      case 'STOCHASTIC_THRESHOLD': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || !tfVal.stoch) return false;
        const stochVal = tfVal.stoch.k;
        const op = params.operator || '<=';
        if (op === '<=') return stochVal <= params.value;
        if (op === '>=') return stochVal >= params.value;
        return false;
      }

      case 'CCI_THRESHOLD': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.cci === null || tfVal.cci === undefined) return false;
        const op = params.operator || '<=';
        if (op === '<=') return tfVal.cci <= params.value;
        if (op === '>=') return tfVal.cci >= params.value;
        return false;
      }

      case 'ADX_THRESHOLD': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.adx === null || tfVal.adx === undefined) return false;
        const op = params.operator || '>=';
        if (op === '<=') return tfVal.adx <= params.value;
        if (op === '>=') return tfVal.adx >= params.value;
        return false;
      }

      case 'AWESOME_OSCILLATOR_CROSSOVER': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.ao === null || tfVal.ao === undefined) return false;
        const op = params.operator || '>';
        if (op === '>') return tfVal.ao >= 0;
        if (op === '<') return tfVal.ao <= 0;
        return false;
      }

      case 'MOMENTUM_THRESHOLD': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.momentum === null || tfVal.momentum === undefined) return false;
        const op = params.operator || '>=';
        if (op === '<=') return tfVal.momentum <= params.value;
        if (op === '>=') return tfVal.momentum >= params.value;
        return false;
      }

      case 'STOCH_RSI_THRESHOLD': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || !tfVal.stochRsi) return false;
        const stochRsiVal = tfVal.stochRsi.k;
        const op = params.operator || '<=';
        if (op === '<=') return stochRsiVal <= params.value;
        if (op === '>=') return stochRsiVal >= params.value;
        return false;
      }

      case 'WILLIAMS_R_THRESHOLD': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.williamsR === null || tfVal.williamsR === undefined) return false;
        const op = params.operator || '<=';
        if (op === '<=') return tfVal.williamsR <= params.value;
        if (op === '>=') return tfVal.williamsR >= params.value;
        return false;
      }

      case 'ULTIMATE_OSCILLATOR_THRESHOLD': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.ultimateOscillator === null || tfVal.ultimateOscillator === undefined) return false;
        const op = params.operator || '<=';
        if (op === '<=') return tfVal.ultimateOscillator <= params.value;
        if (op === '>=') return tfVal.ultimateOscillator >= params.value;
        return false;
      }

      case 'ICHIMOKU_CROSSOVER': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || !tfVal.ichimoku) return false;
        const baseLine = tfVal.ichimoku.base;
        const op = params.operator || '>';
        if (op === '>') return tick.price >= baseLine;
        if (op === '<') return tick.price <= baseLine;
        return false;
      }

      case 'VWMA_CROSSOVER': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.vwma === null || tfVal.vwma === undefined) return false;
        const op = params.operator || '>';
        if (op === '>') return tick.price >= tfVal.vwma;
        if (op === '<') return tick.price <= tfVal.vwma;
        return false;
      }

      case 'HMA_CROSSOVER': {
        const tfVal = tick.timeframes?.[tf];
        if (!tfVal || tfVal.hma === null || tfVal.hma === undefined) return false;
        const op = params.operator || '>';
        if (op === '>') return tick.price >= tfVal.hma;
        if (op === '<') return tick.price <= tfVal.hma;
        return false;
      }

      case 'PERCENTAGE_MOVE': {
        return Math.abs(tick.price) > 0;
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
      case 'EMA_CROSSOVER': 
        return params.period 
          ? `Price ${params.operator || '>='} EMA ${params.period}${tf}`
          : `EMA20 ${params.operator === '>' ? 'crossed above' : 'crossed below'} EMA50${tf}`;
      case 'SMA_CROSSOVER': return `Price ${params.operator || '>='} SMA ${params.period || 20}${tf}`;
      case 'MACD_CROSSOVER': return `MACD Line ${params.operator === '>' ? 'crossed above' : 'crossed below'} Signal Line${tf}`;
      case 'BOLLINGER_BAND_BREAKOUT': return `Price broke ${params.checkType === 'UPPER' ? 'above Upper' : 'below Lower'} Bollinger Band${tf}`;
      case 'STOCHASTIC_THRESHOLD': return `Stochastic %K ${params.operator || '<='} ${params.value}${tf}`;
      case 'CCI_THRESHOLD': return `CCI ${params.operator || '<='} ${params.value}${tf}`;
      case 'ADX_THRESHOLD': return `ADX ${params.operator || '>='} ${params.value}${tf}`;
      case 'AWESOME_OSCILLATOR_CROSSOVER': return `Awesome Oscillator ${params.operator === '>' ? 'crossed above' : 'crossed below'} 0${tf}`;
      case 'MOMENTUM_THRESHOLD': return `Momentum ${params.operator || '>='} ${params.value}${tf}`;
      case 'STOCH_RSI_THRESHOLD': return `Stoch RSI %K ${params.operator || '<='} ${params.value}${tf}`;
      case 'WILLIAMS_R_THRESHOLD': return `Williams %R ${params.operator || '<='} ${params.value}${tf}`;
      case 'ULTIMATE_OSCILLATOR_THRESHOLD': return `Ultimate Oscillator ${params.operator || '<='} ${params.value}${tf}`;
      case 'ICHIMOKU_CROSSOVER': return `Price ${params.operator === '>' ? 'above' : 'below'} Ichimoku Base Line${tf}`;
      case 'VWMA_CROSSOVER': return `Price ${params.operator === '>' ? 'above' : 'below'} VWMA (20)${tf}`;
      case 'HMA_CROSSOVER': return `Price ${params.operator === '>' ? 'above' : 'below'} HMA (9)${tf}`;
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
    const volumeSurge = tick.smaVolume20
      ? detectVolumeSurge(tick.volume, tick.smaVolume20)
      : 1;

    return {
      symbol: rule.assetSymbol,
      title: `${rule.assetSymbol} — Confluence Signal Triggered`,
      urgency: 'WATCH',
      priceState: `$${snapshot.price.toFixed(2)}`,
      volumeState: `${volumeSurge.toFixed(1)}x 20-period average`,
      technicalState: snapshot.rsi !== null ? `RSI(14) ${snapshot.rsi.toFixed(1)}` : 'N/A',
      newsContext: null,
      matchedConditions: evaluation.matchedConditions,
      whyItMatters: `Rule Hit: ${rule.name || 'Unnamed Rule'} (${evaluation.matchedConditions.join(', ')})`,
      historicalPrecedent: null,
      watchNext: `Rule cooldown: ${rule.cooldownMinutes} minutes.`,
    };
  }

  private isInCooldown(rule: AlertRule): boolean {
    const lastTrigger = this.cooldowns.get(rule.id);
    if (!lastTrigger) return false;
    const cooldownMins = Number(rule.cooldownMinutes) > 0 ? Number(rule.cooldownMinutes) : 60;
    const cooldownMs = cooldownMins * 60 * 1000;
    const elapsed = Date.now() - lastTrigger;
    return elapsed < cooldownMs;
  }
}
