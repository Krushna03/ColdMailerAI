import { ArrowRight, CreditCard, Mail, Infinity as InfinityIcon, Users } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useSelector } from "react-redux";
import Seo from "../components/common/Seo";
import { useLeads } from "../hooks/useLeads";
import { useEmailHistory } from "../hooks/useEmail";
import { usePlanUsage } from "../hooks/usePlanUsage";
import { getUserData } from "../utils";
import { getLeadCompanyName, getLeadJobTitle } from "../components/leads/leadUtils";
import { computeSenderProfileCompleteness } from "../types/user";

const quickActions = [
  {
    title: "Contacts",
    description: "Import spreadsheets and organize your outreach contacts.",
    to: "/dashboard/leads",
  },
  {
    title: "Campaigns",
    description: "Schedule multi-step emails that pause when someone replies.",
    to: "/dashboard/sequences",
  },
  {
    title: "Email Accounts",
    description: "Connect your Gmail, Outlook, or custom mailboxes for sending.",
    to: "/dashboard/mailboxes",
  },
  {
    title: "Plans & Billing",
    description: "Review your email sending limits, usage history, and tier upgrades.",
    to: "/dashboard/settings?tab=billing",
  },
];

export default function Dashboard() {
  const storedUser = getUserData();
  const reduxUser = useSelector((state: any) => state.auth.userData);
  const user = reduxUser || storedUser;
  const userId = user?._id || null;

  const { data: leadsData, isLoading: leadsLoading, isError: leadsError } = useLeads();
  const {
    data: emailData,
    isLoading: emailsLoading,
    isError: emailsError,
  } = useEmailHistory(userId);
  const { planUsage, usageLoading } = usePlanUsage();

  const firstLeadPage = leadsData?.pages?.[0];
  const recentLeads = firstLeadPage?.leads?.slice(0, 5) ?? [];
  const recentEmails = emailData?.pages?.[0]?.emails?.slice(0, 5) ?? [];
  const monthly = planUsage?.usage?.monthlyEmailGenerations;
  const limit = monthly?.limit;
  const used = monthly?.used ?? 0;
  const remaining = typeof limit === "number" ? Math.max(limit - used, 0) : "Unlimited";
  const resetDate = monthly?.windowEnd ? new Date(monthly.windowEnd) : null;
  const resetLabel = resetDate
    ? `Resets on ${resetDate.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      })}`
    : null;

  const summaryCards = [
    {
      label: "Total contacts",
      value: leadsLoading ? null : firstLeadPage?.total ?? 0,
      detail: "Saved in your list",
      icon: Users,
    },
    {
      label: "Generated this month",
      value: usageLoading ? null : used,
      detail: resetLabel || "Monthly email drafts created",
      icon: Mail,
    },
    {
      label: "Remaining quota",
      value: usageLoading ? null : remaining,
      detail:
        typeof limit === "number"
          ? `of ${limit} monthly${resetLabel ? ` · ${resetLabel}` : ""}`
          : resetLabel || "No monthly limit",
      icon: InfinityIcon,
    },
    {
      label: "Current plan",
      value: user?.planName || "Free",
      detail: user?.isPaidUser ? "Paid tier active" : "Free starter tier",
      icon: CreditCard,
    },
  ];

  return (
    <div className="min-w-0 max-w-full space-y-5 font-sans">
      <Seo title="Dashboard" path="/dashboard" noIndex />

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Outreach Dashboard
          </h1>
          <p className="mt-1 max-w-xl text-sm text-gray-400">
            Monitor your contacts, email sending limits, and outreach campaigns.
          </p>
        </div>
        <NavLink
          to="/generate-email"
          className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-400 shadow-none"
        >
          Generate Email
        </NavLink>
      </section>

      {(() => {
        const completeness = computeSenderProfileCompleteness(user?.senderProfile);
        if (!user || completeness.percent >= 80) return null;
        return (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-brand/25 bg-brand/5 px-4 py-2.5">
            <div className="min-w-0 flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-brand-300 tabular-nums shrink-0">
                {completeness.percent}%
              </span>
              <p className="text-xs text-gray-300 truncate">
                Sender profile incomplete. Add your pitch &amp; proof point for sharper AI emails with zero placeholders.
              </p>
            </div>
            <NavLink
              to="/dashboard/profile"
              className="text-xs font-semibold text-brand-300 hover:text-white whitespace-nowrap shrink-0"
            >
              Complete Profile →
            </NavLink>
          </div>
        );
      })()}

      <section className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const SummaryIcon = card.icon;
          return (
            <article
              key={card.label}
              className="rounded-lg border border-white/10 bg-surface-900 px-4 py-2"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">{card.label}</p>
                <span className="rounded-md bg-white/5 p-1.5 text-gray-300 border border-white/5">
                  <SummaryIcon className="h-3.5 w-3.5" />
                </span>
              </div>
              {card.value === null ? (
                <div className="mt-1.5 h-6 w-20 animate-pulse rounded bg-white/10" aria-label="Loading metric" />
              ) : (
                <p className="mt-1 text-base sm:text-lg font-semibold text-white tracking-tight font-mono tabular-nums">{card.value}</p>
              )}
              <p className="mt-0.5 text-xs text-gray-400">{card.detail}</p>
            </article>
          );
        })}
      </section>

      <section>
        <h2 className="mb-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Quick actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => {
            return (
              <NavLink
                key={action.to}
                to={action.to}
                className="group rounded-lg border border-white/10 bg-surface-900 p-4 transition hover:border-white/20 hover:bg-white/5"
              >
                <p className="mt-1 text-[15px] font-semibold text-white">{action.title}</p>
                <p className="mt-1 text-xs sm:text-[13px] leading-relaxed text-gray-400">{action.description}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-brand-300 group-hover:text-white">
                  Open <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </NavLink>
            );
          })}
        </div>
      </section>

      <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
        <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-surface-950">
            <h2 className="text-sm sm:text-[15px] font-semibold text-white">Recent Contacts</h2>
            <NavLink to="/dashboard/leads" className="text-xs sm:text-sm font-medium text-brand-300 hover:text-white">
              View all
            </NavLink>
          </div>
          <div className="divide-y divide-white/5">
            {leadsLoading ? (
              <p className="p-4 text-xs sm:text-sm text-gray-400">Loading contacts...</p>
            ) : leadsError ? (
              <p className="p-4 text-xs sm:text-sm text-red-400">Could not load contacts.</p>
            ) : recentLeads.length ? (
              recentLeads.map((lead: any) => (
                <NavLink
                  key={lead._id}
                  to={`/dashboard/leads/${lead._id}`}
                  className="group flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-medium text-white group-hover:text-brand-300 transition-colors">{lead.name}</p>
                    <p className="truncate text-xs text-gray-400">
                      {[getLeadJobTitle(lead), getLeadCompanyName(lead.company)].filter(Boolean).join(" at ") || "No company listed"}
                    </p>
                  </div>
                  <span className="min-w-0 truncate text-xs sm:text-[13px] text-gray-400 font-mono">
                    {lead.email || "—"}
                  </span>
                </NavLink>
              ))
            ) : (
              <p className="p-4 text-xs sm:text-sm text-gray-400">No contacts found yet. Add or import your first contact.</p>
            )}
          </div>
        </article>

        <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-surface-950">
            <h2 className="text-sm sm:text-[15px] font-semibold text-white">Recent Generated Emails</h2>
            <NavLink to="/generate-email" className="text-xs sm:text-sm font-medium text-brand-300 hover:text-white">
              Generate new
            </NavLink>
          </div>
          <div className="divide-y divide-white/5">
            {emailsLoading ? (
              <p className="p-4 text-xs sm:text-sm text-gray-400">Loading emails...</p>
            ) : emailsError ? (
              <p className="p-4 text-xs sm:text-sm text-red-400">Could not load email history.</p>
            ) : recentEmails.length ? (
              recentEmails.map((email: any) => (
                <NavLink
                  key={email._id}
                  to={`/email/history/${email._id}`}
                  className="flex min-w-0 items-center gap-4 px-5 py-3 transition hover:bg-white/5"
                >
                  <p className="min-w-0 flex-1 truncate text-xs sm:text-[13px] text-gray-200">
                    {email.prompt}
                  </p>
                  <ArrowRight className="h-4 w-4 shrink-0 text-gray-500" />
                </NavLink>
              ))
            ) : (
              <p className="p-4 text-xs sm:text-sm text-gray-400">No AI emails generated yet.</p>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
