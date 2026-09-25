// ============================================================================
// SENTIO TRADE — PRIVACY POLICY PAGE
// GDPR & CCPA compliant privacy & data handling disclosures
// ============================================================================

"use client";

import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[#030712] text-[#cbd5e1] font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-400">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#030712]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-5xl flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Logo className="h-8 w-8" />
            <div>
              <span className="text-sm font-black text-white">Sentio Trade</span>
              <span className="block text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">Privacy Policy</span>
            </div>
          </Link>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <Link href="/" className="text-slate-400 hover:text-white transition">Home</Link>
            <Link href="/terms" className="text-slate-400 hover:text-white transition">Terms</Link>
            <Link href="/dashboard" className="rounded-full bg-indigo-600 px-4 py-1.5 text-white hover:bg-indigo-500 transition">Terminal</Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-4xl px-6 py-16 space-y-12">
        <div className="space-y-3">
          <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[10px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
            Compliance: GDPR & CCPA
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Privacy Policy & Data Protection
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            At Sentio Trade, protecting your privacy and security is central to our design. We operate with a strict non-custodial privacy architecture.
          </p>
        </div>

        <div className="space-y-10 text-xs sm:text-sm text-slate-300 leading-relaxed">
          {/* Section 1 */}
          <section className="space-y-3 border-t border-slate-800/80 pt-8">
            <h2 className="text-lg font-bold text-white uppercase tracking-wide font-mono text-indigo-400">
              1. Information We Collect
            </h2>
            <p>
              We collect only the bare minimum information necessary to deliver real-time alert notifications and store your custom trading preferences:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
              <li><strong>Account Credentials:</strong> Email address and salted/hashed passwords (we never see or store plain-text passwords).</li>
              <li><strong>Notification Routing Data:</strong> Your designated WhatsApp phone number or recipient email addresses.</li>
              <li><strong>User Configurations:</strong> Custom watchlist symbols, confluence rule configurations, and trade journal entries.</li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 border-t border-slate-800/80 pt-8">
            <h2 className="text-lg font-bold text-white uppercase tracking-wide font-mono text-indigo-400">
              2. Information We NEVER Collect
            </h2>
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-4 text-slate-200">
              <ul className="list-disc pl-5 space-y-1.5 font-medium">
                <li>We <strong>NEVER</strong> ask for or store exchange API keys or secret credentials.</li>
                <li>We <strong>NEVER</strong> ask for private wallet keys, mnemonics, or seed phrases.</li>
                <li>We <strong>NEVER</strong> track your off-platform wallet balances or personal financial history.</li>
              </ul>
            </div>
          </section>

          {/* Section 3 */}
          <section className="space-y-3 border-t border-slate-800/80 pt-8">
            <h2 className="text-lg font-bold text-white uppercase tracking-wide font-mono text-indigo-400">
              3. Third-Party Service Providers
            </h2>
            <p>We work exclusively with industry-standard, SOC-2 compliant infrastructure providers:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-400">
              <li><strong>Stripe:</strong> Payment processing and subscription management (Sentio Trade never touches or stores your raw credit card numbers).</li>
              <li><strong>Twilio:</strong> Delivery of real-time WhatsApp alert notifications.</li>
              <li><strong>Nodemailer / SMTP:</strong> Delivery of real-time email confluence alerts.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 border-t border-slate-800/80 pt-8">
            <h2 className="text-lg font-bold text-white uppercase tracking-wide font-mono text-indigo-400">
              4. Your Rights (GDPR & CCPA)
            </h2>
            <p>
              You maintain full ownership of your data. You have the right to request access, rectification, or complete deletion (&ldquo;Right to be Forgotten&rdquo;) of your account, journal records, and notification preferences at any time.
            </p>
            <p>
              To exercise your data rights or delete your profile, email us directly at:
              <br />
              <a href="mailto:support@sentio.trade" className="text-indigo-400 font-bold hover:underline font-mono">
                support@sentio.trade
              </a>
            </p>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 text-[11px] text-slate-500 bg-[#030712] text-center">
        &copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.
      </footer>
    </div>
  );
}
