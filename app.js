/* ==========================================================================
   ALPHAPULSE - CROSS-ASSET TRADER INTELLIGENCE & ALERT ENGINE
   APPLICATION LOGIC & EVENT ENGINE (PHASE 1 INTERACTIVE MVP)
   ========================================================================== */

// --- 1. STATE & MOCK DATA ---
const state = {
  activeTab: 'watchlist',
  activeChannel: 'telegram',
  watchlistFilter: 'ALL',
  assets: [
    { id: 'TSLA', symbol: 'TSLA', name: 'Tesla Inc', category: 'STOCKS', price: 220.45, change: 1.85, volume: '2.8x', rsi: 31.2, sentiment: 0.82, support: '$218.00', resistance: '$232.00', country: 'US' },
    { id: 'AAPL', symbol: 'AAPL', name: 'Apple Inc', category: 'STOCKS', price: 224.50, change: -0.42, volume: '1.2x', rsi: 44.5, sentiment: 0.65, support: '$220.00', resistance: '$230.00', country: 'US' },
    { id: 'NVDA', symbol: 'NVDA', name: 'Nvidia Corp', category: 'STOCKS', price: 122.10, change: 3.45, volume: '3.1x', rsi: 68.0, sentiment: 0.91, support: '$118.00', resistance: '$128.00', country: 'US' },
    { id: 'BTCUSD', symbol: 'BTC-USD', name: 'Bitcoin / USD', category: 'CRYPTO', price: 64250.00, change: 2.15, volume: '1.9x', rsi: 58.4, sentiment: 0.74, support: '$62,500', resistance: '$66,000', country: 'GLOBAL' },
    { id: 'EURUSD', symbol: 'EUR/USD', name: 'Euro / US Dollar', category: 'FOREX', price: 1.0885, change: -0.12, volume: '0.9x', rsi: 48.2, sentiment: 0.10, support: '1.0850', resistance: '1.0920', country: 'EU' },
    { id: 'GOLD', symbol: 'GOLD', name: 'Gold Spot', category: 'COMMODITIES', price: 2415.80, change: 0.78, volume: '1.5x', rsi: 61.0, sentiment: 0.55, support: '$2,390', resistance: '$2,450', country: 'GLOBAL' }
  ],
  storyClusters: [
    {
      id: 'cluster-1',
      masterHeadline: 'Tesla Receives Regulatory Approval for FSD Expansion Across EU Markets',
      affectedAssets: ['TSLA'],
      urgency: 'BREAKING',
      sentimentScore: 0.82,
      sentimentLabel: 'Bullish',
      country: 'EU / US',
      timeAgo: '4 mins ago',
      articleCount: 14,
      aiSummary: 'European transport authorities granted initial safety clearance for Tesla Full Self-Driving beta testing. Market expects hardware delivery boost in Q3/Q4.',
      sources: [
        { outlet: 'Reuters', headline: 'EU regulators approve Tesla autonomous test framework', time: '4m ago' },
        { outlet: 'Bloomberg', headline: 'Tesla FSD clearance opens 27 European markets', time: '6m ago' },
        { outlet: 'CNBC', headline: 'Tesla stock ticks up after European FSD update', time: '8m ago' },
        { outlet: 'Benzinga Wire', headline: 'Tesla PR: Regulatory progress on autonomous drive in Europe', time: '9m ago' }
      ]
    },
    {
      id: 'cluster-2',
      masterHeadline: 'Federal Reserve Signals Interest Rate Cut Readiness as Inflation Moderates',
      affectedAssets: ['BTC-USD', 'GOLD', 'EUR/USD', 'AAPL'],
      urgency: 'WATCH',
      sentimentScore: 0.68,
      sentimentLabel: 'Bullish Macro',
      country: 'US',
      timeAgo: '18 mins ago',
      articleCount: 28,
      aiSummary: 'FOMC minutes reveal majority of committee members support rate reduction at upcoming September meeting if inflation metrics remain near target.',
      sources: [
        { outlet: 'Wall Street Journal', headline: 'Fed officials lean toward September rate reduction', time: '18m ago' },
        { outlet: 'Financial Times', headline: 'Dollar drops as Fed rate cut signals grow stronger', time: '20m ago' }
      ]
    }
  ],
  activeRules: [
    {
      id: 'rule-101',
      symbol: 'TSLA',
      confluence: 'Price Zone ($218-$222) + Vol > 2.5x + RSI < 35 + News Sentiment > 0.70',
      urgencyFilter: 'BREAKING',
      channels: ['Telegram', 'WhatsApp', 'Gmail', 'In-App'],
      enabled: true
    },
    {
      id: 'rule-102',
      symbol: 'BTC-USD',
      confluence: 'Breakout above $64,000 + Vol > 2.0x + Bullish Macro News',
      urgencyFilter: 'BREAKING / WATCH',
      channels: ['Telegram', 'Discord', 'Gmail'],
      enabled: true
    }
  ],
  alertsLog: [
    {
      id: 'alert-901',
      symbol: 'TSLA',
      title: 'TSLA — Bullish Confluence Reversal Triggered (Score: 94/100)',
      urgency: 'BREAKING',
      timestamp: '2 mins ago',
      priceState: '$220.45 (In Support Zone $218-$222)',
      volumeState: '2.8x 20-day Average (Volume Spike)',
      technicalState: 'RSI(14) 31.2 (Oversold)',
      newsContext: 'Tesla Receives Regulatory Approval for FSD Expansion Across EU Markets (+0.82 Sentiment)',
      whyItMatters: 'Confluence of oversold RSI + volume surge + regulatory greenlight historically triggers short-squeeze momentum.',
      historicalPrecedent: 'Over past 24 months, similar news during oversold RSI yielded +4.8% average 3-day gain (4/5 win rate).',
      watchNext: 'Resistance zone at $232.00. Invalidation stop below $216.50.'
    }
  ]
};

// --- 2. INITIALIZATION & TAB CONTROLS ---
document.addEventListener('DOMContentLoaded', () => {
  renderWatchlist();
  renderStoryClusters();
  renderRules();
  renderAlerts();
  setupEventListeners();
  startSimulatedWebsocketTicks();
});

function setupEventListeners() {
  // Navigation tabs
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      const tabTarget = e.currentTarget.getAttribute('data-tab');
      e.currentTarget.classList.add('active');
      document.getElementById(`tab-${tabTarget}`).classList.add('active');
      state.activeTab = tabTarget;
    });
  });

  // Watchlist filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      e.currentTarget.classList.add('active');
      state.watchlistFilter = e.currentTarget.getAttribute('data-filter');
      renderWatchlist();
    });
  });

  // Channel switcher for previewing alerts
  document.querySelectorAll('.channel-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.channel-btn').forEach(b => b.classList.remove('active'));
      const channel = e.currentTarget.getAttribute('data-channel');
      e.currentTarget.classList.add('active', channel);
      state.activeChannel = channel;
      renderAlerts();
    });
  });

  // Simulate Breaking Event button
  document.getElementById('btnSimulateEvent').addEventListener('click', triggerSimulatedEvent);

  // New Rule Form submission
  document.getElementById('formNewRule')?.addEventListener('submit', (e) => {
    e.preventDefault();
    handleRuleCreation();
  });
}

// --- 3. RENDER FUNCTIONS ---

function renderWatchlist() {
  const container = document.getElementById('watchlistContainer');
  if (!container) return;

  const filtered = state.assets.filter(a => {
    if (state.watchlistFilter === 'ALL') return true;
    return a.category === state.watchlistFilter;
  });

  container.innerHTML = filtered.map(asset => `
    <tr id="row-${asset.id}">
      <td class="ticker-cell">
        <div class="ticker-icon">${asset.symbol.substring(0, 2)}</div>
        <div>
          <div class="ticker-symbol">${asset.symbol}</div>
          <div class="ticker-name">${asset.name} • ${asset.country}</div>
        </div>
      </td>
      <td class="${asset.change >= 0 ? 'price-up' : 'price-down'}" id="price-${asset.id}">
        $${asset.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </td>
      <td class="${asset.change >= 0 ? 'price-up' : 'price-down'}">
        ${asset.change >= 0 ? '+' : ''}${asset.change}%
      </td>
      <td><span class="badge ${parseFloat(asset.volume) > 2.0 ? 'badge-breaking' : 'badge-low'}">${asset.volume}</span></td>
      <td>
        <span style="color: ${asset.rsi < 35 ? '#10b981' : asset.rsi > 65 ? '#f43f5e' : '#94a3b8'}; font-weight:700;">
          ${asset.rsi} ${asset.rsi < 35 ? '(Oversold)' : asset.rsi > 65 ? '(Overbought)' : ''}
        </span>
      </td>
      <td>
        <span class="badge ${asset.sentiment > 0.6 ? 'badge-bullish' : asset.sentiment < 0.4 ? 'badge-bearish' : 'badge-low'}">
          ${(asset.sentiment * 100).toFixed(0)}% ${asset.sentiment > 0.6 ? 'Bullish' : asset.sentiment < 0.4 ? 'Bearish' : 'Neutral'}
        </span>
      </td>
      <td style="color: var(--text-dim); font-size: 0.8rem;">
        ${asset.support} / ${asset.resistance}
      </td>
      <td>
        <button class="btn-trigger-event" style="padding: 4px 8px; font-size: 0.75rem;" onclick="openRuleModalFor('${asset.symbol}')">
          + Set Rule
        </button>
      </td>
    </tr>
  `).join('');
}

function renderStoryClusters() {
  const container = document.getElementById('clustersContainer');
  if (!container) return;

  container.innerHTML = state.storyClusters.map(cluster => `
    <div class="cluster-card">
      <div class="cluster-header">
        <div class="cluster-headline">${cluster.masterHeadline}</div>
        <span class="badge ${cluster.urgency === 'BREAKING' ? 'badge-breaking' : 'badge-watch'}">${cluster.urgency}</span>
      </div>
      <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 8px;">
        💡 <strong>AI Impact Summary:</strong> ${cluster.aiSummary}
      </div>
      <div class="cluster-meta">
        <span>🎯 Affected: <strong>${cluster.affectedAssets.join(', ')}</strong></span>
        <span>📊 Sentiment: <strong style="color: var(--bullish);">${cluster.sentimentLabel} (${(cluster.sentimentScore * 100).toFixed(0)}%)</strong></span>
        <span>🕒 ${cluster.timeAgo}</span>
        <span>🔗 <strong>${cluster.articleCount} Sources Clustered</strong></span>
      </div>
      <div class="cluster-sources">
        <div style="font-weight:600; color: var(--text-dim); margin-bottom:4px; font-size:0.75rem;">
          DEDUPLICATED HEADLINES IN THIS EVENT CLUSTER:
        </div>
        ${cluster.sources.map(src => `
          <div class="source-item">
            <span><strong>[${src.outlet}]</strong> ${src.headline}</span>
            <span style="color: var(--text-dim);">${src.time}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function renderRules() {
  const container = document.getElementById('rulesListContainer');
  if (!container) return;

  container.innerHTML = state.activeRules.map(rule => `
    <div class="panel" style="margin-bottom: 0.8rem; padding: 1rem;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div style="font-weight: 700; color: var(--accent-cyan); font-size: 1rem;">
          ⚡ $${rule.symbol} Confluence Rule
        </div>
        <div>
          <label style="cursor: pointer; font-size: 0.8rem; color: var(--text-muted);">
            <input type="checkbox" ${rule.enabled ? 'checked' : ''} onchange="toggleRule('${rule.id}')"> Active
          </label>
        </div>
      </div>
      <div style="margin-top: 6px; font-size: 0.85rem; color: var(--text-main);">
        <strong>Condition Stack:</strong> ${rule.confluence}
      </div>
      <div style="margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap;">
        <span class="badge badge-watch">Filter: ${rule.urgencyFilter}</span>
        ${rule.channels.map(ch => `
          <span class="badge" style="background: rgba(99,102,241,0.15); color: var(--text-muted); border: 1px solid var(--border-color);">
            📲 ${ch}
          </span>
        `).join('')}
      </div>
    </div>
  `).join('');
}

function renderAlerts() {
  const container = document.getElementById('alertsContainer');
  if (!container) return;

  const currentAlert = state.alertsLog[0];
  if (!currentAlert) return;

  if (state.activeChannel === 'telegram') {
    container.innerHTML = `
      <div class="alert-card" style="border-color: var(--channel-telegram);">
        <div style="font-size:0.75rem; color: var(--channel-telegram); font-weight:700; margin-bottom:6px;">
          📱 TELEGRAM BOT PREVIEW (@AlphaPulseBot)
        </div>
        <div class="alert-card-title">
          <span>🚨 ${currentAlert.title}</span>
          <span class="badge badge-breaking">${currentAlert.urgency}</span>
        </div>
        <div class="alert-section">
          <div class="alert-section-title">📍 What Happened</div>
          <div>${currentAlert.newsContext}</div>
        </div>
        <div class="alert-section">
          <div class="alert-section-title">📊 Technical & Volume State</div>
          <div>• Price: <strong>${currentAlert.priceState}</strong></div>
          <div>• Volume: <strong>${currentAlert.volumeState}</strong></div>
          <div>• RSI: <strong>${currentAlert.technicalState}</strong></div>
        </div>
        <div class="alert-section">
          <div class="alert-section-title">💡 Why It Matters</div>
          <div>${currentAlert.whyItMatters}</div>
        </div>
        <div class="alert-section">
          <div class="alert-section-title">📜 Historical Precedent</div>
          <div style="color: var(--bullish);">${currentAlert.historicalPrecedent}</div>
        </div>
        <div class="alert-section">
          <div class="alert-section-title">🎯 What to Watch Next</div>
          <div>${currentAlert.watchNext}</div>
        </div>
      </div>
    `;
  } else if (state.activeChannel === 'whatsapp') {
    container.innerHTML = `
      <div class="alert-card" style="border-color: var(--channel-whatsapp);">
        <div style="font-size:0.75rem; color: var(--channel-whatsapp); font-weight:700; margin-bottom:6px;">
          💬 WHATSAPP DIRECT MESSAGE PREVIEW
        </div>
        <pre style="white-space: pre-wrap; font-family: inherit; font-size: 0.85rem; color: #e2e8f0;">
*⚡ ALPHAPULSE CONFLUENCE ALERT: $${currentAlert.symbol}*
*Urgency:* ${currentAlert.urgency}

*What Happened:*
${currentAlert.newsContext}

*Market State:*
- Price: ${currentAlert.priceState}
- Volume: ${currentAlert.volumeState}
- RSI: ${currentAlert.technicalState}

*Historical Context:*
${currentAlert.historicalPrecedent}

*Watch Next:* ${currentAlert.watchNext}
        </pre>
      </div>
    `;
  } else if (state.activeChannel === 'gmail') {
    container.innerHTML = `
      <div class="alert-card" style="border-color: var(--channel-gmail); background: #121824;">
        <div style="font-size:0.75rem; color: var(--channel-gmail); font-weight:700; margin-bottom:6px;">
          📩 GMAIL / EMAIL HTML PREVIEW
        </div>
        <div style="border-bottom: 1px solid var(--border-color); padding-bottom: 8px; margin-bottom: 12px;">
          <div><strong>From:</strong> AlphaPulse Intelligence &lt;alerts@alphapulse.io&gt;</div>
          <div><strong>Subject:</strong> [CONFLUENCE ALERT] ${currentAlert.title}</div>
        </div>
        <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 6px; border-left: 3px solid var(--bullish);">
          <h4 style="color: var(--bullish); margin-bottom: 6px;">Bullish Setup Signal Verified</h4>
          <p style="font-size:0.85rem; color: var(--text-muted);">${currentAlert.newsContext}</p>
        </div>
        <div style="margin-top:12px; font-size:0.85rem;">
          <p><strong>Historical Precedent:</strong> ${currentAlert.historicalPrecedent}</p>
        </div>
      </div>
    `;
  }
}

// --- 4. SIMULATED LIVE TICKER & EVENT ENGINE ---

function startSimulatedWebsocketTicks() {
  setInterval(() => {
    // Pick a random asset to update tick
    const randomIndex = Math.floor(Math.random() * state.assets.length);
    const asset = state.assets[randomIndex];
    const delta = (Math.random() * 0.4 - 0.2); // Random delta
    asset.price = Math.max(1, asset.price + delta);
    asset.change = parseFloat((asset.change + (delta * 0.1)).toFixed(2));
    
    // Update DOM row with flash
    const priceEl = document.getElementById(`price-${asset.id}`);
    if (priceEl) {
      priceEl.innerText = `$${asset.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}`;
      priceEl.className = delta >= 0 ? 'price-up tick-flash-up' : 'price-down tick-flash-down';
    }
  }, 2500);
}

function triggerSimulatedEvent() {
  // Simulate a major Breaking Confluence Event for NVDA
  const nvda = state.assets.find(a => a.symbol === 'NVDA');
  if (nvda) {
    nvda.price = 126.80;
    nvda.change = +7.20;
    nvda.volume = '4.2x (Massive Spike)';
    nvda.rsi = 34.1;
    nvda.sentiment = 0.95;
  }

  // Inject a new master story cluster
  const newCluster = {
    id: `cluster-${Date.now()}`,
    masterHeadline: 'Nvidia Unveils Next-Gen Quantum-AI Architecture with Record Tech Orders',
    affectedAssets: ['NVDA', 'AAPL', 'BTC-USD'],
    urgency: 'BREAKING',
    sentimentScore: 0.95,
    sentimentLabel: 'Extremely Bullish',
    country: 'US',
    timeAgo: 'Just now',
    articleCount: 19,
    aiSummary: 'Nvidia announced surprise architecture breakthrough doubling inference speeds. Major hyperscalers submitted advance multi-billion dollar orders.',
    sources: [
      { outlet: 'Reuters', headline: 'Nvidia announces next-gen Quantum-AI processor', time: 'Just now' },
      { outlet: 'Bloomberg', headline: 'Nvidia hyperscale orders surge past analyst targets', time: '1m ago' },
      { outlet: 'TechCrunch', headline: 'Nvidia AI chip benchmark shocks industry', time: '2m ago' }
    ]
  };

  state.storyClusters.unshift(newCluster);

  // Inject new alert log
  const newAlert = {
    id: `alert-${Date.now()}`,
    symbol: 'NVDA',
    title: 'NVDA — Extreme Confluence & Volume Spike Detected (Score: 98/100)',
    urgency: 'BREAKING',
    timestamp: 'Just now',
    priceState: '$126.80 (Breakout above resistance $125.00)',
    volumeState: '4.2x Normal (Unusual Institutional Volume)',
    technicalState: 'RSI(14) 34.1 (Oversold Bounce)',
    newsContext: 'Nvidia Unveils Next-Gen Quantum-AI Architecture with Record Tech Orders (+0.95 Sentiment)',
    whyItMatters: 'Immediate confluence of high-impact technological breakthrough, volume surge, and technical breakout.',
    historicalPrecedent: 'In 6 previous instances of >4x volume + >0.90 news sentiment on NVDA, 5-day average return was +9.4%.',
    watchNext: 'Next resistance level at $134.00. Invalidation stop at $122.50.'
  };

  state.alertsLog.unshift(newAlert);

  // Refresh UI views
  renderWatchlist();
  renderStoryClusters();
  renderAlerts();

  // Show notification toast
  alert('⚡ BREAKING CONFLUENCE EVENT SIMULATED!\n\nAsset: NVDA\nEvent: Next-Gen Quantum-AI Architecture\nTriggered Alerts delivered to Telegram, WhatsApp & Gmail!');
}

function openRuleModalFor(symbol) {
  const select = document.getElementById('ruleSymbolSelect');
  if (select) select.value = symbol;
  document.getElementById('modalRule')?.classList.add('open');
}

function closeModal() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('open'));
}

function handleRuleCreation() {
  const symbol = document.getElementById('ruleSymbolSelect')?.value || 'TSLA';
  const priceZone = document.getElementById('rulePriceZone')?.value || 'Entry Zone';
  const volumeMultiplier = document.getElementById('ruleVolumeMultiplier')?.value || '2.0x';
  const sentiment = document.getElementById('ruleSentiment')?.value || '0.70';
  
  const newRule = {
    id: `rule-${Date.now()}`,
    symbol: symbol,
    confluence: `Price Zone (${priceZone}) + Vol > ${volumeMultiplier} + News Sentiment > ${sentiment}`,
    urgencyFilter: 'BREAKING / WATCH',
    channels: ['Telegram', 'WhatsApp', 'Gmail'],
    enabled: true
  };

  state.activeRules.unshift(newRule);
  renderRules();
  closeModal();
  alert(`✅ Confluence Rule for $${symbol} successfully saved & active!`);
}

function toggleRule(id) {
  const rule = state.activeRules.find(r => r.id === id);
  if (rule) rule.enabled = !rule.enabled;
}
