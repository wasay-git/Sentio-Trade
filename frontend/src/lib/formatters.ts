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

const COIN_NAMES: Record<string, string> = {
  BTC: 'Bitcoin',
  ETH: 'Ethereum',
  SOL: 'Solana',
  BNB: 'BNB',
  ADA: 'Cardano',
  XRP: 'XRP',
  DOGE: 'Dogecoin',
  AVAX: 'Avalanche',
  LINK: 'Chainlink',
  DOT: 'Polkadot',
  NEAR: 'NEAR Protocol',
  SUI: 'Sui',
  POL: 'Polygon',
  MATIC: 'Polygon',
  PEPE: 'Pepe',
  SHIB: 'Shiba Inu',
  LTC: 'Litecoin',
  TRX: 'TRON',
  BCH: 'Bitcoin Cash',
  UNI: 'Uniswap',
  APT: 'Aptos',
  ATOM: 'Cosmos',
  FIL: 'Filecoin',
  ARB: 'Arbitrum',
  OP: 'Optimism',
  INJ: 'Injective',
  FET: 'Artificial Superintelligence Alliance',
  RENDER: 'Render',
  RNDR: 'Render',
  TIA: 'Celestia',
  SEI: 'Sei',
  KAS: 'Kaspa',
  ICP: 'Internet Computer',
  ETC: 'Ethereum Classic',
  XLM: 'Stellar',
  ALGO: 'Algorand',
  FTM: 'Fantom',
  SAND: 'The Sandbox',
  MANA: 'Decentraland',
  AAVE: 'Aave',
  MKR: 'Maker',
  CRV: 'Curve DAO',
  LDO: 'Lido DAO',
  STX: 'Stacks',
  IMX: 'Immutable',
  GRT: 'The Graph',
  RUNE: 'THORChain',
  WIF: 'dogwifhat',
  BONK: 'Bonk',
  FLOKI: 'Floki',
  JUP: 'Jupiter',
  PYTH: 'Pyth Network',
  ORDI: 'ORDI',
  WLD: 'Worldcoin',
  PENDLE: 'Pendle',
  ENA: 'Ethena',
  ONDO: 'Ondo Finance',
  TAO: 'Bittensor',
  TON: 'Toncoin',
};

/**
 * Returns the clean, authentic full cryptocurrency name (e.g. "Solana" for SOLUSDT / SOLUSDT_PERP).
 */
export function getCoinFullName(rawSymbol: string): string {
  if (!rawSymbol) return '';
  const fmt = formatSymbol(rawSymbol);
  const base = fmt.base.toUpperCase();
  if (COIN_NAMES[base]) {
    return COIN_NAMES[base];
  }
  return base || rawSymbol;
}

