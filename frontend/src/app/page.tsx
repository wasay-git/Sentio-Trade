// ============================================================================
// SENTIO TRADE — MAIN DASHBOARD PAGE
// ============================================================================

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { TickerTape } from "@/components/layout/TickerTape";
import { WatchlistTable } from "@/components/watchlist/WatchlistTable";
import { WatchlistSelectorModal } from "@/components/watchlist/WatchlistSelectorModal";
import { ClusterFeed } from "@/components/clustering/ClusterFeed";
import { RuleList } from "@/components/rules/RuleList";
import { RuleBuilderModal } from "@/components/rules/RuleBuilderModal";
import { AlertFeed } from "@/components/alerts/AlertFeed";
import { BacktestPanel } from "@/components/backtest/BacktestPanel";
import { SettingsPanel } from "@/components/settings/SettingsPanel";
import { AuthModal } from "@/components/auth/AuthModal";
import { useWebSocket } from "@/lib/useWebSocket";
import { api } from "@/lib/api";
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
  { id: "radar", label: "Market Radar" },
  { id: "clustering", label: "News Feed" },
  { id: "rules", label: "Rule Manager" },
  { id: "alerts", label: "Alert Inbox" },
  { id: "backtest", label: "Historical Backtest" },
  { id: "settings", label: "Settings" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// ── Default demo data ────────────────────────────────────────────────────────

const DEFAULT_ASSETS: LiveAssetState[] = [
  { id: "1", symbol: "TSLA", name: "Tesla Inc", assetClass: "EQUITY", country: "US", price: 220.45, change: 1.85, volume: "1.0x", rsi: 48.0, sentiment: 0.50, confluenceScore: 50, zone: "$218 - $222 Support" },
  { id: "2", symbol: "NVDA", name: "Nvidia Corp", assetClass: "EQUITY", country: "US", price: 122.10, change: 0.45, volume: "1.0x", rsi: 52.0, sentiment: 0.50, confluenceScore: 50, zone: "$118 - $128 Range" },
  { id: "3", symbol: "AAPL", name: "Apple Inc", assetClass: "EQUITY", country: "US", price: 224.50, change: -0.42, volume: "1.0x", rsi: 44.5, sentiment: 0.50, confluenceScore: 50, zone: "$220 Support" },
  { id: "4", symbol: "MSFT", name: "Microsoft Corp", assetClass: "EQUITY", country: "US", price: 420.30, change: 0.67, volume: "1.0x", rsi: 55.0, sentiment: 0.50, confluenceScore: 50, zone: "$415 Support" },
  { id: "5", symbol: "AMZN", name: "Amazon.com Inc", assetClass: "EQUITY", country: "US", price: 185.70, change: 0.33, volume: "1.0x", rsi: 51.0, sentiment: 0.50, confluenceScore: 50, zone: "$182 Support" },
  { id: "6", symbol: "FFC", name: "Fauji Fertilizer Co", assetClass: "EQUITY", country: "PK", price: 168.20, change: 1.15, volume: "1.0x", rsi: 55.0, sentiment: 0.50, confluenceScore: 50, zone: "Rs. 165 Support" },
  { id: "7", symbol: "ENGRO", name: "Engro Corporation", assetClass: "EQUITY", country: "PK", price: 345.50, change: 0.85, volume: "1.0x", rsi: 49.0, sentiment: 0.50, confluenceScore: 50, zone: "Rs. 340 Support" },
  { id: "8", symbol: "SYS", name: "Systems Limited", assetClass: "EQUITY", country: "PK", price: 388.90, change: -1.20, volume: "1.0x", rsi: 38.5, sentiment: 0.50, confluenceScore: 50, zone: "Rs. 380 Support" },
  { id: "9", symbol: "HUBC", name: "Hub Power Company", assetClass: "EQUITY", country: "PK", price: 124.60, change: 0.15, volume: "1.0x", rsi: 51.5, sentiment: 0.50, confluenceScore: 50, zone: "Rs. 122 Support" },
  { id: "10", symbol: "LUCK", name: "Lucky Cement", assetClass: "EQUITY", country: "PK", price: 785.40, change: 1.45, volume: "1.0x", rsi: 58.0, sentiment: 0.50, confluenceScore: 50, zone: "Rs. 770 Support" },
  { id: "11", symbol: "USOIL", name: "Crude Oil WTI", assetClass: "COMMODITY", country: "US", price: 78.30, change: -0.22, volume: "1.0x", rsi: 46.0, sentiment: 0.50, confluenceScore: 50, zone: "$76 Support" },
  { id: "12", symbol: "UKOIL", name: "Crude Oil Brent", assetClass: "COMMODITY", country: "UK", price: 82.50, change: 0.10, volume: "1.0x", rsi: 48.0, sentiment: 0.50, confluenceScore: 50, zone: "$80 Support" },
  { id: "13", symbol: "GOLD", name: "Gold Spot", assetClass: "COMMODITY", country: "GLOBAL", price: 2415.80, change: 0.78, volume: "1.0x", rsi: 55.0, sentiment: 0.50, confluenceScore: 50, zone: "$2,390 Zone" },
  { id: "14", symbol: "SILVER", name: "Silver Spot", assetClass: "COMMODITY", country: "GLOBAL", price: 29.20, change: 0.45, volume: "1.0x", rsi: 52.0, sentiment: 0.50, confluenceScore: 50, zone: "$28 Support" },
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

// ── Helper: compute dynamic confluence score and volume label ─────────────

function computeConfluence(
  rsi: number,
  sentiment: number,
  volumeSurge: number,
): number {
  let score = 0;
  // RSI oversold/overbought contributes up to 30
  if (rsi <= 30) score += 30;
  else if (rsi <= 40) score += 20;
  else if (rsi >= 70) score += 25;
  else score += 5;
  // Sentiment contributes up to 30
  if (sentiment > 0.8) score += 30;
  else if (sentiment > 0.6) score += 20;
  else if (sentiment < 0.3) score += 25;
  else score += 5;
  // Volume contributes up to 40
  if (volumeSurge >= 4) score += 40;
  else if (volumeSurge >= 2.5) score += 30;
  else if (volumeSurge >= 1.5) score += 15;
  else score += 5;
  return Math.min(100, score);
}

// ── Main Dashboard Component ─────────────────────────────────────────────────

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabId>("radar");
  const [assets, setAssets] = useState<LiveAssetState[]>(DEFAULT_ASSETS);
  const [clusters, setClusters] = useState<NewsCluster[]>([]);
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [alerts, setAlerts] = useState<AlertPayload[]>([]);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleDefaultSymbol, setRuleDefaultSymbol] = useState<string | undefined>();
  const [user, setUser] = useState<any>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [watchlistSymbols, setWatchlistSymbols] = useState<string[]>([]);
  const [isWatchlistModalOpen, setIsWatchlistModalOpen] = useState(false);
  const [preferences, setPreferences] = useState<any>(null);

  const loadUserData = useCallback(async () => {
    try {
      const storedUser = localStorage.getItem("sentio_user");
      if (storedUser) {
        const u = JSON.parse(storedUser);
        setUser(u);

        // Reset symbols to avoid leakage from previous guest session
        setWatchlistSymbols([]);

        // Fetch user's custom watchlist from database
        const dbWatchlists = await api.getWatchlist(u.id);
        if (dbWatchlists && dbWatchlists.length > 0 && dbWatchlists[0].items?.length > 0) {
          const symbols = dbWatchlists[0].items.map((i: any) => i.symbol);
          setWatchlistSymbols(symbols);
          
          setAssets((prev) => {
            const currentSymbols = prev.map((a) => a.symbol);
            const missing = symbols.filter((sym: string) => !currentSymbols.includes(sym));
            if (missing.length === 0) return prev;
            
            const newPlaceholders = missing.map((sym: string, index: number) => ({
              id: `w-${Date.now()}-${index}`,
              symbol: sym,
              name: `Spot Crypto (${sym})`,
              assetClass: "CRYPTO" as any,
              country: "GLOBAL",
              price: 0,
              change: 0,
              volume: "1.0x",
              rsi: 50.0,
              sentiment: 0.50,
              confluenceScore: 50,
              zone: "Analyzing Support/Resistance...",
            }));
            return [...prev, ...newPlaceholders];
          });
        } else {
          // Trigger first-time watchlist onboarding selector
          setIsWatchlistModalOpen(true);
        }

        // Fetch custom rules from backend database
        const dbRules = await api.getRules(u.id);
        if (dbRules) {
          const formattedRules: AlertRule[] = dbRules.map((r: any) => ({
            id: r.id,
            assetSymbol: r.asset_symbol,
            name: r.name,
            isEnabled: r.is_enabled,
            conditions: r.conditions,
            confluenceOperator: r.confluence_operator,
            channels: r.channels,
            urgencyFilter: r.urgency_filter,
            cooldownMinutes: r.cooldown_minutes,
          }));
          setRules(formattedRules);
        }

        // Fetch triggered alert history from backend database
        const dbAlerts = await api.getAlerts(u.id);
        if (dbAlerts && dbAlerts.length > 0) {
          const formattedAlerts: AlertPayload[] = dbAlerts.map((a: any) => ({
            symbol: a.asset_symbol,
            title: a.alert_title,
            urgency: a.urgency,
            confluenceScore: a.confluence_score,
            priceState: `$${parseFloat(a.trigger_price).toFixed(2)}`,
            volumeState: a.trigger_volume ? `${parseFloat(a.trigger_volume).toFixed(1)}x` : "N/A",
            technicalState: a.trigger_rsi ? `RSI(14) ${parseFloat(a.trigger_rsi).toFixed(1)}` : "N/A",
            newsContext: a.news_headline || null,
            whyItMatters: a.alert_body || "Triggered confluence setup.",
            historicalPrecedent: null,
            watchNext: "Monitor setup.",
          }));
          setAlerts(formattedAlerts);
        }

        // Fetch notification preferences from database
        try {
          const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
          const res = await fetch(`${API_BASE}/preferences`, {
            headers: {
              "Authorization": `Bearer ${localStorage.getItem("sentio_token")}`,
            }
          });
          if (res.ok) {
            const body = await res.json();
            if (body.data) {
              const data = body.data;
              const mapped = {
                telegramEnabled: data.telegram_enabled ?? data.telegramEnabled ?? false,
                telegramChatId: data.telegram_chat_id ?? data.telegramChatId ?? "",
                whatsappEnabled: data.whatsapp_enabled ?? data.whatsappEnabled ?? false,
                whatsappNumber: data.whatsapp_number ?? data.whatsappNumber ?? "",
                emailEnabled: data.email_enabled ?? data.emailEnabled ?? true,
                emailAddress: data.email_address ?? data.emailAddress ?? "",
                discordEnabled: data.discord_enabled ?? data.discordEnabled ?? false,
                discordWebhook: data.discord_webhook_url ?? data.discordWebhookUrl ?? "",
                pushEnabled: data.push_enabled ?? data.pushEnabled ?? true,
                urgencyFilter: data.urgency_filter ?? data.urgencyFilter ?? ["BREAKING", "WATCH"],
                alertStrictness: data.alert_strictness ?? data.alertStrictness ?? 70,
              };
              setPreferences(mapped);
            }
          }
        } catch (prefsErr) {
          console.error("[Preferences] Load failed:", prefsErr);
        }
      } else {
        setUser(null);
        setRules(DEFAULT_RULES);
        setAlerts(DEFAULT_ALERTS);
        setPreferences(null);

        // Automatically prompt for Sign In / Sign Up on first load
        setIsAuthOpen(true);

        // Fallback for guest mode (local storage)
        const local = localStorage.getItem("sentio_watchlist");
        const symbols = local ? JSON.parse(local) : ["BTCUSDT", "ETHUSDT", "SOLUSDT"];
        setWatchlistSymbols(symbols);
        
        setAssets((prev) => {
          const currentSymbols = prev.map((a) => a.symbol);
          const missing = symbols.filter((sym: string) => !currentSymbols.includes(sym));
          if (missing.length === 0) return prev;
          
          const newPlaceholders = missing.map((sym: string, index: number) => ({
            id: `w-${Date.now()}-${index}`,
            symbol: sym,
            name: `Spot Crypto (${sym})`,
            assetClass: "CRYPTO" as any,
            country: "GLOBAL",
            price: 0,
            change: 0,
            volume: "1.0x",
            rsi: 50.0,
            sentiment: 0.5,
            confluenceScore: 50,
            zone: "Analyzing Support/Resistance...",
          }));
          return [...prev, ...newPlaceholders];
        });
      }
    } catch (err) {
      console.error("[Auth] Failed to sync data:", err);
    }
  }, []);

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  // Track previous prices for change % calculation
  const basePrices = useRef<Map<string, number>>(
    new Map(DEFAULT_ASSETS.map((a) => [a.symbol, a.price]))
  );
  // Track volume surge per asset
  const volumeSurge = useRef<Map<string, number>>(new Map());

  // WebSocket connection to backend — processes ticks and clusters in real-time
  const handleWsMessage = useCallback((event: any) => {
    if (event.event === "tick") {
      const tick = event.data;
      const symbol: string = tick.assetId;
      const base = basePrices.current.get(symbol);
      const change = base ? ((tick.price - base) / base) * 100 : 0;

      // Track volume surge
      const surge = tick.smaVolume20 && tick.smaVolume20 > 0
        ? tick.volume / tick.smaVolume20
        : volumeSurge.current.get(symbol) || 1;
      volumeSurge.current.set(symbol, surge);

      setAssets((prev) =>
        prev.map((a) => {
          if (a.symbol !== symbol) return a;
          const newRsi = tick.rsi14 ?? a.rsi;
          const newSentiment = a.sentiment; // updated by cluster events
          const newConfluence = computeConfluence(newRsi, newSentiment, surge);
          return {
            ...a,
            price: tick.price,
            change: parseFloat(change.toFixed(2)),
            volume: `${surge.toFixed(1)}x`,
            rsi: newRsi,
            confluenceScore: newConfluence,
            buyerSellerControl: tick.buyerSellerControl,
            timeframes: tick.timeframes,
          };
        })
      );
    } else if (event.event === "cluster:created") {
      const cluster = event.data;
      setClusters((prev) => [cluster, ...prev].slice(0, 50));
      // Update sentiment for affected assets
      setAssets((prev) =>
        prev.map((a) => {
          if (cluster.affectedAssets?.includes(a.symbol)) {
            const surge = volumeSurge.current.get(a.symbol) || 1;
            const newConfluence = computeConfluence(a.rsi, cluster.sentimentScore, surge);
            return { ...a, sentiment: cluster.sentimentScore, confluenceScore: newConfluence };
          }
          return a;
        })
      );
    } else if (event.event === "cluster:updated") {
      setClusters((prev) =>
        prev.map((c) => (c.id === event.data.id ? event.data : c))
      );
    } else if (event.event === "alert:triggered") {
      setAlerts((prev) => [event.data.payload, ...prev]);
    } else if (event.event === "snapshot") {
      // Initial snapshot of active clusters from backend
      if (event.data?.activeClusters?.length) {
        setClusters(event.data.activeClusters);
      }
    }
  }, []);

  const { isConnected } = useWebSocket(user?.id || null, handleWsMessage);

  // Simulate Event — call backend POST /api/simulate
  async function handleSimulateEvent() {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"}/simulate`,
        { method: "POST", headers: { "Content-Type": "application/json" } }
      );
      const body = await res.json();
      console.log("[Simulate]", body.message);
      // Clusters will arrive via WebSocket — switch to clustering tab to watch
      setActiveTab("clustering");
    } catch (err) {
      console.error("[Simulate] Failed:", err);
    }
  }

  function handleCreateRuleFromWatchlist(symbol: string) {
    setRuleDefaultSymbol(symbol);
    setIsRuleModalOpen(true);
  }

  async function handleSaveRule(ruleData: {
    assetSymbol: string;
    name: string;
    conditions: RuleCondition[];
    channels: ChannelType[];
    urgencyFilter: Urgency[];
    cooldownMinutes: number;
    confluenceOperator: "AND" | "OR";
  }) {
    if (user) {
      try {
        const payload = {
          ...ruleData,
          userId: user.id,
        };
        const dbRule = await api.createRule(payload);
        const formatted: AlertRule = {
          id: dbRule.id,
          assetSymbol: dbRule.asset_symbol,
          name: dbRule.name,
          isEnabled: dbRule.is_enabled,
          conditions: dbRule.conditions,
          confluenceOperator: dbRule.confluence_operator,
          channels: dbRule.channels,
          urgencyFilter: dbRule.urgency_filter,
          cooldownMinutes: dbRule.cooldown_minutes,
        };
        setRules((prev) => [formatted, ...prev]);
      } catch (err) {
        console.error("[Rules] Save failed:", err);
      }
    } else {
      const newRule: AlertRule = {
        id: `r-${Date.now()}`,
        ...ruleData,
        isEnabled: true,
      };
      setRules((prev) => [newRule, ...prev]);
    }
    setIsRuleModalOpen(false);
  }

  async function handleToggleRule(ruleId: string, enabled: boolean) {
    setRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, isEnabled: enabled } : r)));
    if (user && !ruleId.startsWith("r-")) {
      try {
        await api.toggleRule(ruleId, enabled);
      } catch (err) {
        console.error("[Rules] Toggle failed:", err);
      }
    }
  }

  async function handleDeleteRule(ruleId: string) {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
    if (user && !ruleId.startsWith("r-")) {
      try {
        await api.deleteRule(ruleId);
      } catch (err) {
        console.error("[Rules] Delete failed:", err);
      }
    }
  }

  async function handleSavePreferences(prefs: any) {
    console.log("[Settings] Preferences saved:", prefs);
    setPreferences(prefs);
    if (user) {
      try {
        const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
        await fetch(`${API_BASE}/preferences`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${localStorage.getItem("sentio_token")}`,
          },
          body: JSON.stringify({
            ...prefs,
            userId: user.id,
          }),
        });
      } catch (err) {
        console.error("[Settings] Sync failed:", err);
      }
    }
  }

  const handleSaveWatchlist = async (symbols: string[]) => {
    setWatchlistSymbols(symbols);
    localStorage.setItem("sentio_watchlist", JSON.stringify(symbols));

    setAssets((prev) => {
      const currentSymbols = prev.map((a) => a.symbol);
      const missing = symbols.filter((sym: string) => !currentSymbols.includes(sym));
      
      const newPlaceholders = missing.map((sym: string, index: number) => ({
        id: `w-${Date.now()}-${index}`,
        symbol: sym,
        name: `Spot Crypto (${sym})`,
        assetClass: "CRYPTO" as any,
        country: "GLOBAL",
        price: 0,
        change: 0,
        volume: "1.0x",
        rsi: 50.0,
        sentiment: 0.5,
        confluenceScore: 50,
        zone: "Analyzing Support/Resistance...",
      }));
      
      const kept = prev.filter((a) => symbols.includes(a.symbol));
      return [...kept, ...newPlaceholders];
    });

    if (user) {
      try {
        await api.syncWatchlist(symbols, user.id);
      } catch (err) {
        console.error("[Watchlist] Sync failed:", err);
      }
    }
  };

  const filteredAssets = assets.filter((a) => watchlistSymbols.includes(a.symbol));

  return (
    <div className="min-h-screen">
      {/* Ticker Tape */}
      <TickerTape assets={filteredAssets} />

      {/* Header */}
      <Header
        isConnected={isConnected}
        activeSignals={rules.filter((r) => r.isEnabled).length}
        user={user}
        onAuthClick={() => setIsAuthOpen(true)}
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
        <div className="fade-in" key={activeTab}>
          {activeTab === "radar" && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-end">
                <button
                  onClick={() => setIsWatchlistModalOpen(true)}
                  className="rounded-lg bg-cyan-500/[0.08] border border-cyan-400/30 px-4 py-2 text-xs font-bold text-cyan-400 hover:bg-cyan-500/20 transition hover:scale-[1.01]"
                >
                  Manage Watchlist
                </button>
              </div>
              <WatchlistTable assets={filteredAssets} />
            </div>
          )}

          {activeTab === "clustering" && <ClusterFeed clusters={clusters} />}

          {activeTab === "rules" && (
            <RuleList
              rules={rules}
              onToggle={handleToggleRule}
              onDelete={handleDeleteRule}
              onCreateNew={() => {
                setRuleDefaultSymbol(undefined);
                setIsRuleModalOpen(true);
              }}
            />
          )}

          {activeTab === "alerts" && <AlertFeed alerts={alerts} />}

          {activeTab === "backtest" && <BacktestPanel />}

          {activeTab === "settings" && (
            <SettingsPanel initialPreferences={preferences} onSave={handleSavePreferences} />
          )}
        </div>
      </main>

      {/* Rule Builder Modal */}
      <RuleBuilderModal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        onSave={handleSaveRule}
        defaultSymbol={ruleDefaultSymbol}
        watchlistSymbols={watchlistSymbols}
        existingRuleSymbols={rules.map((r) => r.assetSymbol)}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(token, userObj) => {
          setUser(userObj);
          loadUserData();
        }}
      />

      {/* Watchlist Selector Onboarding Modal */}
      <WatchlistSelectorModal
        isOpen={isWatchlistModalOpen}
        onClose={() => setIsWatchlistModalOpen(false)}
        currentSymbols={watchlistSymbols}
        onSave={handleSaveWatchlist}
        forceSelection={watchlistSymbols.length === 0}
      />
    </div>
  );
}
