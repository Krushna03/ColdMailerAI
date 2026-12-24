import { NavLink, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  ChevronDown,
  CreditCard,
  Mail,
  MoreHorizontal,
  Plus,
  Users,
  Workflow,
  Upload,
  Sparkles,
  FileText,
  TrendingUp,
} from "lucide-react";
import Seo from "../components/common/Seo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../components/ui/tooltip";
import { useLeads } from "../hooks/useLeads";
import { useEmailHistory } from "../hooks/useEmail";
import { usePlanUsage } from "../hooks/usePlanUsage";
import { getUserData } from "../utils";
import { getLeadCompanyName, getLeadJobTitle } from "../components/leads/leadUtils";
import { computeSenderProfileCompleteness } from "../types/user";

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Dashboard() {
  const navigate = useNavigate();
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
  const totalContacts = firstLeadPage?.total ?? 0;
  const recentLeads = firstLeadPage?.leads?.slice(0, 5) ?? [];
  const recentEmails = emailData?.pages?.[0]?.emails?.slice(0, 5) ?? [];

  const monthly = planUsage?.usage?.monthlyEmailGenerations;
  const limit = monthly?.limit;
  const used = monthly?.used ?? 0;
  const remaining = typeof limit === "number" ? Math.max(limit - used, 0) : null;
  const usagePercent =
    typeof limit === "number" && limit > 0
      ? Math.min(100, Math.round((used / limit) * 100))
      : 0;

  const resetDate = monthly?.windowEnd ? new Date(monthly.windowEnd) : null;
  const resetLabel = resetDate
    ? resetDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })
    : null;

  const completeness = computeSenderProfileCompleteness(user?.senderProfile);

  const planDisplayName = (() => {
    const name = (user?.planName || "Free").trim();
    return /plan$/i.test(name) ? name : `${name} plan`;
  })();

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="min-h-full bg-background font-sans text-foreground">
      <Seo title="Dashboard" path="/dashboard" noIndex />

      {/* Sticky h-[50px] sub-header */}
      <div className="sticky top-0 z-20 flex h-[50px] items-center justify-between gap-3 border-b border-border bg-card px-3 sm:px-4 lg:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="text-[15px] font-semibold tracking-tight text-foreground sm:text-base">
            Home
          </h1>
          <span className="hidden h-3.5 w-px bg-border sm:inline-block" />
          <span className="hidden font-mono text-xs text-muted-foreground tabular-nums sm:inline-block">
            {todayLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                Quick actions
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-52 rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-elev-2"
            >
              <DropdownMenuItem
                onClick={() => navigate("/dashboard/leads")}
                className="cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium focus:bg-accent"
              >
                <Upload className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Import contacts (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate("/dashboard/sequences")}
                className="cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium focus:bg-accent"
              >
                <Workflow className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Create campaign
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => navigate("/dashboard/mailboxes")}
                className="cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium focus:bg-accent"
              >
                <Mail className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Connect email account
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-border" />
              <DropdownMenuItem
                onClick={() => navigate("/dashboard/settings?tab=billing")}
                className="cursor-pointer rounded-md px-2.5 py-2 text-xs font-medium focus:bg-accent"
              >
                <CreditCard className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                Manage plan & billing
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <NavLink
            to="/generate-email"
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            Generate Email
          </NavLink>
        </div>
      </div>

      {/* Main dashboard canvas */}
      <div className="w-full space-y-5 px-3 pb-12 pt-5 sm:px-4 lg:px-5">
        {/* Two-column enterprise widget row */}
        <section className="grid gap-5 lg:grid-cols-2">
          {/* Audience & Usage Widget */}
          <article className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-elev-1">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                  Audience & Usage
                </h2>
              </div>
              <NavLink
                to="/dashboard/leads"
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Manage contacts
                <ArrowRight className="h-3 w-3 text-muted-foreground" strokeWidth={1.75} />
              </NavLink>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="cursor-default rounded-lg border border-transparent bg-muted/70 px-4 py-3.5 transition-colors hover:border-border">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Total contacts
                    </p>
                    {leadsLoading ? (
                      <div className="mt-2 h-7 w-14 animate-pulse rounded bg-border" />
                    ) : (
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="font-mono text-2xl font-semibold leading-none tracking-tight text-foreground tabular-nums">
                          {totalContacts}
                        </span>
                        {totalContacts > 0 && (
                          <TrendingUp
                            className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                            strokeWidth={2}
                          />
                        )}
                      </div>
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-[220px] text-xs">
                  Active contacts saved across all your outreach lists.
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="cursor-default rounded-lg border border-border/80 bg-card px-4 py-3.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                      Generated this month
                    </p>
                    {usageLoading ? (
                      <div className="mt-2 h-7 w-14 animate-pulse rounded bg-border" />
                    ) : (
                      <div className="mt-1.5 flex items-baseline gap-2">
                        <span className="font-mono text-2xl font-semibold leading-none tracking-tight text-foreground tabular-nums">
                          {used}
                        </span>
                      </div>
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-[220px] text-xs">
                  AI-personalized emails generated during your current billing cycle.
                </TooltipContent>
              </Tooltip>
            </div>

            <div className="my-4 border-t border-border/70" />

            <div className="mt-auto space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">Monthly generation quota</span>
                <span className="font-mono text-muted-foreground tabular-nums">
                  {usageLoading
                    ? "—"
                    : typeof limit === "number"
                    ? `${used} / ${limit} used`
                    : "Unlimited"}
                </span>
              </div>
              {typeof limit === "number" && (
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-brand transition-all duration-300"
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
              )}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>
                  {remaining === null
                    ? "No monthly cap on your plan"
                    : `${remaining} remaining`}
                </span>
                {resetLabel && <span>Resets {resetLabel}</span>}
              </div>
            </div>
          </article>

          {/* Outreach Setup Widget */}
          <article className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-elev-1">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                Outreach Setup
              </h2>
              <div className="flex items-center gap-1">
                <NavLink
                  to="/dashboard/settings?tab=billing"
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  {planDisplayName}
                  <ArrowRight className="h-3 w-3 text-muted-foreground" strokeWidth={1.75} />
                </NavLink>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      aria-label="Outreach setup options"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-44 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-elev-2"
                  >
                    <DropdownMenuItem
                      onClick={() => navigate("/dashboard/profile")}
                      className="cursor-pointer rounded-md text-xs focus:bg-accent"
                    >
                      Edit sender profile
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate("/dashboard/settings")}
                      className="cursor-pointer rounded-md text-xs focus:bg-accent"
                    >
                      Workspace settings
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <NavLink
                to="/dashboard/mailboxes"
                className="group flex items-center gap-3 rounded-lg border border-border bg-card p-3.5 transition-all hover:border-neutral-300 hover:bg-accent/50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/60 text-muted-foreground transition-colors group-hover:border-brand/30 group-hover:text-brand">
                  <Mail className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-foreground">Email Accounts</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Gmail, Outlook, SMTP
                  </p>
                </div>
              </NavLink>

              <NavLink
                to="/dashboard/sequences"
                className="group flex items-center gap-3 rounded-lg border border-border bg-card p-3.5 transition-all hover:border-neutral-300 hover:bg-accent/50"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/60 text-muted-foreground transition-colors group-hover:border-brand/30 group-hover:text-brand">
                  <Workflow className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-foreground">Campaigns</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    Multi-step sequences
                  </p>
                </div>
              </NavLink>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3.5 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Sender profile completeness</span>
              </div>
              <NavLink
                to="/dashboard/profile"
                className="inline-flex items-center gap-2 font-mono font-semibold text-foreground transition-colors hover:text-brand tabular-nums"
              >
                <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-muted sm:inline-block">
                  <span
                    className="block h-full rounded-full bg-brand"
                    style={{ width: `${completeness.percent}%` }}
                  />
                </span>
                {completeness.percent}%
              </NavLink>
            </div>
          </article>
        </section>

        {/* Recent Activity Split Panels */}
        <section className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Recent Contacts */}
          <article className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-elev-1">
            <div className="flex items-center justify-between border-b border-border/70 px-5 py-3.5">
              <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                Recent Contacts
              </h2>
              <NavLink
                to="/dashboard/leads"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-brand-400"
              >
                View all
                <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
              </NavLink>
            </div>

            <div className="divide-y divide-border/60">
              {leadsLoading ? (
                <div className="space-y-3 p-5">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="h-8 w-8 shrink-0 rounded-full bg-muted" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3.5 w-32 rounded bg-muted" />
                        <div className="h-3 w-48 rounded bg-muted/70" />
                      </div>
                      <div className="h-3 w-28 rounded bg-muted/70" />
                    </div>
                  ))}
                </div>
              ) : leadsError ? (
                <p className="p-5 text-xs text-destructive">Could not load contacts.</p>
              ) : recentLeads.length ? (
                recentLeads.map((lead: any) => (
                  <NavLink
                    key={lead._id}
                    to={`/dashboard/leads/${lead._id}`}
                    className="group flex min-w-0 items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-accent/50"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/80 bg-muted/70 font-mono text-[11px] font-semibold text-foreground/80">
                        {getInitials(lead.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-foreground transition-colors group-hover:text-brand">
                          {lead.name}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {[getLeadJobTitle(lead), getLeadCompanyName(lead.company)]
                            .filter(Boolean)
                            .join(" at ") || "No company listed"}
                        </p>
                      </div>
                    </div>
                    <span className="max-w-[180px] truncate font-mono text-[11px] text-muted-foreground">
                      {lead.email || "—"}
                    </span>
                  </NavLink>
                ))
              ) : (
                <div className="px-5 py-10 text-center">
                  <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Users className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <p className="text-[13px] font-medium text-foreground">No contacts yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Import a CSV or add contacts to launch your first campaign.
                  </p>
                  <NavLink
                    to="/dashboard/leads"
                    className="mt-3.5 inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    Add contacts
                  </NavLink>
                </div>
              )}
            </div>
          </article>

          {/* Recent Generated Emails */}
          <article className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-elev-1">
            <div className="flex items-center justify-between border-b border-border/70 px-5 py-3.5">
              <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                Recent Generated Emails
              </h2>
              <NavLink
                to="/generate-email"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand transition-colors hover:text-brand-400"
              >
                Generate new
                <ArrowRight className="h-3 w-3" strokeWidth={1.75} />
              </NavLink>
            </div>

            <div className="divide-y divide-border/60">
              {emailsLoading ? (
                <div className="space-y-3 p-5">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                      <div className="h-8 w-8 shrink-0 rounded-md bg-muted" />
                      <div className="h-3.5 flex-1 rounded bg-muted" />
                    </div>
                  ))}
                </div>
              ) : emailsError ? (
                <p className="p-5 text-xs text-destructive">
                  Could not load email history.
                </p>
              ) : recentEmails.length ? (
                recentEmails.map((email: any) => (
                  <NavLink
                    key={email._id}
                    to={`/email/history/${email._id}`}
                    className="group flex min-w-0 items-center gap-3 px-5 py-3 transition-colors hover:bg-accent/50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border/80 bg-muted/60 text-muted-foreground transition-colors group-hover:border-brand/30 group-hover:text-brand">
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                    <p className="min-w-0 flex-1 truncate text-[13px] text-foreground transition-colors group-hover:text-brand">
                      {email.prompt}
                    </p>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground/70 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                      strokeWidth={1.75}
                    />
                  </NavLink>
                ))
              ) : (
                <div className="px-5 py-10 text-center">
                  <div className="mx-auto mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                  </div>
                  <p className="text-[13px] font-medium text-foreground">
                    No generated emails yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Write a prompt and generate your first personalized cold email.
                  </p>
                  <NavLink
                    to="/generate-email"
                    className="mt-3.5 inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-400"
                  >
                    Generate email
                  </NavLink>
                </div>
              )}
            </div>
          </article>
        </section>
      </div>
    </div>
  );
}
