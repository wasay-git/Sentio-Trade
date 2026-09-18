// ============================================================================
// SENTIO TRADE — WATCHLIST SELECTOR MODAL COMPONENT
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { formatSymbol } from "@/lib/formatters";

interface WatchlistSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSymbols: string[];
  onSave: (symbols: string[]) => Promise<void>;
  forceSelection?: boolean;
}

export function WatchlistSelectorModal({
  isOpen,
  onClose,
  currentSymbols,
  onSave,
  forceSelection = false,
}: WatchlistSelectorModalProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Autocomplete and Suggestions states
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSymbols, setIsLoadingSymbols] = useState(false);
  const [marketType, setMarketType] = useState<'SPOT' | 'FUTURES'>('SPOT');

  const [customAssets, setCustomAssets] = useState<{ symbol: string; name: string }[]>([]);

  useEffect(() => {
    if (isOpen) {
      setSelected(currentSymbols);

      const seededAssets = currentSymbols.map((sym) => ({
        symbol: sym,
        name: sym.endsWith('_PERP')
          ? `${sym.replace('_PERP', '')} Perpetual Futures`
          : `${sym} Spot Crypto`
      }));
      setCustomAssets(seededAssets);

      // Load valid trading pairs on open
      setIsLoadingSymbols(true);
      api.getCryptoSymbols()
        .then((symbols) => {
          setAvailableSymbols(symbols);
        })
        .catch((err) => {
          console.error("Failed to load crypto symbols:", err);
        })
        .finally(() => {
          setIsLoadingSymbols(false);
        });
    }
  }, [isOpen, currentSymbols]);

  if (!isOpen) return null;

  const toggleSymbol = (symbol: string) => {
    setSelected((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol]
    );
  };

  const handleAddSymbol = (symbol: string) => {
    const isCustom = customAssets.some((a) => a.symbol === symbol);

    if (isCustom) {
      if (!selected.includes(symbol)) {
        setSelected((prev) => [...prev, symbol]);
      }
      return;
    }

    const newAsset = { 
      symbol, 
      name: symbol.endsWith('_PERP')
        ? `${symbol.replace('_PERP', '')} Perpetual Futures`
        : `${symbol} Spot Crypto`
    };
    setCustomAssets((prev) => [...prev, newAsset]);
    setSelected((prev) => [...prev, symbol]);
  };

  const handleAddCustomSymbol = () => {
    let symbol = searchQuery.trim().toUpperCase().replace(/[\/\-_]/g, '');
    if (!symbol) return;

    if (marketType === 'FUTURES' && !symbol.endsWith('_PERP')) {
      symbol = `${symbol}_PERP`;
    }

    // Validate symbol exists in the Binance list
    const validSymbol = availableSymbols.find((s) => s.toUpperCase() === symbol);
    if (!validSymbol) {
      alert(`Symbol "${searchQuery}" is not a valid Binance ${marketType} trading pair.`);
      return;
    }

    handleAddSymbol(validSymbol);
    setSearchQuery("");
    setShowSuggestions(false);
  };

  const handleRemoveAsset = (sym: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomAssets((prev) => prev.filter((a) => a.symbol !== sym));
    setSelected((prev) => prev.filter((s) => s !== sym));
  };

  const handleSave = async () => {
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

  // Filter top 10 matches for suggestions dropdown based on marketType
  const cleanQuery = searchQuery.trim().replace(/[\/\-_]/g, '').toLowerCase();
  const filteredSuggestions = searchQuery.trim()
    ? availableSymbols
        .filter((sym) => {
          const isFut = sym.toUpperCase().endsWith('_PERP');
          const cleanSym = sym.replace(/_PERP/i, '').toLowerCase();
          const matchesSearch = sym.toLowerCase().includes(cleanQuery) || cleanSym.includes(cleanQuery);
          return marketType === 'FUTURES' ? (isFut && matchesSearch) : (!isFut && matchesSearch);
        })
        .slice(0, 10)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-panel w-full max-w-xl border border-white/[0.08] p-6 shadow-2xl animate-scale-in">
        {/* Title */}
        <div className="mb-4">
          <h2 className="text-xl font-bold text-white">
            Configure Your Crypto Intelligence Watchlist
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Search and select any Binance crypto spot pair or perpetual futures contract. Sentio will ingest, cluster, and route triggers dynamically.
          </p>
        </div>

        {/* Market Type Toggle */}
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Select Market Feed Type
          </span>
          <div className="flex gap-2 bg-slate-950/60 p-0.5 border border-white/[0.06] rounded-lg">
            <button
              type="button"
              onClick={() => setMarketType('SPOT')}
              className={`rounded px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition font-mono ${
                marketType === 'SPOT'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Spot Markets
            </button>
            <button
              type="button"
              onClick={() => setMarketType('FUTURES')}
              className={`rounded px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider transition font-mono ${
                marketType === 'FUTURES'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Perpetual Futures
            </button>
          </div>
        </div>

        {/* Custom Ticker Search Input */}
        <div className="mb-5 border-b border-white/[0.07] pb-4">
          <label className="mb-1.5 block text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Search & Add {marketType === 'SPOT' ? 'Spot' : 'Futures'} Symbol
          </label>
          <div className="relative flex gap-2.5">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder={isLoadingSymbols ? "Loading symbols list..." : "Search symbol (e.g. BTCUSDT, SOLUSDT)"}
                disabled={isLoadingSymbols}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 250)}
                className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 text-sm font-semibold placeholder-slate-600 disabled:opacity-50"
              />
              
              {/* Autocomplete Suggestions Box */}
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 z-50 mt-1 max-h-[200px] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#0d1220]/95 backdrop-blur-md p-1.5 shadow-[0_8px_30px_rgb(0,0,0,0.7)]">
                  {filteredSuggestions.map((sym) => {
                    const fmt = formatSymbol(sym);
                    return (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => {
                          handleAddSymbol(sym);
                          setSearchQuery("");
                          setShowSuggestions(false);
                        }}
                        className="w-full rounded-lg px-3 py-2 text-left text-xs font-semibold text-slate-300 hover:bg-indigo-500/20 hover:text-white transition flex items-center justify-between"
                      >
                        <span className="font-bold text-white font-mono">{fmt.pair}</span>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                          fmt.isFutures ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20" : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                        }`}>
                          {fmt.isFutures ? "FUTURES PERP" : "SPOT"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            
            <button
              type="button"
              onClick={handleAddCustomSymbol}
              className="rounded-xl bg-cyan-500/[0.08] border border-cyan-400/30 px-5 py-2.5 text-xs font-bold text-cyan-400 hover:bg-cyan-500/20 transition hover:scale-[1.02]"
            >
              Add Ticker
            </button>
          </div>
        </div>

        <div className="max-h-[250px] overflow-y-auto pr-1">
          {/* Watchlist Tickers List */}
          <div>
            <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-indigo-400">
              Active Watchlist
            </h3>
            {customAssets.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">Your watchlist is empty. Add a symbol using the search bar above.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {customAssets.map((asset) => {
                  const isChecked = selected.includes(asset.symbol);
                  const fmt = formatSymbol(asset.symbol);
                  return (
                    <div
                      key={asset.symbol}
                      onClick={() => toggleSymbol(asset.symbol)}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2.5 text-left cursor-pointer transition ${
                        isChecked
                          ? "border-indigo-500/40 bg-indigo-500/[0.06] text-white"
                          : "border-white/[0.05] bg-white/[0.02] text-slate-400 hover:border-white/10 hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="flex items-center gap-1.5 font-bold truncate text-white">
                          <span>{fmt.pair}</span>
                          {fmt.isFutures && (
                            <span className="rounded bg-cyan-500/10 border border-cyan-500/30 px-1 py-0.5 text-[7px] font-bold text-cyan-400 font-mono tracking-wide">
                              FUTURES
                            </span>
                          )}
                        </div>
                        <div className="text-[0.68rem] text-slate-500 truncate">{asset.name}</div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`h-4 w-4 rounded border flex items-center justify-center text-[0.65rem] ${
                            isChecked
                              ? "border-indigo-500 bg-indigo-500 text-black font-bold"
                              : "border-slate-600"
                          }`}
                        >
                          {isChecked && "✓"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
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
            disabled={isSaving}
            className="rounded-lg bg-gradient-to-r from-cyan-500 to-emerald-500 px-6 py-2 text-xs font-bold text-black transition hover:scale-[1.02] disabled:opacity-50"
          >
            {isSaving ? "Saving Watchlist..." : "Save Selection"}
          </button>
        </div>
      </div>
    </div>
  );
}
