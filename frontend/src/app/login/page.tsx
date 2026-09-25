// ============================================================================
// SENTIO TRADE — DEDICATED AUTHENTICATION WORKSTATION PAGE
// Full-page login & registration environment (no popup modal card)
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";

  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If user already logged in, redirect straight to dashboard
    const stored = localStorage.getItem("sentio_user");
    if (stored) {
      router.push("/dashboard");
    }
  }, [router]);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? `${API_BASE}/auth/login` : `${API_BASE}/auth/register`;
      const bodyPayload = mode === "login"
        ? { email, password }
        : { email, password, fullName };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.message || "Authentication failed");
      }

      if (data.token) {
        localStorage.setItem("sentio_token", data.token);
      }
      if (data.user) {
        localStorage.setItem("sentio_user", JSON.stringify(data.user));
      }

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E1012] text-[#E6EDF3] flex flex-col justify-between selection:bg-[#D4A373]/20 selection:text-[#D4A373]">
      {/* ── Top Brand Bar ────────────────────────────────────────────────────── */}
      <header className="h-[54px] border-b border-[#24292E] bg-[#14171A] px-6 flex items-center justify-between select-none">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition">
          <Logo className="h-7 w-7" />
          <div className="flex flex-col">
            <span className="text-sm font-bold text-[#E6EDF3] tracking-tight leading-none">
              Sentio Trade
            </span>
            <span className="text-[9px] font-mono text-[#646E78] uppercase tracking-wider mt-0.5">
              Workstation Access
            </span>
          </div>
        </Link>
        <Link
          href="/"
          className="text-xs font-mono text-[#8B949E] hover:text-[#E6EDF3] transition"
        >
          Back to Terminal Overview
        </Link>
      </header>

      {/* ── Main Split View ──────────────────────────────────────────────────── */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-[#24292E] bg-[#14171A] shadow-2xl overflow-hidden">
          {/* Left Column: Workstation Context & Proof (5 cols) */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#24292E] bg-[#0E1012] p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <div>
                <span className="text-[10px] font-mono text-[#D4A373] uppercase tracking-widest font-semibold">
                  Professional Confluence Terminal
                </span>
                <h2 className="text-2xl font-bold text-[#E6EDF3] mt-2 tracking-tight">
                  Discipline in Market Execution
                </h2>
                <p className="text-xs text-[#8B949E] mt-3 leading-relaxed">
                  Monitor multi-timeframe trading rules 24/7 without screen fatigue. Receive causal triggers on WhatsApp and log trades in a structured review logbook.
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#24292E] text-xs font-mono">
                <div className="flex items-start gap-2.5">
                  <span className="text-[#2EA043] font-bold">✓</span>
                  <span className="text-[#8B949E]">
                    <strong className="text-[#E6EDF3]">Real-Time Streaming:</strong> Sub-millisecond Binance WebSocket order flow.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="text-[#2EA043] font-bold">✓</span>
                  <span className="text-[#8B949E]">
                    <strong className="text-[#E6EDF3]">Boolean Confluence:</strong> Combine RSI, Volume Surge, Bollinger Bands & EMAs.
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <span className="text-[#2EA043] font-bold">✓</span>
                  <span className="text-[#8B949E]">
                    <strong className="text-[#E6EDF3]">Non-Custodial:</strong> Zero private key or fund access. 100% control remains yours.
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#24292E] text-[11px] font-mono text-[#646E78]">
              “Trade your setup, not your emotions.”
            </div>
          </div>

          {/* Right Column: Authentication Form (7 cols) */}
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
            {/* Mode Switcher Tabs */}
            <div className="flex border-b border-[#24292E] mb-6">
              <button
                type="button"
                onClick={() => { setMode("login"); setError(""); }}
                className={`flex-1 pb-3 text-xs font-mono font-bold uppercase tracking-wider transition border-b-2 -mb-[1px] ${
                  mode === "login"
                    ? "border-[#D4A373] text-[#E6EDF3]"
                    : "border-transparent text-[#646E78] hover:text-[#8B949E]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode("signup"); setError(""); }}
                className={`flex-1 pb-3 text-xs font-mono font-bold uppercase tracking-wider transition border-b-2 -mb-[1px] ${
                  mode === "signup"
                    ? "border-[#D4A373] text-[#E6EDF3]"
                    : "border-transparent text-[#646E78] hover:text-[#8B949E]"
                }`}
              >
                Create Account
              </button>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-5 rounded border border-[#DA3633]/30 bg-[#DA3633]/10 p-3 text-xs text-[#DA3633] font-mono">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="text-[10px] font-mono uppercase text-[#646E78] block mb-1">
                    Trader Name / Alias
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Trader"
                    className="w-full h-9 rounded border border-[#24292E] bg-[#0E1012] px-3 text-xs text-[#E6EDF3] placeholder-[#646E78] focus:border-[#D4A373] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="text-[10px] font-mono uppercase text-[#646E78] block mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@tradingdesk.com"
                  className="w-full h-9 rounded border border-[#24292E] bg-[#0E1012] px-3 text-xs text-[#E6EDF3] placeholder-[#646E78] focus:border-[#D4A373] focus:outline-none font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-mono uppercase text-[#646E78]">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[10px] font-mono text-[#8B949E] hover:text-[#E6EDF3]"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full h-9 rounded border border-[#24292E] bg-[#0E1012] px-3 text-xs text-[#E6EDF3] placeholder-[#646E78] focus:border-[#D4A373] focus:outline-none font-mono"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 rounded bg-[#D4A373] text-xs font-bold font-mono text-[#0E1012] hover:bg-[#E5B282] transition shadow-sm disabled:opacity-50"
                >
                  {loading
                    ? "Authenticating..."
                    : mode === "login"
                    ? "Enter Workstation"
                    : "Create Free Observer Account"}
                </button>
              </div>

              <div className="text-center pt-2 text-[11px] text-[#646E78]">
                {mode === "login" ? (
                  <span>
                    New to Sentio?{" "}
                    <button
                      type="button"
                      onClick={() => { setMode("signup"); setError(""); }}
                      className="text-[#D4A373] hover:underline font-semibold"
                    >
                      Create an account
                    </button>
                  </span>
                ) : (
                  <span>
                    Already registered?{" "}
                    <button
                      type="button"
                      onClick={() => { setMode("login"); setError(""); }}
                      className="text-[#D4A373] hover:underline font-semibold"
                    >
                      Sign in
                    </button>
                  </span>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="h-10 border-t border-[#24292E] bg-[#14171A] px-6 flex items-center justify-between text-[10px] font-mono text-[#646E78] select-none">
        <span>Sentio Trade // Non-Custodial Intelligence</span>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-[#8B949E]">Terms</Link>
          <Link href="/privacy" className="hover:text-[#8B949E]">Privacy</Link>
          <Link href="/review" className="hover:text-[#8B949E]">Leave Review</Link>
        </div>
      </footer>
    </div>
  );
}
