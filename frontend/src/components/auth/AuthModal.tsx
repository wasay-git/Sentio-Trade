// ============================================================================
// SENTIO TRADE — AUTH MODAL COMPONENT
// ============================================================================

"use client";

import { useState, useEffect } from "react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (token: string, user: any) => void;
}

export function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "register" | "profile">("login");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerFullName, setRegisterFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Check if user is logged in
    const storedUser = localStorage.getItem("sentio_user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
      setTab("profile");
    } else {
      setTab("login");
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Login failed");

      localStorage.setItem("sentio_token", body.data.token);
      localStorage.setItem("sentio_user", JSON.stringify(body.data.user));

      setUser(body.data.user);
      onAuthSuccess(body.data.token, body.data.user);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registerEmail, password: registerPassword, fullName: registerFullName }),
      });

      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Registration failed");

      localStorage.setItem("sentio_token", body.data.token);
      localStorage.setItem("sentio_user", JSON.stringify(body.data.user));

      setUser(body.data.user);
      onAuthSuccess(body.data.token, body.data.user);
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleDemoBypass() {
    const mockUser = {
      id: "demo-user",
      email: loginEmail || "demo@sentiotrade.io",
      fullName: registerFullName || "Demo Trader",
      tier: "PRO",
    };
    localStorage.setItem("sentio_token", "demo-token");
    localStorage.setItem("sentio_user", JSON.stringify(mockUser));
    setUser(mockUser);
    onAuthSuccess("demo-token", mockUser);
    onClose();
  }

  function handleLogout() {
    localStorage.removeItem("sentio_token");
    localStorage.removeItem("sentio_user");
    setUser(null);
    onAuthSuccess("", null);
    setTab("login");
  }

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[rgba(3,5,9,0.85)] backdrop-blur-sm">
      <div className="glass-panel w-[90%] max-w-[420px] border-indigo-500/35 p-6">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between border-b border-white/[0.07] pb-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            {tab === "profile" ? "Trader Account" : "Access Sentio Engine"}
          </h2>
          <button onClick={onClose} className="text-xl text-white hover:text-rose-400">X</button>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-400 font-semibold space-y-2">
            <div>{error}</div>
            <div className="pt-1.5 border-t border-rose-500/20 text-right">
              <button
                type="button"
                onClick={handleDemoBypass}
                className="text-cyan-400 hover:text-cyan-300 font-extrabold transition underline cursor-pointer text-[10px]"
              >
                Bypass &amp; Use Offline Demo Mode instead
              </button>
            </div>
          </div>
        )}

        {tab === "profile" && user ? (
          /* Profile view */
          <div className="space-y-5 text-sm">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-3">
              <div>
                <span className="text-slate-500 text-xs font-bold block uppercase">Trader Name</span>
                <span className="text-white font-extrabold">{user.fullName || "User Account"}</span>
              </div>
              <div>
                <span className="text-slate-500 text-xs font-bold block uppercase">Email Address</span>
                <span className="text-white font-mono">{user.email}</span>
              </div>
              <div>
                <span className="text-slate-500 text-xs font-bold block uppercase">Membership Tier</span>
                <span className="inline-block mt-1 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-xs font-extrabold uppercase text-cyan-400 tracking-wider">
                  {user.tier} PLAN
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full rounded-xl bg-rose-500/15 border border-rose-500/30 py-2.5 text-sm font-bold text-rose-400 transition hover:bg-rose-500/25"
            >
              Sign Out of Account
            </button>
          </div>
        ) : (
          /* Login/Register Form */
          <div>
            {/* Tabs */}
            <div className="mb-5 flex gap-2 border-b border-white/[0.07] pb-2 text-sm font-bold">
              <button
                onClick={() => { setTab("login"); setError(""); }}
                className={`flex-1 pb-2 border-b-2 transition ${
                  tab === "login" ? "border-cyan-400 text-cyan-400" : "border-transparent text-slate-500"
                }`}
              >
                Login
              </button>
              <button
                onClick={() => { setTab("register"); setError(""); }}
                className={`flex-1 pb-2 border-b-2 transition ${
                  tab === "register" ? "border-cyan-400 text-cyan-400" : "border-transparent text-slate-500"
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={tab === "login" ? handleLogin : handleRegister} className="space-y-4">
              {tab === "register" && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-400 uppercase">Full Name</label>
                  <input
                    type="text"
                    required
                    value={registerFullName}
                    onChange={(e) => setRegisterFullName(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 text-sm"
                    placeholder="John Doe"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-400 uppercase">Email Address</label>
                <input
                  type="email"
                  required
                  value={tab === "login" ? loginEmail : registerEmail}
                  onChange={(e) => tab === "login" ? setLoginEmail(e.target.value) : setRegisterEmail(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 text-sm font-mono"
                  placeholder="name@domain.com"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-400 uppercase">Password</label>
                <input
                  type="password"
                  required
                  value={tab === "login" ? loginPassword : registerPassword}
                  onChange={(e) => tab === "login" ? setLoginPassword(e.target.value) : setRegisterPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 text-sm"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 py-2.5 text-sm font-bold text-white shadow-[var(--glow-indigo)] transition hover:brightness-110 disabled:opacity-50"
              >
                {loading ? "Connecting..." : tab === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
