import { ArrowRight, Mail, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { NavLink } from "react-router-dom";

export default function FaqVisual() {
  return (
    <aside className="lt-card-lift h-full rounded-xl border border-white/10 bg-surface-900 p-5 flex flex-col justify-between gap-4">
      {/* Bespoke Obsidian & Electric Purple Outreach Architecture Visual */}
      <div className="hidden sm:block relative overflow-hidden rounded-lg border border-white/10 bg-surface-950 p-4">
        <div className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-brand opacity-25 blur-3xl" />

        <style>{`
          @keyframes faqWireFlow {
            from {
              stroke-dashoffset: 32;
            }
            to {
              stroke-dashoffset: 0;
            }
          }
          .faq-wire-flow {
            animation: faqWireFlow 1.4s linear infinite;
          }
          .faq-wire-flow-delayed {
            animation: faqWireFlow 1.4s linear infinite;
            animation-delay: -0.7s;
          }
          @media (prefers-reduced-motion: reduce) {
            .faq-wire-flow,
            .faq-wire-flow-delayed {
              animation: none;
            }
          }
        `}</style>

        <svg
          viewBox="0 0 360 190"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto max-h-[175px]"
          aria-hidden="true"
        >
          {/* Subtle Grid */}
          <defs>
            <pattern id="faq-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(255,255,255,0.04)"
                strokeWidth="1"
              />
            </pattern>
            <linearGradient id="faq-line" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#6f34ed" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#a18cef" stopOpacity="1" />
              <stop offset="100%" stopColor="#6f34ed" stopOpacity="0.35" />
            </linearGradient>
          </defs>
          <rect width="360" height="190" rx="8" fill="url(#faq-grid)" />

          {/* Base Static Wires */}
          <path d="M 78 48 C 120 48, 120 95, 148 95" stroke="rgba(161,140,239,0.2)" strokeWidth="1.5" />
          <path d="M 78 95 L 148 95" stroke="rgba(161,140,239,0.2)" strokeWidth="1.5" />
          <path d="M 78 142 C 120 142, 120 95, 148 95" stroke="rgba(161,140,239,0.2)" strokeWidth="1.5" />
          <path d="M 212 95 L 278 62" stroke="rgba(161,140,239,0.2)" strokeWidth="1.5" />
          <path d="M 212 95 L 278 128" stroke="rgba(161,140,239,0.2)" strokeWidth="1.5" />

          {/* Animated Flowing Signal Pulses */}
          <path
            d="M 78 48 C 120 48, 120 95, 148 95"
            stroke="url(#faq-line)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="6 10"
            className="faq-wire-flow"
          />
          <path
            d="M 78 95 L 148 95"
            stroke="url(#faq-line)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="6 10"
            className="faq-wire-flow-delayed"
          />
          <path
            d="M 78 142 C 120 142, 120 95, 148 95"
            stroke="url(#faq-line)"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="6 10"
            className="faq-wire-flow"
          />
          <path
            d="M 212 95 L 278 62"
            stroke="#6ee7b7"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="6 10"
            className="faq-wire-flow-delayed"
          />
          <path
            d="M 212 95 L 278 128"
            stroke="#a18cef"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="6 10"
            className="faq-wire-flow"
          />

          {/* Left Input Nodes */}
          <rect x="20" y="32" width="58" height="32" rx="8" fill="#0d0e12" stroke="rgba(255,255,255,0.12)" />
          <text x="49" y="52" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace">CSV</text>

          <rect x="20" y="79" width="58" height="32" rx="8" fill="#0d0e12" stroke="rgba(255,255,255,0.12)" />
          <text x="49" y="99" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace">Gmail</text>

          <rect x="20" y="126" width="58" height="32" rx="8" fill="#0d0e12" stroke="rgba(255,255,255,0.12)" />
          <text x="49" y="146" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontFamily="monospace">SMTP</text>

          {/* Center AI Engine Hub */}
          <rect x="148" y="65" width="64" height="60" rx="14" fill="#1a1133" stroke="#6f34ed" strokeWidth="1.5" />
          <circle cx="180" cy="89" r="9" fill="#6f34ed" fillOpacity="0.25" stroke="#a18cef" strokeWidth="1.2" />
          <circle cx="180" cy="89" r="3.5" fill="#a18cef" />
          <text x="180" y="113" textAnchor="middle" fill="#ffffff" fontSize="9" fontFamily="monospace">AI CORE</text>

          {/* Right Output Nodes */}
          <rect x="278" y="44" width="66" height="34" rx="8" fill="#0d0e12" stroke="rgba(16,185,129,0.4)" />
          <text x="311" y="65" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontFamily="monospace">Replied</text>

          <rect x="278" y="112" width="66" height="34" rx="8" fill="#0d0e12" stroke="rgba(161,140,239,0.4)" />
          <text x="311" y="133" textAnchor="middle" fill="#c5a7ff" fontSize="10" fontFamily="monospace">Paused</text>
        </svg>
      </div>

      {/* Quick Highlights */}
      <div className="space-y-2.5">
        <h3 className="text-base font-medium text-white">
          Need help getting started?
        </h3>
        <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
          Start on the free plan with no credit card required, or test the AI generator before importing your contacts.
        </p>

        <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-gray-300">
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-surface-950 px-3 py-2">
            <Mail className="h-3.5 w-3.5 text-brand-300 shrink-0" />
            <span>Gmail &amp; SMTP</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-surface-950 px-3 py-2">
            <Workflow className="h-3.5 w-3.5 text-brand-300 shrink-0" />
            <span>Auto-Pause</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-surface-950 px-3 py-2">
            <Sparkles className="h-3.5 w-3.5 text-brand-300 shrink-0" />
            <span>Batch AI</span>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-surface-950 px-3 py-2">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-300 shrink-0" />
            <span>MX Verified</span>
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex items-center justify-between">
        <span className="text-xs text-gray-400">Free forever starter plan</span>
        <NavLink
          to="/sign-up"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-brand-300 hover:text-white transition-colors"
        >
          Start free <ArrowRight className="h-3.5 w-3.5" />
        </NavLink>
      </div>
    </aside>
  );
}
