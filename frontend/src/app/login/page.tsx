// ============================================================================
// SENTIO TRADE — DEDICATED LOGIN PAGE
// Full-page authentication experience in Midnight Slate & Indigo theme (No Footer)
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("sentio_user");
    if (stored) {
      router.push("/dashboard");
    }
  }, [router]);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

  function validatePassword(pass: string): boolean {
    const hasUpper = /[A-Z]/.test(pass);
    const hasLower = /[a-z]/.test(pass);
    const hasNumber = /[0-9]/.test(pass);
    const isLongEnough = pass.length >= 8;
    return hasUpper && hasLower && hasNumber && isLongEnough;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (mode === "signup" && !validatePassword(password)) {
      setError(
        "Password must be at least 8 characters long and contain uppercase letters, lowercase letters, and numbers."
      );
      return;
    }

    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? `${API_BASE}/auth/login` : `${API_BASE}/auth/register`;
      const bodyPayload =
        mode === "login" ? { email, password } : { email, password, fullName };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || body.error || "Authentication failed");
      }

      const token = body.data?.token || body.token;
      const user = body.data?.user || body.user;

      if (token) localStorage.setItem("sentio_token", token);
      if (user) localStorage.setItem("sentio_user", JSON.stringify(user));

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#030712] text-[#cbd5e1] font-sans antialiased overflow-x-hidden selection:bg-indigo-500/30 selection:text-indigo-400 flex flex-col">
      {/* Ambient Subtle Indigo Glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#030712]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition">
            <Logo className="h-9 w-9" />
            <div>
              <span className="text-md font-black text-white leading-none block">
                Sentio Trade
              </span>
              <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-widest font-mono mt-0.5 block">
                Confluence Engine
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="text-xs font-mono text-slate-400 hover:text-white transition flex items-center gap-1.5"
          >
            <span>←</span> Back to Home
          </Link>
        </div>
      </header>

      {/* Full-Page Content Layout */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Workstation Context & Feature Proof (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[9px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
                Trading Workstation Access
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-4 tracking-tight leading-tight">
                Trade your setup, not your emotions.
              </h1>
              <p className="text-xs sm:text-sm text-slate-400 mt-3 leading-relaxed font-sans">
                Build Boolean confluence rules across multiple timeframes. Get sub-second alerts on WhatsApp and audit disciplined execution in your dedicated logbook.
              </p>
            </div>

            <div className="space-y-3.5 pt-4 border-t border-slate-800/80 text-xs font-sans">
              <div className="flex items-start gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 font-bold text-xs">
                  ✓
                </span>
                <span className="text-slate-300">
                  <strong className="text-white">Multi-Timeframe Confluence:</strong> Combine RSI, Volume Surge, Bollinger Bands, and Moving Averages into logical triggers.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 font-bold text-xs">
                  ✓
                </span>
                <span className="text-slate-300">
                  <strong className="text-white">Sub-Second WebSocket Delivery:</strong> Direct streaming feeds from Binance Spot and Futures endpoints.
                </span>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 font-bold text-xs">
                  ✓
                </span>
                <span className="text-slate-300">
                  <strong className="text-white">100% Non-Custodial:</strong> We never ask for API keys, trading permissions, or custody of your funds.
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-900/30 p-4 text-[11px] font-mono text-slate-400">
              <span className="text-indigo-400 font-bold">Observer Tier:</span> Free forever to explore indicators, build rules, and run live market confluence.
            </div>
          </div>

          {/* Right Column: Authentication Form Container (7 cols) */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-7 sm:p-10 shadow-2xl backdrop-blur">
              
              {/* Mode Switcher Tabs */}
              <div className="flex border-b border-slate-800/80 mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`flex-1 pb-3 text-xs font-mono font-bold uppercase tracking-wider transition border-b-2 -mb-[1px] ${
                    mode === "login"
                      ? "border-indigo-500 text-white"
                      : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                  className={`flex-1 pb-3 text-xs font-mono font-bold uppercase tracking-wider transition border-b-2 -mb-[1px] ${
                    mode === "signup"
                      ? "border-indigo-500 text-white"
                      : "border-transparent text-slate-500 hover:text-slate-300"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {/* Title & Subtitle */}
              <div className="mb-6">
                <h2 className="text-lg font-bold text-white tracking-tight">
                  {mode === "login" ? "Welcome Back to Sentio" : "Create Observer Account"}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {mode === "login"
                    ? "Enter your credentials to access your trading workstation."
                    : "Create your account to start configuring confluence alert rules."}
                </p>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-400 font-medium font-sans">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "signup" && (
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1.5">
                      Full Name / Trader Alias
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="w-full rounded-xl border border-slate-700/80 bg-[#030712] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                    />
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="trader@domain.com"
                    className="w-full rounded-xl border border-slate-700/80 bg-[#030712] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition font-mono"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[10px] font-mono text-slate-400 hover:text-white"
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
                    className="w-full rounded-xl border border-slate-700/80 bg-[#030712] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition font-mono"
                  />
                  {mode === "signup" && (
                    <span className="block text-[10px] text-slate-500 mt-1 font-mono">
                      Must be at least 8 characters with uppercase, lowercase, and a number.
                    </span>
                  )}
                </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/25 font-mono disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {loading && <LoadingSpinner size="xs" />}
                    <span>
                      {loading
                        ? "Connecting..."
                        : mode === "login"
                        ? "Sign In"
                        : "Create Free Account"}
                    </span>
                  </button>

                <div className="text-center pt-2 text-xs text-slate-400 font-sans">
                  {mode === "login" ? (
                    <span>
                      New to Sentio?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signup");
                          setError("");
                        }}
                        className="text-indigo-400 hover:text-indigo-300 font-semibold underline underline-offset-2 ml-1"
                      >
                        Create an account
                      </button>
                    </span>
                  ) : (
                    <span>
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("login");
                          setError("");
                        }}
                        className="text-indigo-400 hover:text-indigo-300 font-semibold underline underline-offset-2 ml-1"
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
      </main>
    </div>
  );
}
