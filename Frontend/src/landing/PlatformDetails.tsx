import {
  Briefcase,
  Building2,
  CheckCircle2,
  Handshake,
  Inbox,
  Mail,
  PauseCircle,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const USE_CASES = [
  {
    title: "Founders & Sales Teams",
    description:
      "Import prospect CSVs, batch-generate tailored pitches, and book meetings with auto-pausing follow-ups.",
    example: "Outbound demos & pipeline",
    icon: Rocket,
  },
  {
    title: "Agencies & Consultants",
    description:
      "Organize segmented client lead lists, monitor daily mailbox caps, and handle every reply from one inbox.",
    example: "Multi-mailbox client outreach",
    icon: Building2,
  },
  {
    title: "Job Seekers & Recruiters",
    description:
      "Write concise, human cold emails to hiring managers or candidates with custom tone presets and revisions.",
    example: "Direct hiring & referrals",
    icon: Briefcase,
  },
  {
    title: "Partnerships & Growth",
    description:
      "Launch targeted collaboration sequences with scheduled delays, queue tracking, and AI reply triage.",
    example: "Co-marketing & sponsorships",
    icon: Handshake,
  },
];

export default function PlatformDetails() {
  return (
    <>
      {/* How It Works Deep-Dive */}
      <section className="py-14 sm:py-20 lg:py-24 bg-surface-900 text-white border-t border-white/10">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-10 lg:px-12">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
              How ColdMailerAI handles the heavy lifting
            </h2>
            <p className="mt-3 text-sm sm:text-base text-gray-400">
              Built around protected mailbox sending, automated follow-ups, and fast reply triage.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Pillar 1: Multi-Mailbox Deliverability */}
            <article className="lt-card-lift group rounded-xl border border-white/10 bg-surface-950 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface-900 text-brand-300 transition-colors group-hover:border-brand/50 group-hover:bg-brand/10">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <h3 className="text-base font-medium text-white">
                    Protected Mailbox Sending
                  </h3>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-gray-400">
                  Connect Google, Microsoft, or custom SMTP accounts with connection testing and daily send limits to protect sender reputation.
                </p>
              </div>

              <div className="mt-6 space-y-2 rounded-lg border border-white/10 bg-surface-900 p-3.5 text-xs">
                {[
                  { label: "Gmail (OAuth)", quota: "32 / 150" },
                  { label: "Outlook (OAuth)", quota: "48 / 150" },
                  { label: "Custom SMTP", quota: "Verified" },
                ].map((mb) => (
                  <div
                    key={mb.label}
                    className="flex items-center justify-between border-b border-white/5 pb-2 last:border-b-0 last:pb-0"
                  >
                    <span className="flex items-center gap-2 text-gray-200">
                      <Mail className="h-3.5 w-3.5 text-emerald-400" />
                      {mb.label}
                    </span>
                    <span className="font-mono text-[11px] text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> {mb.quota}
                    </span>
                  </div>
                ))}
              </div>
            </article>

            {/* Pillar 2: Auto-Pausing Sequences */}
            <article className="lt-card-lift group rounded-xl border border-white/10 bg-surface-950 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface-900 text-brand-300 transition-colors group-hover:border-brand/50 group-hover:bg-brand/10">
                    <PauseCircle className="h-4 w-4" />
                  </span>
                  <h3 className="text-base font-medium text-white">
                    Auto-Pause on Reply
                  </h3>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-gray-400">
                  Schedule multi-step sequences with custom day delays. The moment a prospect replies, remaining follow-ups are automatically cancelled.
                </p>
              </div>

              <div className="mt-6 space-y-2 rounded-lg border border-white/10 bg-surface-900 p-3.5 text-xs">
                {[
                  { step: "Day 0", label: "Intro email dispatched", badge: "Sent", color: "text-gray-300" },
                  { step: "Day 2", label: "Prospect replied", badge: "Detected", color: "text-emerald-400" },
                  { step: "Day 3", label: "Follow-up skipped", badge: "Paused", color: "text-brand-300" },
                ].map((row) => (
                  <div
                    key={row.step}
                    className="flex items-center justify-between border-b border-white/5 pb-2 last:border-b-0 last:pb-0"
                  >
                    <span className="text-gray-200">
                      <span className="font-mono text-[11px] text-gray-500 mr-2">{row.step}</span>
                      {row.label}
                    </span>
                    <span className={`font-mono text-[11px] ${row.color}`}>{row.badge}</span>
                  </div>
                ))}
              </div>
            </article>

            {/* Pillar 3: AI Reply Classification */}
            <article className="lt-card-lift group rounded-xl border border-white/10 bg-surface-950 p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface-900 text-brand-300 transition-colors group-hover:border-brand/50 group-hover:bg-brand/10">
                    <Inbox className="h-4 w-4" />
                  </span>
                  <h3 className="text-base font-medium text-white">
                    AI Reply Classification
                  </h3>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-gray-400">
                  Sync replies across mailboxes into one inbox. AI tags intent automatically and drafts contextual responses in one click.
                </p>
              </div>

              <div className="mt-6 space-y-2 rounded-lg border border-white/10 bg-surface-900 p-3.5 text-xs">
                {[
                  { tag: "Meeting Request", count: "4", pill: "bg-emerald-500/10 text-emerald-300" },
                  { tag: "Interested", count: "7", pill: "bg-brand/20 text-brand-200" },
                  { tag: "Out of Office", count: "3", pill: "bg-amber-400/10 text-amber-300" },
                ].map((item) => (
                  <div
                    key={item.tag}
                    className="flex items-center justify-between border-b border-white/5 pb-2 last:border-b-0 last:pb-0"
                  >
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${item.pill}`}>
                      {item.tag}
                    </span>
                    <span className="font-mono text-[11px] text-gray-300 inline-flex items-center gap-1">
                      {item.count} threads
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Built For / Use Cases — Editorial Split + Hairline 2x2 Matrix */}
      <section className="py-14 sm:py-20 lg:py-24 bg-surface-950 text-white border-t border-white/10">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-10 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Intro Column */}
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
                Built for every outreach workflow
              </h2>
              <p className="text-sm sm:text-base text-gray-400 leading-relaxed">
                Whether you send ten tailored emails a week or run multi-step campaigns at scale.
              </p>

              <div className="pt-4 border-t border-white/10 space-y-2 text-xs font-mono text-gray-400">
                <div className="flex items-center justify-between">
                  <span>Workflows supported</span>
                  <span className="text-white">04</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Shared workspace</span>
                  <span className="text-brand-300">CRM + AI + Sequences</span>
                </div>
              </div>
            </div>

            {/* Right 2x2 Hairline Matrix */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 rounded-xl border border-white/10 bg-surface-900 overflow-hidden">
              {USE_CASES.map((item, idx) => {
                const Icon = item.icon;
                const borderClasses = [
                  idx === 0 ? "border-b sm:border-r border-white/10" : "",
                  idx === 1 ? "border-b border-white/10" : "",
                  idx === 2 ? "border-b sm:border-b-0 sm:border-r border-white/10" : "",
                ]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <article
                    key={item.title}
                    className={`group p-6 sm:p-7 flex flex-col justify-between transition-colors hover:bg-white/[0.03] ${borderClasses}`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface-950 text-brand-300 group-hover:border-brand/40 transition-colors">
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="font-mono text-xs text-gray-500">
                          0{idx + 1}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-medium text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm leading-relaxed text-gray-400">
                        {item.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-3 border-t border-white/5 flex items-center justify-between">
                      <span className="font-mono text-[11px] text-brand-300">
                        {item.example}
                      </span>
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-300/60 group-hover:bg-brand-300 transition-colors" />
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
