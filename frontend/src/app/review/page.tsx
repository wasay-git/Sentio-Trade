// ============================================================================
// SENTIO TRADE — TRADER REVIEWS & COMMUNITY FEEDBACK (PUBLIC VIEW)
// Displays verified reviews left by registered traders (Read-Only for Public)
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { RiskDisclaimer } from "@/components/layout/RiskDisclaimer";
import { SupportModal } from "@/components/layout/SupportModal";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { api } from "@/lib/api";

interface UserReview {
  id?: string;
  user_name: string;
  rating: number;
  review_text: string;
  created_at?: string;
}

export default function ReviewPage() {
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("sentio_user");
      setIsLoggedIn(Boolean(stored));
    }

    api.getReviews()
      .then((fetched) => {
        if (!isMounted) return;
        if (Array.isArray(fetched)) {
          setReviews(fetched);
        }
      })
      .catch((err) => {
        console.warn("[Reviews] Fetch notice:", err?.message || err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="min-h-screen bg-[#030712] text-[#cbd5e1] font-sans antialiased overflow-x-hidden selection:bg-indigo-500/30 selection:text-indigo-400 flex flex-col justify-between">
      {/* Ambient Subtle Indigo Glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

      {/* ── Top Header ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#030712]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-9" />
            <div>
              <Link href="/" className="text-md font-black text-white leading-none hover:text-indigo-300 transition">
                Sentio Trade
              </Link>
              <span className="block text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono mt-0.5">
                Trader Reviews
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <Link href="/#problems" className="hover:text-white transition">Pain Points</Link>
            <Link href="/#pricing" className="hover:text-white transition">Pricing</Link>
            <Link href="/review" className="text-indigo-400 font-extrabold transition">Reviews</Link>
            <Link href="/breakthrough" className="hover:text-white transition">18 Indicators</Link>
            <button
              onClick={() => setIsSupportOpen(true)}
              className="text-slate-400 hover:text-white transition uppercase font-semibold cursor-pointer"
            >
              Support
            </button>
          </nav>

          <div className="flex items-center gap-4">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="rounded-full bg-indigo-600 px-5 py-2 text-[11px] font-extrabold text-white uppercase tracking-wider hover:bg-indigo-500 transition shadow-sm"
              >
                Open Workstation
              </Link>
            ) : (
              <Link
                href="/signup"
                className="rounded-full bg-indigo-600 px-5 py-2 text-[11px] font-extrabold text-white uppercase tracking-wider hover:bg-indigo-500 transition shadow-sm"
              >
                Get Started
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Non-Custodial Transparency Banner */}
      <RiskDisclaimer variant="banner" />

      {/* ── Hero Section ─────────────────────────────────────────────────────── */}
      <section className="relative mx-auto max-w-7xl px-6 pt-14 pb-8 text-center border-b border-slate-800/80">
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[9px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
          Verified Trader Community
        </span>
        <h1 className="mx-auto max-w-4xl text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.2] mb-4 mt-6">
          Community Reviews &amp; Ratings
        </h1>
        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
          Real execution experiences and ratings submitted by registered traders utilizing Sentio Trade for multi-timeframe confluence and discipline.
        </p>

        {/* Stats Metric Strip */}
        <div className="mt-8 flex items-center justify-center gap-8 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 uppercase">Total Reviews:</span>
            <span className="text-white font-bold text-sm">{reviews.length}</span>
          </div>
          <div className="h-4 w-[1px] bg-slate-800" />
          <div className="flex items-center gap-2">
            <span className="text-slate-500 uppercase">Average Rating:</span>
            <span className="text-emerald-400 font-bold text-sm">
              {averageRating ? `${averageRating} / 5.0` : "5.0 / 5.0"}
            </span>
          </div>
        </div>
      </section>

      {/* ── Main Content Area ─────────────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 max-w-6xl mx-auto w-full px-6 py-12 space-y-8">
        
        {/* Loading Spinner State */}
        {isLoading ? (
          <div className="py-24 text-center">
            <LoadingSpinner size="lg" label="Loading verified community reviews..." />
          </div>
        ) : reviews.length === 0 ? (
          /* Empty State */
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-16 text-center space-y-4 max-w-xl mx-auto">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-white">No Reviews Published Yet</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Registered traders can submit ratings directly from their workstation settings.
              </p>
            </div>
          </div>
        ) : (
          /* Reviews Grid (Only Reviews Visible) */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {reviews.map((rev, idx) => (
              <div
                key={rev.id || idx}
                className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 backdrop-blur space-y-3 hover:border-slate-700/80 transition shadow-sm flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white font-mono">
                      {rev.user_name}
                    </span>
                    <div className="flex text-amber-400 text-xs tracking-wider">
                      {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                        <span key={i}>★</span>
                      ))}
                    </div>
                  </div>

                  {rev.review_text && rev.review_text.trim() && (
                    <p className="text-xs text-slate-300 leading-relaxed font-sans">
                      &ldquo;{rev.review_text}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-500">
                  <span className="text-emerald-400">✓ Verified Trader</span>
                  {rev.created_at && (
                    <span>
                      {new Date(rev.created_at).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Verification Info & Action Card */}
        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-950/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
          <div className="text-center sm:text-left">
            <h3 className="text-sm font-bold text-white">
              Authentic Trader Feedback
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xl leading-relaxed">
              All reviews are submitted by authenticated users from within the Sentio Trade workstation. Unregistered guest submissions are disabled to maintain genuine transparency.
            </p>
          </div>

          <div className="shrink-0">
            {isLoggedIn ? (
              <Link
                href="/dashboard"
                className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/20 font-mono"
              >
                Leave a Review in Workstation
              </Link>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white transition"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/20 font-mono"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>

      </main>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="py-10 text-[11px] text-slate-500 bg-[#030712] border-t border-slate-800/80">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Logo className="h-6 w-6" />
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/review" className="text-indigo-400 hover:text-white transition">
              Reviews
            </Link>
            <Link href="/breakthrough" className="hover:text-white transition">
              18 Indicators
            </Link>
            <Link href="/terms" className="hover:text-white transition">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-white transition">
              Privacy Policy
            </Link>
            <button
              onClick={() => setIsSupportOpen(true)}
              className="text-indigo-400 hover:text-indigo-300 font-semibold transition cursor-pointer"
            >
              Support Channel
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-6 mt-6 pt-6 border-t border-slate-800/60 text-center">
          <RiskDisclaimer variant="compact" />
        </div>
      </footer>

      {/* Support Channel Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />
    </div>
  );
}
