import { useEffect, useRef, useState } from "react";

const WORDS = [
  { text: "Most", accent: false },
  { text: "teams", accent: false },
  { text: "waste", accent: false },
  { text: "hours", accent: false },
  { text: "writing", accent: false },
  { text: "cold", accent: false },
  { text: "emails", accent: false },
  { text: "that", accent: false },
  { text: "people", accent: false },
  { text: "ignore.", accent: false },
  { text: "ColdMailerAI", accent: true },
  { text: "writes", accent: false },
  { text: "custom", accent: false },
  { text: "emails", accent: false },
  { text: "for", accent: false },
  { text: "every", accent: false },
  { text: "contact,", accent: false },
  { text: "sends", accent: false },
  { text: "them", accent: false },
  { text: "from", accent: false },
  { text: "your", accent: false },
  { text: "inbox,", accent: false },
  { text: "and", accent: false },
  { text: "stops", accent: true },
  { text: "when", accent: true },
  { text: "someone", accent: true },
  { text: "replies,", accent: true },
  { text: "and", accent: false },
  { text: "generates", accent: true },
  { text: "your", accent: true },
  { text: "next", accent: true },
  { text: "reply.", accent: true },
];

export default function WordHighlightStatement() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [progress, setProgress] = useState(0.15);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const update = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Progress 0 -> 1 as section center travels from 85% viewport height to 25%
      const raw = (vh * 0.85 - rect.top) / (vh * 0.65);
      const clamped = Math.max(0.08, Math.min(1, raw));
      setProgress(clamped);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const activeCount = Math.round(progress * WORDS.length);
  const stageOneLit = progress >= 0.25;
  const stageTwoLit = progress >= 0.55;
  const stageThreeLit = progress >= 0.8;

  return (
    <section
      ref={sectionRef}
      className="py-16 sm:py-24 lg:py-28 bg-surface-900 border-t border-white/10"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-10 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
          <p className="lg:col-span-7 text-xl sm:text-3xl lg:text-[38px] xl:text-[42px] font-medium tracking-[-0.03em] leading-[1.3] sm:leading-[1.24]">
            {WORDS.map((word, idx) => {
              const isLit = idx < activeCount;
              const colorClass = isLit
                ? word.accent
                  ? "text-brand-300"
                  : "text-white"
                : "text-gray-500";
              return (
                <span
                  key={`${word.text}-${idx}`}
                  className={`inline-block mr-[0.26em] transition-colors duration-200 ${colorClass}`}
                >
                  {word.text}
                </span>
              );
            })}
          </p>

          {/* Right-side Outreach Loop Illustration */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto lg:max-w-none">
            <div className="relative overflow-hidden rounded-xl border border-white/10 bg-surface-950 p-4 sm:p-5">
              <div className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full bg-brand opacity-20 blur-3xl" />

              <style>{`
                @keyframes statementFlow {
                  from { stroke-dashoffset: 32; }
                  to { stroke-dashoffset: 0; }
                }
                .statement-wire {
                  animation: statementFlow 1.5s linear infinite;
                }
                .statement-wire-delayed {
                  animation: statementFlow 1.5s linear infinite;
                  animation-delay: -0.75s;
                }
                @media (prefers-reduced-motion: reduce) {
                  .statement-wire,
                  .statement-wire-delayed {
                    animation: none;
                  }
                }
              `}</style>

              <svg
                viewBox="0 0 380 280"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto"
                aria-hidden="true"
              >
                <defs>
                  <pattern id="statement-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                    <path
                      d="M 24 0 L 0 0 0 24"
                      fill="none"
                      stroke="rgba(255,255,255,0.035)"
                      strokeWidth="1"
                    />
                  </pattern>
                  <linearGradient id="statement-purple" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6f34ed" stopOpacity="0.35" />
                    <stop offset="50%" stopColor="#a18cef" stopOpacity="1" />
                    <stop offset="100%" stopColor="#6f34ed" stopOpacity="0.35" />
                  </linearGradient>
                </defs>

                <rect width="380" height="280" rx="10" fill="url(#statement-grid)" />

                {/* Connector Paths */}
                <path
                  d="M 190 78 L 190 112"
                  stroke="rgba(161,140,239,0.2)"
                  strokeWidth="1.5"
                />
                <path
                  d="M 190 78 L 190 112"
                  stroke="url(#statement-purple)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="6 10"
                  className="statement-wire"
                />

                <path
                  d="M 150 174 C 120 174, 102 186, 102 204"
                  stroke="rgba(110,231,183,0.22)"
                  strokeWidth="1.5"
                />
                <path
                  d="M 150 174 C 120 174, 102 186, 102 204"
                  stroke="#6ee7b7"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="6 10"
                  className="statement-wire-delayed"
                />

                <path
                  d="M 230 174 C 260 174, 278 186, 278 204"
                  stroke="rgba(161,140,239,0.22)"
                  strokeWidth="1.5"
                />
                <path
                  d="M 230 174 C 260 174, 278 186, 278 204"
                  stroke="#a18cef"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="6 10"
                  className="statement-wire"
                />

                {/* Stage 1: Custom AI Email */}
                <rect
                  x="44"
                  y="18"
                  width="292"
                  height="60"
                  rx="10"
                  fill="#0d0e12"
                  stroke={stageOneLit ? "rgba(161,140,239,0.55)" : "rgba(255,255,255,0.12)"}
                  strokeWidth="1.25"
                />
                <rect x="60" y="34" width="28" height="28" rx="7" fill="#1a1133" stroke="#6f34ed" />
                <path
                  d="M74 41L75.9 45.4L80.3 47.3L75.9 49.2L74 53.6L72.1 49.2L67.7 47.3L72.1 45.4L74 41Z"
                  fill="#a18cef"
                />
                <text x="100" y="44" fill="#ffffff" fontSize="11.5" fontWeight="600" fontFamily="sans-serif">
                  Custom email per contact
                </text>
                <text x="100" y="61" fill="#9ca3af" fontSize="10" fontFamily="monospace">
                  Role + company context applied
                </text>
                <rect x="266" y="36" width="56" height="20" rx="10" fill="rgba(111,52,237,0.18)" stroke="rgba(161,140,239,0.35)" />
                <text x="294" y="49" textAnchor="middle" fill="#c5a7ff" fontSize="9.5" fontFamily="monospace">
                  1:1 AI
                </text>

                {/* Stage 2: Sent From Your Inbox */}
                <rect
                  x="64"
                  y="112"
                  width="252"
                  height="62"
                  rx="10"
                  fill="#0d0e12"
                  stroke={stageTwoLit ? "rgba(161,140,239,0.55)" : "rgba(255,255,255,0.12)"}
                  strokeWidth="1.25"
                />
                <rect x="80" y="129" width="28" height="28" rx="7" fill="#11131a" stroke="rgba(255,255,255,0.15)" />
                <rect x="86" y="137" width="16" height="12" rx="2" stroke="#e2e8f0" strokeWidth="1.25" />
                <path d="M87 138L94 144L101 138" stroke="#e2e8f0" strokeWidth="1.25" strokeLinecap="round" />
                <text x="120" y="139" fill="#ffffff" fontSize="11.5" fontWeight="600" fontFamily="sans-serif">
                  Sent from your inbox
                </text>
                <text x="120" y="156" fill="#9ca3af" fontSize="10" fontFamily="monospace">
                  Gmail / Outlook / SMTP
                </text>
                <circle cx="295" cy="143" r="4" fill="#6ee7b7" />

                {/* Stage 3 Left: Stops On Reply */}
                <rect
                  x="22"
                  y="204"
                  width="160"
                  height="58"
                  rx="10"
                  fill="#0d0e12"
                  stroke={stageThreeLit ? "rgba(16,185,129,0.5)" : "rgba(255,255,255,0.12)"}
                  strokeWidth="1.25"
                />
                <circle cx="44" cy="233" r="11" fill="rgba(16,185,129,0.14)" stroke="rgba(110,231,183,0.45)" />
                <path d="M41 229V237M47 229V237" stroke="#6ee7b7" strokeWidth="1.6" strokeLinecap="round" />
                <text x="64" y="229" fill="#6ee7b7" fontSize="11" fontWeight="600" fontFamily="sans-serif">
                  Auto-paused
                </text>
                <text x="64" y="245" fill="#9ca3af" fontSize="9.5" fontFamily="monospace">
                  Reply detected
                </text>

                {/* Stage 3 Right: Generates Next Reply */}
                <rect
                  x="198"
                  y="204"
                  width="160"
                  height="58"
                  rx="10"
                  fill="#140f24"
                  stroke={stageThreeLit ? "rgba(161,140,239,0.65)" : "rgba(111,52,237,0.35)"}
                  strokeWidth="1.25"
                />
                <circle cx="220" cy="233" r="11" fill="rgba(111,52,237,0.22)" stroke="#a18cef" />
                <path
                  d="M216 233H224M221 229.5L224.5 233L221 236.5"
                  stroke="#ffffff"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text x="240" y="229" fill="#c5a7ff" fontSize="11" fontWeight="600" fontFamily="sans-serif">
                  Next reply ready
                </text>
                <text x="240" y="245" fill="#9ca3af" fontSize="9.5" fontFamily="monospace">
                  AI draft queued
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
