// ============================================================================
// SENTIO TRADE — MAIN DASHBOARD PAGE
// ============================================================================

"use client";

import { useState, useCallback } from "react";
import { Header } from "@/components/layout/Header";
import { TickerTape } from "@/components/layout/TickerTape";
import { WatchlistTable } from "@/components/watchlist/WatchlistTable";
import { ClusterFeed } from "@/components/clustering/ClusterFeed";
import { RuleList } from "@/components/rules/RuleList";
import { RuleBuilderModal } from "@/components/rules/RuleBuilderModal";
import { AlertFeed } from "@/components/alerts/AlertFeed";
import { BacktestPanel } from "@/components/backtest/BacktestPanel";
import { useWebSocket } from "@/lib/useWebSocket";
import type {
  LiveAssetState,
  NewsCluster,
  AlertRule,
  AlertPayload,
  ChannelType,
  Urgency,
  RuleCondition,
} from "@/lib/types";

// ── Tab definitions ──────────────────────────────────────────────────────────

const TABS = [
  { id: "radar", label: "📊 Confluence Radar", icon: "" },
  { id: "clustering", label: "📰 Story Clustering", icon: "" },
  { id: "rules", label: "⚡ Rule Manager", icon: "" },
  { id: "alerts", label: "📲 Alert Router", icon: "" },
  { id: "backtest", label: "📜 Backtester", icon: "" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// ── Default demo data ────────────────────────────────────────────────────────

const DEFAULT_ASSETS: LiveAssetState[] = [
  { id: "1", symbol: "TSLA", name: "Tesla Inc", assetClass: "EQUITY", country: "US", price: 220.45, change: 1.85, volume: "2.8x", rsi: 31.2, sentiment: 0.82, confluenceScore: 94, zone: "$218 - $222 Support" },
  { id: "2", symbol: "NVDA", name: "Nvidia Corp", assetClass: "EQUITY", country: "US", price: 122.10, change: 3.45, volume: "3.1x", rsi: 68.0, sentiment: 0.91, confluenceScore: 88, zone: "$118 - $128 Range" },
  { id: "3", symbol: "AAPL", name: "Apple Inc", assetClass: "EQUITY", country: "US", price: 224.50, change: -0.42, volume: "1.2x", rsi: 44.5, sentiment: 0.65, confluenceScore: 62, zone: "$220 Support" },
  { id: "4", symbol: "BTC-USD", name: "Bitcoin / USD", assetClass: "CRYPTO", country: "GLOBAL", price: 64250.0, change: 2.15, volume: "1.9x", rsi: 58.4, sentiment: 0.74, confluenceScore: 79, zone: "$62,500 Support" },
  { id: "5", symbol: "ETH-USD", name: "Ethereum / USD", assetClass: "CRYPTO", country: "GLOBAL", price: 3480.0, change: 1.10, volume: "1.4x", rsi: 52.1, sentiment: 0.68, confluenceScore: 71, zone: "$3,400 Zone" },
  { id: "6", symbol: "EUR/USD", name: "Euro / US Dollar", assetClass: "FOREX", country: "EU", price: 1.0885, change: -0.12, volume: "0.9x", rsi: 48.2, sentiment: 0.10, confluenceScore: 45, zone: "1.0850 Level" },
  { id: "7", symbol: "GOLD", name: "Gold Spot", assetClass: "COMMODITY", country: "GLOBAL", price: 2415.8, change: 0.78, volume: "1.5x", rsi: 61.0, sentiment: 0.55, confluenceScore: 74, zone: "$2,390 Zone" },
];

const DEFAULT_CLUSTERS: NewsCluster[] = [
  {
    id: "c1",
    masterHeadline: "Tesla Receives European Regulatory Clearance for Full Self-Driving Beta Expansion",
    sentimentScore: 0.82,
    urgency: "BREAKING",
    affectedAssets: ["TSLA"],
    aiSummary: "EU transport safety agency approved Tesla autonomous testing framework across 27 member states.",
    articleCount: 14,
    sourceHeadlines: [
      { outlet: "Reuters", headline: "EU safety board clears Tesla autonomous testing protocol", publishedAt: "5m ago" },
      { outlet: "Bloomberg", headline: "Tesla FSD European clearance opens major expansion market", publishedAt: "7m ago" },
      { outlet: "CNBC", headline: "Tesla shares rise following European regulatory approval", publishedAt: "9m ago" },
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: "c2",
    masterHeadline: "Federal Reserve Signals High Likelihood of Interest Rate Cuts at September Meeting",
    sentimentScore: 0.68,
    urgency: "WATCH",
    affectedAssets: ["BTC-USD", "GOLD", "AAPL"],
    aiSummary: "FOMC minutes indicate broad committee consensus to begin easing monetary policy.",
    articleCount: 31,
    sourceHeadlines: [
      { outlet: "Wall Street Journal", headline: "Fed minutes show officials prepared to cut rates", publishedAt: "22m ago" },
      { outlet: "Financial Times", headline: "Global bond yields fall on Federal Reserve rate cut signals", publishedAt: "25m ago" },
    ],
    createdAt: new Date().toISOString(),
  },
];

const DEFAULT_RULES: AlertRule[] = [
  {
    id: "r1",
    assetSymbol: "TSLA",
    name: "TSLA Confluence Stack",
    isEnabled: true,
    conditions: [
      { type: "PRICE_ZONE", params: { min: 218, max: 222 } },
      { type: "VOLUME_SPIKE", params: { multiplier: 2.5 } },
      { type: "RSI_THRESHOLD", params: { value: 35, operator: "<=" } },
      { type: "NEWS_SENTIMENT", params: { minScore: 0.70, urgencyLevels: ["BREAKING", "WATCH"] } },
    ],
    confluenceOperator: "AND",
    channels: ["TELEGRAM", "WHATSAPP", "EMAIL", "IN_APP"],
    urgencyFilter: ["BREAKING", "WATCH"],
    cooldownMinutes: 60,
  },
];

const DEFAULT_ALERTS: AlertPayload[] = [
  {
    symbol: "TSLA",
    title: "TSLA — Bullish Reversal Confluence Triggered (Score: 94/100)",
    urgency: "BREAKING",
    confluenceScore: 94,
    priceState: "$220.45 (Inside Support Zone $218 - $222)",
    volumeState: "2.8x 20-period Average (Volume Surge Verified)",
    technicalState: "RSI(14) 31.2 (Oversold Signal)",
    newsContext: "Tesla Receives European Regulatory Clearance for FSD Expansion (+0.82 Sentiment)",
    whyItMatters: "Triple confluence of support bounce + oversold RSI + high-impact regulatory approval.",
    historicalPrecedent: "In past 24 months, 10/12 similar setups delivered avg +4.82% 3-day gain (83.3% win rate).",
    watchNext: "Resistance target: $232.00. Invalidation stop below $216.50.",
  },
];

// ── Main Dashboard Component ─────────────────────────────────────────────────

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabId>("radar");
  const [assets, setAssets] = useState<LiveAssetState[]>(DEFAULT_ASSETS);
  const [clusters, setClusters] = useState<NewsCluster[]>(DEFAULT_CLUSTERS);
  const [rules, setRules] = useState<AlertRule[]>(DEFAULT_RULES);
  const [alerts, setAlerts] = useState<AlertPayload[]>(DEFAULT_ALERTS);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleDefaultSymbol, setRuleDefaultSymbol] = useState<string | undefined>();

  // WebSocket connection to backend
  const handleWsMessage = useCallback((event: any) => {
    if (event.event === "tick") {
      setAssets((prev) =>
        prev.map((a) =>
          a.symbol === event.data.assetId
            ? { ...a, price: event.data.price, rsi: event.data.rsi14 ?? a.rsi }
            : a
        )
      );
    } else if (event.event === "cluster:created") {
      setClusters((prev) => [event.data, ...prev]);
    } else if (event.event === "alert:triggered") {
      setAlerts((prev) => [event.data.payload, ...prev]);
    }
  }, []);

  const { isConnected } = useWebSocket(handleWsMessage);

  // Simulate a breaking event
  function handleSimulateEvent() {
    // Update NVDA state
    setAssets((prev) =>
      prev.map((a) =>
        a.symbol === "NVDA"
          ? { ...a, price: 127.40, change: 8.40, volume: "4.6x", rsi: 33.8, sentiment: 0.96, confluenceScore: 98 }
          : a
      )
    );

    // Add new cluster
    const newCluster: NewsCluster = {
      id: `c-${Date.now()}`,
      masterHeadline: "Nvidia Unveils Next-Gen Quantum-AI Processing Architecture with Record Enterprise Orders",
      sentimentScore: 0.96,
      urgency: "BREAKING",
      affectedAssets: ["NVDA", "AAPL", "BTC-USD"],
      aiSummary: "Nvidia announced breakthrough doubling AI inference efficiency with multi-billion dollar pre-orders.",
      articleCount: 22,
      sourceHeadlines: [
        { outlet: "Reuters", headline: "Nvidia unveils next-generation AI chip family", publishedAt: "Just now" },
        { outlet: "Bloomberg", headline: "Nvidia hyperscaler order backlog reaches historic high", publishedAt: "1m ago" },
        { outlet: "Financial Times", headline: "Tech rally accelerates on Nvidia chip benchmark", publishedAt: "2m ago" },
      ],
      createdAt: new Date().toISOString(),
    };
    setClusters((prev) => [newCluster, ...prev]);

    // Add new alert
    const newAlert: AlertPayload = {
      symbol: "NVDA",
      title: "NVDA — Extreme Confluence & Volume Surge (Score: 98/100)",
      urgency: "BREAKING",
      confluenceScore: 98,
      priceState: "$127.40 (Breakout above $125 key level)",
      volumeState: "4.6x 20-period Average (Unusual Institutional Volume)",
      technicalState: "RSI(14) 33.8 (Oversold Bounce)",
      newsContext: "Nvidia Unveils Next-Gen Quantum-AI Architecture (+0.96 Sentiment)",
      whyItMatters: "Immediate convergence of tech breakthrough, volume spike, and technical breakout.",
      historicalPrecedent: "In 6 past instances of >4x volume + >0.90 sentiment on NVDA, 5-day avg return was +9.4%.",
      watchNext: "Resistance zone at $134.00. Invalidation stop at $122.50.",
    };
    setAlerts((prev) => [newAlert, ...prev]);

    // Auto-switch to alerts tab
    setActiveTab("alerts");
  }

  function handleCreateRuleFromWatchlist(symbol: string) {
    setRuleDefaultSymbol(symbol);
    setIsRuleModalOpen(true);
  }

  function handleSaveRule(ruleData: {
    assetSymbol: string;
    name: string;
    conditions: RuleCondition[];
    channels: ChannelType[];
    urgencyFilter: Urgency[];
    cooldownMinutes: number;
  }) {
    const newRule: AlertRule = {
      id: `r-${Date.now()}`,
      ...ruleData,
      isEnabled: true,
      confluenceOperator: "AND",
    };
    setRules((prev) => [newRule, ...prev]);
    setIsRuleModalOpen(false);
  }

  function handleToggleRule(ruleId: string, enabled: boolean) {
    setRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, isEnabled: enabled } : r)));
  }

  function handleDeleteRule(ruleId: string) {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
  }

  return (
    <div className="min-h-screen">
      {/* Ticker Tape */}
      <TickerTape assets={assets} />

      {/* Header */}
      <Header
        isConnected={isConnected}
        activeSignals={rules.filter((r) => r.isEnabled).length}
        onSimulateEvent={handleSimulateEvent}
        onCreateRule={() => { setRuleDefaultSymbol(undefined); setIsRuleModalOpen(true); }}
      />

      {/* Main Viewport */}
      <main className="mx-auto max-w-[1600px] px-6 py-5">
        {/* Tab Navigation */}
        <nav className="mb-5 flex gap-2 overflow-x-auto border-b border-white/[0.07]">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap border-b-2 px-5 py-2.5 text-sm font-semibold transition ${
                activeTab === tab.id
                  ? "border-cyan-400 bg-cyan-500/[0.08] text-cyan-400"
                  : "border-transparent text-slate-500 hover:bg-white/[0.02] hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Tab Content */}
        <div className="fade-in">
          {activeTab === "radar" && (
            <WatchlistTable assets={assets} onCreateRule={handleCreateRuleFromWatchlist} />
          )}

          {activeTab === "clustering" && <ClusterFeed clusters={clusters} />}

          {activeTab === "rules" && (
            <RuleList
              rules={rules}
              onToggle={handleToggleRule}
              onDelete={handleDeleteRule}
              onCreateNew={() => { setRuleDefaultSymbol(undefined); setIsRuleModalOpen(true); }}
            />
          )}

          {activeTab === "alerts" && <AlertFeed alerts={alerts} />}

          {activeTab === "backtest" && <BacktestPanel />}
        </div>
      </main>

      {/* Rule Builder Modal */}
      <RuleBuilderModal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        onSave={handleSaveRule}
        defaultSymbol={ruleDefaultSymbol}
      />
    </div>
  );
}
