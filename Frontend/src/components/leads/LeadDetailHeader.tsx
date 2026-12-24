import { CalendarPlus, Mail, Send, Sparkles } from "lucide-react";
import { Button } from "../ui/button";
import {
  statusBadgeClass,
  statusLabel,
  getLeadCompanyName,
  getLeadJobTitle,
} from "./leadUtils";

interface LeadDetailHeaderProps {
  lead: {
    name?: string;
    status?: string;
    company?: any;
    jobTitle?: string;
    role?: string;
    email?: string;
    [key: string]: any;
  };
  onAddFollowUp?: () => void;
  onGenerate?: () => void;
  onOpenContextualAI?: () => void;
  onMarkLatestSent?: () => void;
  isGenerating?: boolean;
  isMarkingSent?: boolean;
  canMarkLatestSent?: boolean;
}

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function LeadDetailHeader({
  lead,
  onAddFollowUp,
  onGenerate,
  onOpenContextualAI,
  onMarkLatestSent,
  isGenerating,
  isMarkingSent,
  canMarkLatestSent,
}: LeadDetailHeaderProps) {
  const companyName = getLeadCompanyName(lead?.company);
  const jobTitle = getLeadJobTitle(lead);

  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-elev-1 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-muted/70 font-mono text-sm font-semibold text-foreground">
          {getInitials(lead.name)}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">
              {lead.name}
            </h2>
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${statusBadgeClass(
                lead.status
              )}`}
            >
              {statusLabel(lead.status)}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {[jobTitle, companyName].filter(Boolean).join(" · ") || "No company or role yet"}
            {lead.email ? (
              <span className="font-mono"> · {lead.email}</span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onAddFollowUp}
          className="h-8 gap-1.5 rounded-md border-border bg-card px-3 text-xs font-medium text-foreground shadow-none hover:bg-accent hover:text-foreground"
        >
          <CalendarPlus className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
          Add follow-up
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!canMarkLatestSent || isMarkingSent}
          onClick={onMarkLatestSent}
          className="h-8 gap-1.5 rounded-md border-border bg-card px-3 text-xs font-medium text-foreground shadow-none hover:bg-accent hover:text-foreground disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
          {isMarkingSent ? "Marking..." : "Mark latest sent"}
        </Button>
        {onOpenContextualAI && (
          <Button
            type="button"
            variant="outline"
            onClick={onOpenContextualAI}
            className="h-8 gap-1.5 rounded-md border-brand/30 bg-brand/5 px-3 text-xs font-semibold text-brand shadow-none hover:bg-brand/10 hover:text-brand"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            AI Email Writer
          </Button>
        )}
        <Button
          type="button"
          disabled={isGenerating}
          onClick={onGenerate}
          className="h-8 gap-1.5 rounded-md bg-brand px-3.5 text-xs font-semibold text-white shadow-none hover:bg-brand-400"
        >
          <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
          {isGenerating ? "Generating..." : "Generate email"}
        </Button>
      </div>
    </section>
  );
}
