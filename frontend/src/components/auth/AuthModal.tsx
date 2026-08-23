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
  const [tab, setTab] = useState<"login" | "register" | "profile">("register");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerFullName, setRegisterFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
      setTab("register"); // Default to Register/Signup first
    }
    setError("");
    setShowPassword(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

  function validatePassword(password: string): boolean {
    const hasUpper = /[A-Z]/.test(password);
    const hasLower = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const isLongEnough = password.length >= 8;
    return hasUpper && hasLower && hasNumber && isLongEnough;
  }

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
      if (!res.ok) throw new Error(body.message || body.error || "Login failed");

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

    // Validate strong password
    if (!validatePassword(registerPassword)) {
      setError("Password must be at least 8 characters long and contain a combination of uppercase letters, lowercase letters, and numbers.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: registerEmail, password: registerPassword, fullName: registerFullName }),
      });

      const body = await res.json();
      if (!res.ok) throw new Error(body.message || body.error || "Registration failed");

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

  function handleLogout() {
    localStorage.removeItem("sentio_token");
    localStorage.removeItem("sentio_user");
    setUser(null);
    onAuthSuccess("", null);
    setTab("register");
  }

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[rgba(3,5,9,0.85)] backdrop-blur-sm">
      <div className="border border-slate-800 bg-[#090d16]/95 w-[90%] max-w-[400px] p-6 shadow-2xl rounded-2xl relative">
        
        {/* Close Button only on Profile view, Home link on authentication views */}
        {tab === "profile" ? (
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 text-xs font-bold text-slate-500 hover:text-white uppercase font-mono transition"
          >
            ✕ Close
          </button>
        ) : (
          <a 
            href="/" 
            className="absolute top-4 right-4 text-[10px] font-bold text-slate-500 hover:text-white uppercase font-mono transition flex items-center gap-1"
          >
            ← Home
          </a>
        )}

        {/* Header */}
        <div className="mb-6 border-b border-slate-800 pb-3">
          <h2 className="text-md sm:text-lg font-serif font-bold text-white uppercase tracking-wider">
            {tab === "profile" ? "Trader Profile" : tab === "register" ? "Create Account" : "Login to Sentio Trade"}
          </h2>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-400 font-semibold leading-normal">
            {error}
          </div>
        )}

        {tab === "profile" && user ? (
          /* Profile view */
          <div className="space-y-5 text-sm">
            <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 space-y-3">
              <div>
                <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider font-mono">Trader Name</span>
                <span className="text-white font-serif text-sm font-semibold">{user.fullName || "User Account"}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider font-mono">Email Address</span>
                <span className="text-white font-mono text-xs">{user.email}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px] font-bold block uppercase tracking-wider font-mono">Membership Tier</span>
                <span className="inline-block mt-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[9px] font-extrabold uppercase text-indigo-400 tracking-widest font-mono">
                  {user.tier} PLAN
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full rounded-xl bg-rose-500/15 border border-rose-500/30 py-2.5 text-xs font-bold text-rose-400 transition hover:bg-rose-500/25 uppercase tracking-wider font-mono"
            >
              Sign Out of Account
            </button>
          </div>
        ) : (
          /* Login/Register Form */
          <div>
            <form onSubmit={tab === "login" ? handleLogin : handleRegister} className="space-y-4">
              {tab === "register" && (
                <div>
                  <label className="mb-1.5 block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Full Name</label>
                  <input
                    type="text"
                    required
                    value={registerFullName}
                    onChange={(e) => setRegisterFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-2.5 text-white outline-none focus:border-indigo-500/80 transition text-sm font-sans placeholder-slate-600 font-semibold"
                    placeholder="Enter your name"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Email Address</label>
                <input
                  type="email"
                  required
                  value={tab === "login" ? loginEmail : registerEmail}
                  onChange={(e) => tab === "login" ? setLoginEmail(e.target.value) : setRegisterEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-2.5 text-white outline-none focus:border-indigo-500/80 transition text-sm font-sans placeholder-slate-600 font-semibold"
                  placeholder="name@domain.com"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={tab === "login" ? loginPassword : registerPassword}
                  onChange={(e) => tab === "login" ? setLoginPassword(e.target.value) : setRegisterPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-2.5 text-white outline-none focus:border-indigo-500/80 transition text-sm font-sans placeholder-slate-600 font-semibold"
                  placeholder="••••••••"
                />
                
                {/* Show Password Toggle */}
                <label className="flex items-center gap-2 mt-2.5 text-[11px] text-slate-500 hover:text-white transition cursor-pointer select-none font-sans font-medium">
                  <input
                    type="checkbox"
                    checked={showPassword}
                    onChange={(e) => setShowPassword(e.target.checked)}
                    className="rounded border-slate-800 bg-slate-900/40 text-indigo-500 focus:ring-0 outline-none w-3.5 h-3.5 accent-indigo-500"
                  />
                  Show Password
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 hover:scale-[1.01] py-2.5 text-xs font-bold text-white transition duration-200 disabled:opacity-50 disabled:scale-100 shadow-[var(--glow-indigo)] uppercase tracking-wider font-mono"
              >
                {loading ? "Connecting..." : tab === "login" ? "Sign In" : "Create Account"}
              </button>
            </form>

            {/* Switch link */}
            <div className="mt-5 text-center text-xs text-slate-500 border-t border-slate-800/80 pt-4">
              {tab === "register" ? (
                <span>
                  Already have an account?{" "}
                  <button
                    onClick={() => { setTab("login"); setError(""); setShowPassword(false); }}
                    className="text-indigo-400 hover:text-indigo-300 hover:underline font-bold transition ml-0.5"
                  >
                    Log In
                  </button>
                </span>
              ) : (
                <span>
                  New to Sentio?{" "}
                  <button
                    onClick={() => { setTab("register"); setError(""); setShowPassword(false); }}
                    className="text-indigo-400 hover:text-indigo-300 hover:underline font-bold transition ml-0.5"
                  >
                    Sign Up
                  </button>
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
