import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Copy,
  Inbox,
  Mail,
  PauseCircle,
  Send,
  Sparkles,
  Users,
  Workflow,
} from "lucide-react";

type ShowcaseTab = "generator" | "contacts" | "campaigns" | "inbox";

interface TabItem {
  id: ShowcaseTab;
  label: string;
  icon: typeof Sparkles;
  route: string;
}

const TABS: TabItem[] = [
  { id: "generator", label: "AI Studio", icon: Sparkles, route: "/generate-email" },
  { id: "contacts", label: "Contacts CRM", icon: Users, route: "/dashboard/leads" },
  { id: "campaigns", label: "Campaigns", icon: Workflow, route: "/dashboard/sequences" },
  { id: "inbox", label: "AI Inbox", icon: Inbox, route: "/dashboard/inbox" },
];

export default function PlatformShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("generator");
  const currentTab = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <div className="w-full">
      {/* User-Controlled Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5 sm:mb-6">
        <div
          role="tablist"
          aria-label="ColdMailerAI admin modules"
          className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1.5 rounded-2xl sm:rounded-full border border-white/10 bg-surface-900 p-1"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`lt-btn-press inline-flex items-center justify-center gap-2 rounded-xl sm:rounded-full px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium min-h-[38px] ${
                  isActive
                    ? "bg-brand text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* <span className="hidden md:inline-flex items-center gap-2 font-mono text-xs text-gray-400">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          app.coldmailer.ai{currentTab.route}
        </span> */}
      </div>

      {/* App Shell Frame */}
      <div className="rounded-xl border border-white/15 bg-surface-900 overflow-hidden">
        {/* Top Window Chrome */}
        <div className="flex items-center justify-between border-b border-white/10 bg-surface-950 px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          </div>
          {/* <div className="rounded-md border border-white/10 bg-surface-900 px-3 py-0.5 text-[11px] font-mono text-gray-400">
            app.coldmailer.ai{currentTab.route}
          </div> */}
          {/* <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Synced
          </div> */}
        </div>

        {/* Workspace Body */}
        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] lg:min-h-[380px]">
          {/* Mini Sidebar */}
          <aside className="hidden lg:flex flex-col justify-between border-r border-white/10 bg-surface-900 p-4 text-left">
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-2 pb-3 border-b border-white/5">
                <img
                  src="/white-logo.png"
                  alt="ColdMailerAI"
                  className="h-5 w-5 rounded"
                />
                <span className="text-xs font-semibold text-white">ColdMailerAI</span>
              </div>

              <div className="space-y-1">
                {TABS.map((nav) => {
                  const NavIcon = nav.icon;
                  const active = activeTab === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => setActiveTab(nav.id)}
                      className={`w-full flex items-center justify-between rounded-md px-2.5 py-2 text-xs font-medium transition-colors ${
                        active
                          ? "bg-white/10 text-white"
                          : "text-gray-400 hover:bg-white/5 hover:text-gray-200"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <NavIcon className={`h-3.5 w-3.5 ${active ? "text-brand-300" : ""}`} />
                        {nav.label}
                      </span>
                      {nav.id === "inbox" && (
                        <span className="rounded-full bg-brand/25 px-1.5 py-0.5 text-[10px] font-mono text-brand-200">
                          4
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-md border border-white/10 bg-surface-950 p-2.5 space-y-1">
                <div className="flex items-center justify-between text-[10px] text-gray-400">
                  <span>Mailbox</span>
                  <span className="text-emerald-400 font-mono font-medium">Gmail</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-gray-200 truncate">
                  <Mail className="h-3 w-3 text-emerald-400 shrink-0" />
                  alex@acme.io
                </div>
                <div className="text-[10px] font-mono text-gray-400">
                  32 / 150 sent today
                </div>
              </div>

              <div className="rounded-md border border-white/10 bg-surface-950 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-gray-400">Monthly Quota</span>
                  <span className="text-white font-medium">84 / 100</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-[84%] rounded-full bg-brand" />
                </div>
              </div>
            </div>
          </aside>

          {/* Main Interactive Panel */}
          <div key={activeTab} className="p-5 sm:p-6 text-left animate-fade-up bg-surface-950/60">
            {activeTab === "generator" && (
              <div className="grid gap-5 md:grid-cols-2 h-full">
                <div className="rounded-lg border border-white/10 bg-surface-900 p-4 flex flex-col justify-between space-y-4">
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2">
                      <span className="font-semibold text-white">Campaign Context</span>
                      <span className="font-mono text-[11px] text-brand-300">Batch · 42 leads</span>
                    </div>

                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-gray-400">Recipient</span>
                      <span className="font-mono text-white">Maya Lin · VP Growth</span>
                    </div>

                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-gray-400">Company</span>
                      <span className="text-gray-200">Linearly (Series A SaaS)</span>
                    </div>

                    <div className="flex justify-between border-b border-white/5 pb-2">
                      <span className="text-gray-400">Goal</span>
                      <span className="text-gray-200">Book 15-min outbound audit</span>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span className="text-gray-400">Tone</span>
                      <div className="flex items-center gap-1">
                        {["Direct", "Persuasive", "Friendly"].map((tone) => (
                          <span
                            key={tone}
                            className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                              tone === "Direct"
                                ? "bg-brand text-white"
                                : "bg-white/5 text-gray-400"
                            }`}
                          >
                            {tone}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-white/5">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-gray-400">Batch Generation</span>
                      <span className="text-emerald-400 font-medium">42 / 42 personalized</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full w-full rounded-full bg-brand" />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-surface-900 p-4 flex flex-col justify-between space-y-3">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">Generated Output</span>
                      <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-mono text-emerald-300">
                        Revision 1 / 3
                      </span>
                    </div>

                    <div className="rounded-md border border-white/5 bg-surface-950 p-3 space-y-1">
                      <p className="text-[11px] font-mono text-gray-400">
                        Subject:{" "}
                        <span className="text-white font-sans font-medium">
                          Quick idea for Linearly&apos;s Q2 outbound
                        </span>
                      </p>
                      <p className="text-[11px] font-mono text-gray-400">
                        Preheader:{" "}
                        <span className="text-gray-300 font-sans">
                          Auto-pausing follow-ups for Series A teams
                        </span>
                      </p>
                    </div>

                    <p className="text-xs leading-relaxed text-gray-300">
                      Hi Maya, noticed Linearly just expanded into mid-market sales. Most teams scaling outbound at that stage lose 30%+ replies to generic follow-ups.
                      <br />
                      <br />
                      We built an AI outreach workflow that personalizes from lead context and pauses sequences the moment a prospect replies. Open to a 10-min look Thursday?
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-2.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-gray-400">
                      <Copy className="h-3 w-3" /> Copy / Export
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 font-medium text-white">
                      <Send className="h-3 w-3" /> Send via Gmail
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "contacts" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-white font-medium">
                      SaaS Founders (48)
                    </span>
                    <span className="rounded-full border border-white/10 px-3 py-1 text-gray-400">
                      Series A (64)
                    </span>
                    <span className="hidden sm:inline-flex rounded-full border border-white/10 px-3 py-1 text-gray-400">
                      All Contacts (312)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-white/15 bg-surface-900 px-3 py-1 text-[11px] text-gray-200 font-medium">
                      Batch Generate
                    </span>
                    <span className="rounded-full bg-brand px-3 py-1 text-[11px] font-medium text-white">
                      + Import CSV
                    </span>
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-surface-900 overflow-hidden">
                  <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-white/10 bg-surface-950 px-4 py-2 text-[11px] font-medium text-gray-400">
                    <span>Contact</span>
                    <span className="hidden sm:inline">Role &amp; Company</span>
                    <span className="hidden sm:inline">Deliverability</span>
                    <span className="text-right">Stage</span>
                  </div>
                  {[
                    { name: "Maya Lin", email: "maya@linearly.io", role: "VP Growth · Linearly", mx: "Valid · MX OK", status: "Replied" },
                    { name: "Devon Brooks", email: "devon@stackflow.dev", role: "CTO · Stackflow", mx: "Valid · MX OK", status: "Step 2 / 3" },
                    { name: "Priya Nair", email: "priya@cloudgrid.ai", role: "Head of Ops · CloudGrid", mx: "Valid · MX OK", status: "Draft Ready" },
                    { name: "Liam Chen", email: "liam@metricly.co", role: "Founder · Metricly", mx: "Catch-all", status: "Queued" },
                  ].map((lead) => (
                    <div
                      key={lead.email}
                      className="grid grid-cols-2 sm:grid-cols-4 items-center gap-2 border-b border-white/5 px-4 py-2.5 text-xs last:border-b-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-white truncate">{lead.name}</p>
                        <p className="font-mono text-[11px] text-gray-400 truncate">{lead.email}</p>
                      </div>
                      <span className="hidden sm:inline text-gray-300 truncate">{lead.role}</span>
                      <span className="hidden sm:inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px]">
                        <CheckCircle2 className="h-3 w-3 shrink-0" /> {lead.mx}
                      </span>
                      <div className="text-right">
                        <span className="inline-flex rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-gray-200">
                          {lead.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "campaigns" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-surface-900 px-4 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-white">Q2 Founder Outreach Sequence</p>
                    <p className="text-[11px] font-mono text-gray-400">Sender: alex@acme.io (Gmail)</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Auto-Pause Enabled
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: "Enrolled", value: "248" },
                    { label: "Sent Today", value: "64 / 150" },
                    { label: "Replies", value: "19 (7.6%)" },
                    { label: "Auto-Paused", value: "19" },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-lg border border-white/10 bg-surface-900 p-3">
                      <p className="text-[11px] text-gray-400">{stat.label}</p>
                      <p className="mt-1 text-sm sm:text-base font-semibold font-mono text-white">
                        {stat.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  {[
                    { step: "Step 1 · Day 0", title: "Personalized Intro Email", meta: "248 sent · 61% open rate", status: "Completed", icon: Send },
                    { step: "Step 2 · Wait 3 days", title: "Case Study Follow-up", meta: "164 sent · Skipped 19 replied leads", status: "Active", icon: PauseCircle },
                    { step: "Step 3 · Wait 5 days", title: "Breakup & Calendar Link", meta: "72 queued · Auto-pauses on reply", status: "Scheduled", icon: Calendar },
                  ].map((s) => {
                    const StepIcon = s.icon;
                    return (
                      <div
                        key={s.step}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-surface-900 px-4 py-2.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="rounded-md bg-brand/15 p-1.5 text-brand-300 shrink-0">
                            <StepIcon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {s.step}: {s.title}
                            </p>
                            <p className="text-[11px] font-mono text-gray-400 truncate">{s.meta}</p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-emerald-400 shrink-0 ml-2">
                          {s.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === "inbox" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-white font-medium">
                      All (18)
                    </span>
                    <span className="rounded-full border border-white/10 px-3 py-1 text-emerald-300 font-medium">
                      Meeting (4)
                    </span>
                    <span className="rounded-full border border-white/10 px-3 py-1 text-brand-200">
                      Interested (7)
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-gray-400">
                    Synced 1m ago · Sequence auto-paused
                  </span>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      sender: "Maya Lin",
                      email: "maya@linearly.io",
                      snippet: "Thursday at 2pm EST works well. Send over an invite and I'll loop in our SDR lead.",
                      tag: "Meeting Request",
                      tagClass: "bg-emerald-500/10 text-emerald-300",
                    },
                    {
                      sender: "Marcus Vance",
                      email: "marcus@finops.co",
                      snippet: "Interesting timing, we are evaluating outbound tools next week. Can you share pricing?",
                      tag: "Interested",
                      tagClass: "bg-brand/20 text-brand-200",
                    },
                    {
                      sender: "Elena Rostova",
                      email: "elena@verge.ai",
                      snippet: "Automatic reply: I am out of office until Monday and will respond when I return.",
                      tag: "Out of Office",
                      tagClass: "bg-amber-400/10 text-amber-300",
                    },
                  ].map((msg) => (
                    <div
                      key={msg.sender}
                      className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-surface-900 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-white">{msg.sender}</span>
                          <span className="hidden sm:inline font-mono text-[10px] text-gray-500">
                            {msg.email}
                          </span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${msg.tagClass}`}>
                            {msg.tag}
                          </span>
                        </div>
                        <p className="text-xs text-gray-400 truncate mt-0.5">{msg.snippet}</p>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-brand-300">
                        Draft AI Reply
                      </span>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-brand/30 bg-brand/10 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-brand-200">
                      AI Suggested Reply to Maya Lin
                    </p>
                    <p className="text-xs text-gray-200 truncate">
                      &ldquo;Great, sending the calendar invite for Thursday at 2:00 PM EST now. Looking forward to it!&rdquo;
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-brand px-3.5 py-1 text-[11px] font-medium text-white text-center">
                    Send Reply
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
