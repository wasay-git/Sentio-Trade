// ============================================================================
// SENTIO TRADE — WATCHLIST SELECTOR MODAL COMPONENT
// ============================================================================

"use client";

import { useState, useEffect } from "react";

interface WatchlistSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSymbols: string[];
  onSave: (symbols: string[]) => Promise<void>;
  forceSelection?: boolean;
}

const AVAILABLE_ASSETS = {
  US_EQUITIES: [
    { symbol: "TSLA", name: "Tesla Inc (EV & Energy)" },
    { symbol: "NVDA", name: "Nvidia Corp (AI & Chips)" },
    { symbol: "AAPL", name: "Apple Inc (Consumer Tech)" },
    { symbol: "MSFT", name: "Microsoft Corp (Cloud & AI)" },
    { symbol: "AMZN", name: "Amazon.com Inc (Retail & AWS)" },
  ],
  PK_EQUITIES: [
    { symbol: "FFC", name: "Fauji Fertilizer Co (Agriculture)" },
    { symbol: "ENGRO", name: "Engro Corporation (Conglomerate)" },
    { symbol: "SYS", name: "Systems Limited (IT Services)" },
    { symbol: "HUBC", name: "Hub Power Company (Energy)" },
    { symbol: "LUCK", name: "Lucky Cement (Industrial)" },
  ],
  COMMODITIES: [
    { symbol: "USOIL", name: "Crude Oil WTI" },
    { symbol: "UKOIL", name: "Crude Oil Brent" },
    { symbol: "GOLD", name: "Gold Spot" },
    { symbol: "SILVER", name: "Silver Spot" },
  ],
};

export function WatchlistSelectorModal({
  isOpen,
  onClose,
  currentSymbols,
  onSave,
  forceSelection = false,
}: WatchlistSelectorModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // States for custom ticker addition
  const [customInput, setCustomInput] = useState("");
  const [customRegion, setCustomRegion] = useState<"US" | "PK">("US");
  const [customAssets, setCustomAssets] = useState<{ symbol: string; name: string; region: "US" | "PK" }[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSelected(currentSymbols);

      // Extract custom symbols that are not in default lists
      const defaults = [
        ...AVAILABLE_ASSETS.US_EQUITIES.map((a) => a.symbol),
        ...AVAILABLE_ASSETS.PK_EQUITIES.map((a) => a.symbol),
        ...AVAILABLE_ASSETS.COMMODITIES.map((a) => a.symbol),
      ];

      const customOnes = currentSymbols.filter((sym) => !defaults.includes(sym));
      const seededCustom = customOnes.map((sym) => {
        // Known Pakistani bank / stock codes or fallback
        const isPk = ["OGDC", "PPL", "PSO", "MCB", "KEL", "HBL"].includes(sym) || sym.length > 4;
        return {
          symbol: sym,
          name: `${isPk ? "PSX Stock" : "US Stock"} (${sym})`,
          region: (isPk ? "PK" : "US") as "US" | "PK",
        };
      });

      setCustomAssets(seededCustom);
    }
  }, [isOpen, currentSymbols]);

  if (!isOpen) return null;

  const toggleSymbol = (symbol: string) => {
    setSelected((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol]
    );
  };

  const handleAddCustomSymbol = () => {
    const symbol = customInput.trim().toUpperCase();
    if (!symbol) return;

    const isDefault =
      AVAILABLE_ASSETS.US_EQUITIES.some((a) => a.symbol === symbol) ||
      AVAILABLE_ASSETS.PK_EQUITIES.some((a) => a.symbol === symbol) ||
      AVAILABLE_ASSETS.COMMODITIES.some((a) => a.symbol === symbol);

    const isCustom = customAssets.some((a) => a.symbol === symbol);

    if (isDefault || isCustom) {
      if (!selected.includes(symbol)) {
        setSelected((prev) => [...prev, symbol]);
      }
      setCustomInput("");
      return;
    }

    const name = `${customRegion === "US" ? "US Stock" : "PSX Stock"} (${symbol})`;
    const newAsset = { symbol, name, region: customRegion };

    setCustomAssets((prev) => [...prev, newAsset]);
    setSelected((prev) => [...prev, symbol]);
    setCustomInput("");
  };

  const handleSave = async () => {
    if (selected.length === 0) {
      alert("Please select at least 1 asset to follow!");
      return;
    }
    setIsSaving(true);
    try {
      await onSave(selected);
      onClose();
    } catch (err: any) {
      alert(err.message || "Failed to save watchlist");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-xl border border-white/[0.08] p-6 shadow-2xl animate-scale-in">
        {/* Title */}
        <div className="mb-4">
          <h2 className="text-xl font-bold text-white">
            Configure Your Intelligence Watchlist
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Select the stocks and commodities you track. Sentio will filter all news, ticks, and confluences custom-matched to your selection.
          </p>
        </div>

        {/* Custom Ticker Search Input */}
        <div className="mb-5 border-b border-white/[0.07] pb-4">
          <label className="mb-1.5 block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
            Add Custom Stock / Asset
          </label>
          <div className="flex gap-2.5">
            <input
              type="text"
              placeholder="Enter ticker (e.g. META, OGDC)"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              className="flex-1 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2 text-white outline-none focus:border-indigo-500 text-sm font-semibold placeholder-slate-600"
            />
            <select
              value={customRegion}
              onChange={(e) => setCustomRegion(e.target.value as "US" | "PK")}
              className="rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-3 py-2 text-white outline-none text-xs font-bold"
            >
              <option value="US">US Market</option>
              <option value="PK">PSX Market</option>
            </select>
            <button
              type="button"
              onClick={handleAddCustomSymbol}
              className="rounded-xl bg-cyan-500/[0.08] border border-cyan-400/30 px-4 py-2 text-xs font-bold text-cyan-400 hover:bg-cyan-500/20 transition hover:scale-[1.02]"
            >
              Add Ticker
            </button>
          </div>
        </div>

        <div className="max-h-[250px] overflow-y-auto pr-1">
          {/* Custom Added Assets */}
          {customAssets.length > 0 && (
            <div className="mb-5">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-400">
                Custom Added Assets
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {customAssets.map((asset) => {
                  const isChecked = selected.includes(asset.symbol);
                  return (
                    <button
                      key={asset.symbol}
                      onClick={() => toggleSymbol(asset.symbol)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition ${
                        isChecked
                          ? "border-indigo-500/40 bg-indigo-500/[0.06] text-white"
                          : "border-white/[0.05] bg-white/[0.02] text-slate-400 hover:border-white/10 hover:bg-white/[0.04]"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold">{asset.symbol}</div>
                        <div className="text-[0.68rem] text-slate-500">{asset.name}</div>
                      </div>
                      <div
                        className={`h-4 w-4 rounded border flex items-center justify-center text-[0.65rem] ${
                          isChecked
                            ? "border-indigo-500 bg-indigo-500 text-black font-bold"
                            : "border-slate-600"
                        }`}
                      >
                        {isChecked && "✓"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* US Equities */}
          <div className="mb-5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
              US Equities (Nasdaq)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AVAILABLE_ASSETS.US_EQUITIES.map((asset) => {
                const isChecked = selected.includes(asset.symbol);
                return (
                  <button
                    key={asset.symbol}
                    onClick={() => toggleSymbol(asset.symbol)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition ${
                      isChecked
                        ? "border-cyan-500/40 bg-cyan-500/[0.06] text-white"
                        : "border-white/[0.05] bg-white/[0.02] text-slate-400 hover:border-white/10 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold">{asset.symbol}</div>
                      <div className="text-[0.68rem] text-slate-500">{asset.name}</div>
                    </div>
                    <div
                      className={`h-4 w-4 rounded border flex items-center justify-center text-[0.65rem] ${
                        isChecked
                          ? "border-cyan-500 bg-cyan-500 text-black font-bold"
                          : "border-slate-600"
                      }`}
                    >
                      {isChecked && "✓"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pakistan Equities */}
          <div className="mb-5">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-emerald-400">
              Pakistan Equities (PSX)
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AVAILABLE_ASSETS.PK_EQUITIES.map((asset) => {
                const isChecked = selected.includes(asset.symbol);
                return (
                  <button
                    key={asset.symbol}
                    onClick={() => toggleSymbol(asset.symbol)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition ${
                      isChecked
                        ? "border-emerald-500/40 bg-emerald-500/[0.06] text-white"
                        : "border-white/[0.05] bg-white/[0.02] text-slate-400 hover:border-white/10 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold">{asset.symbol}</div>
                      <div className="text-[0.68rem] text-slate-500">{asset.name}</div>
                    </div>
                    <div
                      className={`h-4 w-4 rounded border flex items-center justify-center text-[0.65rem] ${
                        isChecked
                          ? "border-emerald-500 bg-emerald-500 text-black font-bold"
                          : "border-slate-600"
                      }`}
                    >
                      {isChecked && "✓"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Commodities */}
          <div className="mb-4">
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-amber-400">
              Commodities & Metals
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AVAILABLE_ASSETS.COMMODITIES.map((asset) => {
                const isChecked = selected.includes(asset.symbol);
                return (
                  <button
                    key={asset.symbol}
                    onClick={() => toggleSymbol(asset.symbol)}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left transition ${
                      isChecked
                        ? "border-amber-500/40 bg-amber-500/[0.06] text-white"
                        : "border-white/[0.05] bg-white/[0.02] text-slate-400 hover:border-white/10 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold">{asset.symbol}</div>
                      <div className="text-[0.68rem] text-slate-500">{asset.name}</div>
                    </div>
                    <div
                      className={`h-4 w-4 rounded border flex items-center justify-center text-[0.65rem] ${
                        isChecked
                          ? "border-amber-500 bg-amber-500 text-black font-bold"
                          : "border-slate-600"
                      }`}
                    >
                      {isChecked && "✓"}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-end gap-3 border-t border-white/[0.07] pt-4">
          {!forceSelection && (
            <button
              onClick={onClose}
              disabled={isSaving}
              className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-white/[0.03] hover:text-white"
            >
              Cancel
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={isSaving || selected.length === 0}
            className="rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 px-6 py-2 text-xs font-bold text-black transition hover:scale-[1.02] disabled:opacity-50"
          >
            {isSaving ? "Saving Watchlist..." : "Save Selection"}
          </button>
        </div>
      </div>
    </div>
  );
}
