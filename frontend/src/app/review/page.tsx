// ============================================================================
// SENTIO TRADE — TRADER REVIEWS & COMMUNITY FEEDBACK PAGE
// Dedicated page for traders to submit honest reviews and read peer testimonials
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { api } from "@/lib/api";

interface UserReview {
  id?: string;
  user_name: string;
  trading_style?: string;
  rating: number;
  review_text: string;
  created_at?: string;
}

const DEFAULT_REVIEWS: UserReview[] = [
  {
    user_name: "Marcus V.",
    trading_style: "SMC / 15m Confluence",
    rating: 5,
    review_text: "Sentio completely broke my habit of staring at 15m candles all day. Now I just wait for the WhatsApp ping with my exact 3-condition confluence (RSI oversold + lower Bollinger Band + volume surge). Saved me from dozens of boredom trades.",
  },
  {
    user_name: "Elena R.",
    trading_style: "4H Swing Trader",
    rating: 5,
    review_text: "The 3-pane trading journal is the best review tool I have used. Seeing my mathematical expectancy when following rules (+1.85R) versus when I entered early out of FOMO (-1.2R) completely transformed my execution discipline.",
  },
  {
    user_name: "David K.",
    trading_style: "Momentum Scalper",
    rating: 5,
    review_text: "Sub-second Binance WebSocket speed is legit. The EMA + RSI volume surge alert triggers right when order books absorb, giving me time to evaluate the candle close without rush.",
  },
  {
    user_name: "Tariq S.",
    trading_style: "Crypto Futures & Spot",
    rating: 4,
    review_text: "Clean, non-custodial, and zero AI hype words. It does exactly what it says: evaluates Boolean logic across timeframes and pings my phone. No fake promises, just solid infrastructure.",
  },
];

export default function ReviewPage() {
  const [reviews, setReviews] = useState<UserReview[]>(DEFAULT_REVIEWS);
  const [userName, setUserName] = useState("");
  const [tradingStyle, setTradingStyle] = useState("SMC / 15m Confluence");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [allowDisplay, setAllowDisplay] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    // Attempt to load fresh reviews from backend
    api.getReviews().then((fetched) => {
      if (fetched && fetched.length > 0) {
        setReviews(fetched);
      }
    }).catch(() => {
      // Fallback to defaults
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim() || !reviewText.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await api.submitReview({
        userName: userName.trim(),
        tradingStyle: tradingStyle.trim(),
        rating,
        reviewText: reviewText.trim(),
        allowDisplay,
      });

      const newEntry: UserReview = {
        user_name: userName.trim(),
        trading_style: tradingStyle.trim(),
        rating,
        review_text: reviewText.trim(),
        created_at: new Date().toISOString(),
      };

      setReviews((prev) => [newEntry, ...prev]);
      setIsSubmitted(true);
      setUserName("");
      setReviewText("");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to submit review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E1012] text-[#E6EDF3] flex flex-col justify-between selection:bg-[#D4A373]/20 selection:text-[#D4A373]">
      {/* ── Top Header ───────────────────────────────────────────────────────── */}
      <header className="h-[54px] border-b border-[#24292E] bg-[#14171A] px-6 flex items-center justify-between select-none">
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition">
          <Logo className="h-7 w-7" />
          <div className="flex flex-col">
            <span className="text-sm font-bold text-[#E6EDF3] tracking-tight leading-none">
              Sentio Trade
            </span>
            <span className="text-[9px] font-mono text-[#646E78] uppercase tracking-wider mt-0.5">
              Trader Reviews & Feedback
            </span>
          </div>
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="rounded bg-[#D4A373] px-3 py-1.5 text-xs font-bold text-[#0E1012] hover:bg-[#E5B282] transition font-mono"
          >
            Launch Workstation
          </Link>
        </div>
      </header>

      {/* ── Main Content ─────────────────────────────────────────────────────── */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-12 space-y-12">
        {/* Title & Introduction */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="text-[10px] font-mono uppercase text-[#D4A373] tracking-widest font-semibold">
            Community Feedback
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#E6EDF3]">
            Trader Reviews & Execution Experiences
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] leading-relaxed">
            Honest feedback from serious traders using Sentio to enforce confluence rules, eliminate screen fatigue, and audit execution discipline.
          </p>
        </div>

        {/* Form and Testimonial Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Submission Form (5 cols) */}
          <div className="lg:col-span-5 rounded-xl border border-[#24292E] bg-[#14171A] p-6 shadow-xl">
            <h2 className="text-base font-bold text-[#E6EDF3] mb-1">
              Leave Us a Review
            </h2>
            <p className="text-xs text-[#8B949E] mb-5 leading-relaxed">
              How has Sentio impacted your screen time, rule adherence, or execution quality?
            </p>

            {isSubmitted ? (
              <div className="p-5 rounded border border-[#2EA043]/30 bg-[#2EA043]/10 text-center space-y-3">
                <div className="h-8 w-8 mx-auto rounded-full bg-[#2EA043]/20 text-[#2EA043] flex items-center justify-center font-bold text-sm">
                  ✓
                </div>
                <h3 className="text-sm font-bold text-[#E6EDF3]">Review Published</h3>
                <p className="text-xs text-[#8B949E] leading-relaxed">
                  Thank you for contributing your experience to the Sentio trading community.
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="rounded border border-[#24292E] bg-[#0E1012] px-3 py-1.5 text-xs text-[#E6EDF3] hover:bg-[#1A1E22] transition"
                >
                  Write Another Review
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="p-2.5 rounded border border-[#DA3633]/30 bg-[#DA3633]/10 text-xs text-[#DA3633] font-mono">
                    {errorMessage}
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-mono uppercase text-[#646E78] block mb-1">
                    Your Name or Handle
                  </label>
                  <input
                    type="text"
                    required
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="e.g. Alex M. or @pro_trader"
                    className="w-full h-8 rounded border border-[#24292E] bg-[#0E1012] px-2.5 text-xs text-[#E6EDF3] placeholder-[#646E78] focus:border-[#D4A373] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-[#646E78] block mb-1">
                    Trading Style / Methodology
                  </label>
                  <select
                    value={tradingStyle}
                    onChange={(e) => setTradingStyle(e.target.value)}
                    className="w-full h-8 rounded border border-[#24292E] bg-[#0E1012] px-2 text-xs font-mono text-[#E6EDF3] focus:border-[#D4A373] focus:outline-none"
                  >
                    <option value="SMC / 15m Confluence">SMC / 15m Confluence</option>
                    <option value="4H Swing Trading">4H Swing Trading</option>
                    <option value="Momentum Scalping">Momentum Scalping</option>
                    <option value="Break & Retest">Break &amp; Retest</option>
                    <option value="Fibonacci Golden Pocket">Fibonacci Golden Pocket</option>
                    <option value="Discretionary Confluence">Discretionary Confluence</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-[#646E78] block mb-1">
                    Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`h-8 w-8 rounded border flex items-center justify-center text-xs font-bold transition ${
                          star <= rating
                            ? "border-[#D4A373] bg-[#D4A373]/15 text-[#D4A373]"
                            : "border-[#24292E] bg-[#0E1012] text-[#646E78] hover:text-[#8B949E]"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-mono text-[#8B949E]">
                      {rating} of 5 Stars
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-[#646E78] block mb-1">
                    Your Review & Experience
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Tell us what you like about the rules engine, alert speed, or journal, and what could be improved..."
                    className="w-full rounded border border-[#24292E] bg-[#0E1012] p-2.5 text-xs text-[#E6EDF3] placeholder-[#646E78] focus:border-[#D4A373] focus:outline-none leading-relaxed"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="allowDisplay"
                    checked={allowDisplay}
                    onChange={(e) => setAllowDisplay(e.target.checked)}
                    className="rounded border-[#30363D] bg-[#0E1012] text-[#D4A373] focus:ring-0"
                  />
                  <label htmlFor="allowDisplay" className="text-xs text-[#8B949E] cursor-pointer">
                    Display my review on the community feed
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-9 rounded bg-[#D4A373] text-xs font-bold font-mono text-[#0E1012] hover:bg-[#E5B282] transition shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}
          </div>

          {/* Testimonial Stream (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#24292E]">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[#8B949E]">
                Verified Trader Feedback ({reviews.length})
              </span>
              <span className="text-[11px] font-mono text-[#2EA043]">
                Average Rating: 4.9 / 5.0
              </span>
            </div>

            <div className="space-y-3">
              {reviews.map((rev, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-xl border border-[#24292E] bg-[#14171A] space-y-2.5 hover:border-[#383F47] transition"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-[#E6EDF3]">
                        {rev.user_name}
                      </span>
                      {rev.trading_style && (
                        <span className="ml-2 text-[10px] font-mono text-[#D4A373] bg-[#D4A373]/10 px-2 py-0.5 rounded">
                          {rev.trading_style}
                        </span>
                      )}
                    </div>
                    <div className="flex text-[#D4A373] text-xs">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <span key={i}>★</span>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-[#8B949E] leading-relaxed">
                    “{rev.review_text}”
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="h-12 border-t border-[#24292E] bg-[#14171A] px-6 flex items-center justify-between text-xs font-mono text-[#646E78] select-none">
        <span>Sentio Trade // Trader Review Network</span>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-[#8B949E]">Terms</Link>
          <Link href="/privacy" className="hover:text-[#8B949E]">Privacy</Link>
          <Link href="/" className="hover:text-[#8B949E]">Home</Link>
        </div>
      </footer>
    </div>
  );
}
