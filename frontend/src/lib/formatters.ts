// ============================================================================
// SENTIO TRADE — SYMBOL & TICKER FORMATTERS
// Converts raw exchange tickers into clean trader notation (e.g. BTC/USDT)
// ============================================================================

export interface FormattedSymbol {
  /** The clean slash representation (e.g. "BTC/USDT") */
  pair: string;
  /** The base asset (e.g. "BTC") */
  base: string;
  /** The quote asset (e.g. "USDT") */
  quote: string;
  /** True if this is a perpetual futures contract (ends with _PERP) */
  isFutures: boolean;
  /** Full label: "BTC/USDT" or "BTC/USDT [Futures]" */
  fullLabel: string;
}

export function formatSymbol(rawSymbol: string): FormattedSymbol {
  if (!rawSymbol) {
    return { pair: '', base: '', quote: '', isFutures: false, fullLabel: '' };
  }

  let symbol = rawSymbol.trim().toUpperCase();
  const isFutures = symbol.endsWith('_PERP');
  if (isFutures) {
    symbol = symbol.replace('_PERP', '');
  }

  // If already contains a slash, return as-is
  if (symbol.includes('/')) {
    const [base, quote = ''] = symbol.split('/');
    return {
      pair: symbol,
      base,
      quote,
      isFutures,
      fullLabel: isFutures ? `${symbol} [Futures]` : symbol,
    };
  }

  // Common quote currencies in crypto & finance
  const knownQuotes = [
    'USDT', 'USDC', 'FDUSD', 'BUSD', 'TUSD', 'USD',
    'EUR', 'GBP', 'TRY', 'BRL', 'BTC', 'ETH', 'BNB', 'DAI'
  ];

  for (const q of knownQuotes) {
    if (symbol.endsWith(q) && symbol.length > q.length) {
      const base = symbol.slice(0, -q.length);
      const pair = `${base}/${q}`;
      return {
        pair,
        base,
        quote: q,
        isFutures,
        fullLabel: isFutures ? `${pair} [Futures]` : pair,
      };
    }
  }

  // Fallback if no matching quote
  return {
    pair: symbol,
    base: symbol,
    quote: '',
    isFutures,
    fullLabel: isFutures ? `${symbol} [Futures]` : symbol,
  };
}
