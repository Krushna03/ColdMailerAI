import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  LayoutDashboard,
  Users,
  Workflow,
  Mail,
  Inbox,
  History,
  UserRound,
  Settings,
  Sparkles,
  CreditCard,
  ArrowRight,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "../ui/dialog";
import { cn } from "../../lib/utils";

interface SearchCommand {
  id: string;
  label: string;
  description: string;
  to: string;
  group: "Pages" | "Actions";
  icon: React.ComponentType<{ className?: string }>;
  keywords?: string;
}

const COMMANDS: SearchCommand[] = [
  {
    id: "generate-email",
    label: "Generate Email",
    description: "Draft a personalized cold email with AI",
    to: "/generate-email",
    group: "Actions",
    icon: Sparkles,
    keywords: "ai write compose draft new email",
  },
  {
    id: "add-lead",
    label: "Import or Manage Contacts",
    description: "Open your contacts list and CSV import",
    to: "/dashboard/leads",
    group: "Actions",
    icon: Users,
    keywords: "leads csv import contacts audience",
  },
  {
    id: "connect-mailbox",
    label: "Connect Email Account",
    description: "Add Gmail, Outlook, or SMTP mailboxes",
    to: "/dashboard/mailboxes",
    group: "Actions",
    icon: Mail,
    keywords: "smtp gmail outlook sender mailbox",
  },
  {
    id: "home",
    label: "Dashboard",
    description: "Workspace overview and sending quota",
    to: "/dashboard",
    group: "Pages",
    icon: LayoutDashboard,
    keywords: "home overview stats",
  },
  {
    id: "campaigns",
    label: "Campaigns",
    description: "Multi-step outreach sequences",
    to: "/dashboard/sequences",
    group: "Pages",
    icon: Workflow,
    keywords: "sequences follow-up automation",
  },
  {
    id: "inbox",
    label: "Inbox & Replies",
    description: "Read and respond to prospect replies",
    to: "/dashboard/inbox",
    group: "Pages",
    icon: Inbox,
    keywords: "messages replies threads",
  },
  {
    id: "batches",
    label: "Bulk Email History",
    description: "View previous batch generations",
    to: "/dashboard/batches",
    group: "Pages",
    icon: History,
    keywords: "batch history logs",
  },
  {
    id: "profile",
    label: "Sender Profile",
    description: "Configure your pitch and proof points",
    to: "/dashboard/profile",
    group: "Pages",
    icon: UserRound,
    keywords: "account pitch signature sender",
  },
  {
    id: "billing",
    label: "Plans & Billing",
    description: "Usage limits, invoices, and upgrades",
    to: "/dashboard/settings?tab=billing",
    group: "Pages",
    icon: CreditCard,
    keywords: "pricing upgrade subscription plan",
  },
  {
    id: "settings",
    label: "Settings",
    description: "Workspace preferences and configuration",
    to: "/dashboard/settings",
    group: "Pages",
    icon: Settings,
    keywords: "preferences config",
  },
];

interface GlobalSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GlobalSearchDialog({ open, onOpenChange }: GlobalSearchDialogProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    return COMMANDS.filter((item) => {
      const hay = `${item.label} ${item.description} ${item.keywords ?? ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = (item: SearchCommand) => {
    onOpenChange(false);
    navigate(item.to);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSelect(filtered[activeIndex]);
    }
  };

  const groups: Array<"Actions" | "Pages"> = ["Actions", "Pages"];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-[94vw] p-0 gap-0 overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-elev-3">
        <DialogTitle className="sr-only">Search workspace</DialogTitle>

        <div className="flex items-center gap-2.5 border-b border-border px-4 h-12">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Jump to a page or action..."
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none border-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2 custom-scroll">
          {filtered.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-foreground">No results found</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try searching for contacts, campaigns, mailboxes, or billing.
              </p>
            </div>
          ) : (
            groups.map((group) => {
              const items = filtered.filter((c) => c.group === group);
              if (!items.length) return null;
              return (
                <div key={group} className="mb-2 last:mb-0">
                  <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group}
                  </p>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const flatIndex = filtered.indexOf(item);
                      const isActive = flatIndex === activeIndex;
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(flatIndex)}
                          onClick={() => handleSelect(item)}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                            isActive
                              ? "bg-accent text-foreground"
                              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border",
                              isActive
                                ? "border-brand/30 bg-brand/10 text-brand"
                                : "border-border bg-background text-muted-foreground"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-foreground">
                              {item.label}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {item.description}
                            </p>
                          </div>
                          {isActive && (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span>Use arrow keys to navigate</span>
          <span className="font-mono">Enter to open · Esc to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
