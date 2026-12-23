import React, { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Inbox,
  Sparkles,
  Calendar,
  AlertTriangle,
  Clock,
  UserX,
  XCircle,
  ShieldAlert,
  Search,
  RefreshCw,
  Mail,
  User,
  ExternalLink,
  Bot,
  Copy,
  Check,
  Loader2,
  MessageSquare,
  Building2,
  ThumbsUp,
  ArrowRight,
  Lightbulb,
  CornerUpLeft,
  ChevronDown,
  Send,
  X,
} from "lucide-react";
import Seo from "../components/common/Seo";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  useInboundEmails,
  useInboundStats,
  useMarkInboundRead,
  useReclassifyReply,
  useSimulateReply,
  useSyncInboundReplies,
  useInboundRealtimeEvents,
  useSilentInboundSync,
  useThreadSentEmails,
  ThreadSentMessage,
} from "../hooks/useInbound";
import { useLeads } from "../hooks/useLeads";
import { useMailboxes } from "../hooks/useMailboxes";
import { useConversationAIDrafts } from "../hooks/useAIIntelligence";
import { useToast } from "../hooks/use-toast";
import { api } from "../utils";
import { InboundEmail, ReplyCategory } from "../types/inbound";
import { ContextualAIGeneratorModal } from "../components/email/ContextualAIGeneratorModal";

// Refined enterprise semantic badges matching ColdMailer design system
const CATEGORY_CONFIG: Record<
  ReplyCategory,
  {
    label: string;
    badgeClass: string;
    icon: React.ReactNode;
  }
> = {
  interested: {
    label: "Interested",
    badgeClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    icon: <ThumbsUp className="h-3 w-3 text-emerald-400 shrink-0" />,
  },
  meeting_request: {
    label: "Meeting Request",
    badgeClass: "bg-brand/10 text-brand-300 border-brand/20",
    icon: <Calendar className="h-3 w-3 text-brand-300 shrink-0" />,
  },
  objection: {
    label: "Objection",
    badgeClass: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    icon: <AlertTriangle className="h-3 w-3 text-amber-400 shrink-0" />,
  },
  out_of_office: {
    label: "Out of Office",
    badgeClass: "bg-sky-500/10 text-sky-400 border-sky-500/20",
    icon: <Clock className="h-3 w-3 text-sky-400 shrink-0" />,
  },
  wrong_person: {
    label: "Wrong Person",
    badgeClass: "bg-orange-500/10 text-orange-400 border-orange-500/20",
    icon: <UserX className="h-3 w-3 text-orange-400 shrink-0" />,
  },
  not_interested: {
    label: "Not Interested",
    badgeClass: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    icon: <XCircle className="h-3 w-3 text-rose-400 shrink-0" />,
  },
  unsubscribe: {
    label: "Unsubscribe",
    badgeClass: "bg-red-500/10 text-red-400 border-red-500/20",
    icon: <ShieldAlert className="h-3 w-3 text-red-400 shrink-0" />,
  },
  neutral: {
    label: "General Inquiry",
    badgeClass: "bg-white/5 text-gray-300 border-white/10",
    icon: <MessageSquare className="h-3 w-3 text-gray-400 shrink-0" />,
  },
  unknown: {
    label: "Unclassified",
    badgeClass: "bg-white/5 text-gray-400 border-white/10",
    icon: <Bot className="h-3 w-3 text-gray-400 shrink-0" />,
  },
};

// Enterprise timestamp formatter (Superhuman/Linear style)
function formatInboundDate(dateString: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }

  const isThisYear = date.getFullYear() === now.getFullYear();
  if (isThisYear) {
    return date.toLocaleDateString([], { month: "short", day: "numeric" });
  }

  return date.toLocaleDateString([], { month: "short", day: "numeric", year: "2-digit" });
}

// Helper to clean quote markers like leading '>' from lines
const cleanQuoteMarkers = (text: string) => {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*>+\s?/, ""))
    .join("\n");
};

// Helper to strip injected unsubscribe footers and long tracking URLs from display
const stripTrackingAndUnsubscribe = (text: string) => {
  if (!text) return "";
  return text
    .replace(
      /(?:\r?\n)*If you no longer wish to receive these emails,\s*you can unsubscribe[\s\S]*?(?:<\/?https?:\/\/[^\s>]+>?|https?:\/\/\S+)[.\s]*/gi,
      ""
    )
    .replace(
      /(?:\r?\n)*<?https?:\/\/[^\s>]*\/api\/v1\/track\/(?:click|open|unsubscribe)[^\s>]*>?[.\s]*/gi,
      ""
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

// Helper to separate new response from quoted thread
const splitEmailThread = (body: string) => {
  if (!body) return { mainText: "", quotedText: "" };
  // Match Gmail/Outlook quote headers even when "wrote:" wraps onto the next line
  const quotePattern =
    /(?:\r?\n\r?\n|\r?\n)(?:On\s+[\s\S]{10,220}?wrote\s*:|-{2,}\s*Original Message\s*-{2,}|>{1,}\s*)/i;
  const match = body.match(quotePattern);
  if (match && typeof match.index === "number" && match.index > 0) {
    const mainText = stripTrackingAndUnsubscribe(body.slice(0, match.index));
    const rawQuoted = body.slice(match.index + match[0].length).trim();
    return {
      mainText,
      quotedText: stripTrackingAndUnsubscribe(cleanQuoteMarkers(rawQuoted)),
    };
  }
  return { mainText: stripTrackingAndUnsubscribe(body), quotedText: "" };
};

type FilterTab = "all" | "unread" | "opportunities" | "objections";

export default function InboxReplies() {
  const [searchParams] = useSearchParams();
  const urlEmailId = searchParams.get("emailId");

  const [selectedFilterTab, setSelectedFilterTab] = useState<FilterTab>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedEmailId, setSelectedEmailId] = useState<string | null>(urlEmailId);
  const [simulateModalOpen, setSimulateModalOpen] = useState(false);
  const [aiReplyModalOpen, setAiReplyModalOpen] = useState(false);
  const [showQuotedThread, setShowQuotedThread] = useState(false);
  const [showSummaryCard, setShowSummaryCard] = useState(true);
  const [copiedBody, setCopiedBody] = useState(false);
  const [quickReplyOpen, setQuickReplyOpen] = useState(false);
  const [quickReplyText, setQuickReplyText] = useState("");
  const [quickReplyMailboxId, setQuickReplyMailboxId] = useState("");
  const [isSendingQuickReply, setIsSendingQuickReply] = useState(false);
  const { toast } = useToast();
  const { data: allMailboxes = [] } = useMailboxes();
  const activeMailboxes = useMemo(
    () =>
      allMailboxes
        .filter((m) => m.status === "active")
        .sort((a, b) => (a.provider === "gmail" ? -1 : b.provider === "gmail" ? 1 : 0)),
    [allMailboxes]
  );

  useEffect(() => {
    if (urlEmailId) {
      setSelectedEmailId(urlEmailId);
    }
  }, [urlEmailId]);

  // Simulation form state
  const [simLeadId, setSimLeadId] = useState("");
  const [simSubject, setSimSubject] = useState("Re: Outreach proposal");
  const [simBody, setSimBody] = useState(
    "Hi, thanks for reaching out. We are very interested in exploring this! Could you share pricing details and a 15-minute intro link?"
  );

  const { data: stats, isLoading: isStatsLoading, refetch: refetchStats } = useInboundStats();

  // Determine query parameters based on active tab & category select
  const queryCategory = useMemo(() => {
    if (selectedCategory !== "all") return selectedCategory;
    if (selectedFilterTab === "opportunities") return "interested,meeting_request";
    if (selectedFilterTab === "objections") return "objection,wrong_person";
    return undefined;
  }, [selectedCategory, selectedFilterTab]);

  const queryIsRead = useMemo(() => {
    if (selectedFilterTab === "unread") return false;
    return undefined;
  }, [selectedFilterTab]);

  const {
    data: inboundData,
    isLoading: isEmailsLoading,
    isFetching: isEmailsFetching,
    refetch: refetchEmails,
  } = useInboundEmails({
    category: queryCategory,
    isRead: queryIsRead,
    search: searchTerm || undefined,
    limit: 50,
  });

  const { data: leadsData } = useLeads({});
  const leads = leadsData?.pages.flatMap((p) => p.leads) || [];

  const markReadMutation = useMarkInboundRead();
  const reclassifyMutation = useReclassifyReply();
  const simulateMutation = useSimulateReply();
  const syncRepliesMutation = useSyncInboundReplies();
  const silentSyncMutation = useSilentInboundSync();

  // Real-time SSE updates when push webhook or backend poller detects a reply
  useInboundRealtimeEvents(true);

  // Auto-sync on Inbox open + every 20s while tab stays open/visible
  useEffect(() => {
    let lastSyncAt = 0;
    const MIN_GAP_MS = 15_000;

    const triggerSilentSync = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastSyncAt < MIN_GAP_MS) return;
      lastSyncAt = now;
      silentSyncMutation.mutate();
    };

    triggerSilentSync();
    const intervalId = setInterval(triggerSilentSync, 20_000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        triggerSilentSync();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const inboundEmails = inboundData?.inboundEmails || [];

  // Group replies into single Gmail-style conversation threads
  const conversationThreads = useMemo(() => {
    const normalizeSubject = (subject?: string) =>
      (subject || "")
        .replace(/^(re|fwd|fw):\s*/gi, "")
        .replace(/^(re|fwd|fw):\s*/gi, "")
        .trim()
        .toLowerCase();

    const getGroupKey = (email: InboundEmail) => {
      if (email.threadId) return `thread:${email.threadId}`;
      const participant =
        email.leadId?._id || (email.from?.email || "unknown").toLowerCase().trim();
      const subj = normalizeSubject(email.subject) || email._id;
      return `conv:${participant}:${subj}`;
    };

    const map = new Map<string, InboundEmail[]>();
    for (const email of inboundEmails) {
      const key = getGroupKey(email);
      const list = map.get(key) || [];
      list.push(email);
      map.set(key, list);
    }

    return Array.from(map.entries())
      .map(([key, msgs]) => {
        const chronological = [...msgs].sort(
          (a, b) => new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime()
        );
        const latestEmail = chronological[chronological.length - 1];
        const unreadMessages = chronological.filter((m) => !m.isRead);
        return {
          key,
          messages: chronological,
          latestEmail,
          hasUnread: unreadMessages.length > 0,
          unreadCount: unreadMessages.length,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.latestEmail.receivedAt).getTime() -
          new Date(a.latestEmail.receivedAt).getTime()
      );
  }, [inboundEmails]);

  // Pick matching thread or first thread by default
  const activeThread =
    conversationThreads.find(
      (t) =>
        t.latestEmail._id === selectedEmailId ||
        t.messages.some((m) => m._id === selectedEmailId)
    ) ||
    conversationThreads[0] ||
    null;

  const activeEmail = activeThread?.latestEmail || null;

  const activeConversationKey = activeThread?.key;

  const activeLeadId =
    typeof activeEmail?.leadId === "string"
      ? activeEmail.leadId
      : activeEmail?.leadId?._id;

  const { data: activeConversationDrafts = [] } = useConversationAIDrafts(activeConversationKey);
  const { data: sentThreadEmails = [] } = useThreadSentEmails(activeLeadId);

  const combinedTimeline = useMemo(() => {
    if (!activeThread) return [];
    const normSubj = (s?: string) =>
      (s || "")
        .replace(/^(re|fwd|fw):\s*/gi, "")
        .replace(/^(re|fwd|fw):\s*/gi, "")
        .trim()
        .toLowerCase();

    const activeNormSubject = normSubj(activeThread.latestEmail.subject);
    const threadSendJobIds = new Set(
      activeThread.messages.map((m) => m.sendJobId).filter(Boolean)
    );
    const threadEmailIds = new Set(
      activeThread.messages.map((m) => m.emailId).filter(Boolean)
    );

    const matchingSent = sentThreadEmails
      .filter((sent) => {
        if (sent.sendJobId && threadSendJobIds.has(sent.sendJobId)) return true;
        if (sent.emailId && threadEmailIds.has(sent.emailId)) return true;
        const sentNorm = normSubj(sent.subject);
        if (!activeNormSubject || !sentNorm || sent.subject === "(No Subject)") return true;
        return sentNorm === activeNormSubject;
      })
      .map((s) => ({ ...s }));

    // Fallback: extract quoted initial email body from the reply if sent entry is empty or missing
    const firstQuoted = activeThread.messages
      .map((m) => splitEmailThread(m.bodyText || "").quotedText)
      .find((q) => Boolean(q && q.trim()));

    const cleanSubject =
      activeThread.latestEmail.subject?.replace(/^(re|fwd|fw):\s*/gi, "").trim() ||
      "(No Subject)";

    const populatedSent: ThreadSentMessage[] = [];
    let usedQuotedFallback = false;

    for (const s of matchingSent) {
      if (s.bodyText && s.bodyText.trim()) {
        populatedSent.push(s);
      } else if (firstQuoted && !usedQuotedFallback) {
        usedQuotedFallback = true;
        populatedSent.push({
          ...s,
          subject: s.subject && s.subject !== "(No Subject)" ? s.subject : cleanSubject,
          bodyText: firstQuoted,
        });
      }
    }

    if (populatedSent.length === 0 && firstQuoted) {
      const earliestInboundTime = new Date(activeThread.messages[0].receivedAt).getTime();
      populatedSent.push({
        _id: `quoted:${activeThread.key}`,
        direction: "outbound",
        source: "direct",
        subject: cleanSubject,
        bodyText: firstQuoted,
        to: activeThread.messages[0].from.email || "",
        from: {
          name: "You",
          email: activeThread.messages[0].to || "You",
        },
        sentAt: new Date(earliestInboundTime - 1000).toISOString(),
      });
    }

    type TimelineEntry =
      | { kind: "inbound"; timestamp: string; item: InboundEmail }
      | { kind: "outbound"; timestamp: string; item: ThreadSentMessage };

    const entries: TimelineEntry[] = [
      ...activeThread.messages.map((m) => ({
        kind: "inbound" as const,
        timestamp: m.receivedAt,
        item: m,
      })),
      ...populatedSent.map((s) => ({
        kind: "outbound" as const,
        timestamp: s.sentAt,
        item: s,
      })),
    ];

    entries.sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    return entries;
  }, [activeThread, sentThreadEmails]);

  const [expandedMessageIds, setExpandedMessageIds] = useState<Record<string, boolean>>({});

  const handleSelectThread = (thread: (typeof conversationThreads)[number]) => {
    setSelectedEmailId(thread.latestEmail._id);
    setExpandedMessageIds({});
    setShowQuotedThread(false);
    setShowSummaryCard(true);
    setCopiedBody(false);
    for (const msg of thread.messages) {
      if (!msg.isRead) {
        markReadMutation.mutate({ id: msg._id, isRead: true });
      }
    }
  };

  const handleRefresh = () => {
    refetchEmails();
    refetchStats();
  };

  const handleCopyBody = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedBody(true);
    setTimeout(() => setCopiedBody(false), 2000);
  };

  const handleSimulateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simLeadId && !simBody) return;

    await simulateMutation.mutateAsync({
      leadId: simLeadId || undefined,
      subject: simSubject,
      bodyText: simBody,
    });

    setSimulateModalOpen(false);
  };

  const handleQuickReplySend = async () => {
    if (!activeEmail) return;
    const body = quickReplyText.trim();
    if (!body) return;
    const targetMailboxId =
      quickReplyMailboxId ||
      (
        activeMailboxes.find((m) => m.provider === "gmail") ||
        activeMailboxes.find((m) => m.isDefault) ||
        activeMailboxes[0]
      )?._id;
    if (!targetMailboxId) {
      toast({
        title: "No active mailbox",
        description: "Connect an active email account before replying.",
        variant: "destructive",
      });
      return;
    }

    const baseSubject = (activeEmail.subject || "Follow-up").trim();
    const replySubject = /^re:/i.test(baseSubject) ? baseSubject : `Re: ${baseSubject}`;
    const escapedHtml = body
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br/>");

    setIsSendingQuickReply(true);
    try {
      await api.post(`/api/v1/mailboxes/${targetMailboxId}/send`, {
        to: activeEmail.from.email,
        subject: replySubject,
        text: body,
        html: `<p>${escapedHtml}</p>`,
        leadId: activeEmail.leadId?._id || undefined,
      });
      toast({
        title: "Reply sent",
        description: `Sent to ${activeEmail.from.email}.`,
      });
      setQuickReplyText("");
      setQuickReplyOpen(false);
      refetchEmails();
    } catch (err: any) {
      toast({
        title: "Failed to send reply",
        description: err?.response?.data?.message || err.message || "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingQuickReply(false);
    }
  };

  return (
    <div className="min-w-0 max-w-full space-y-4 font-sans">
      <Seo
        title="Inbox & Replies | ColdMailerAI"
        description="Track contact replies, view AI-detected intent, and pause campaigns automatically."
      />

      {/* Top Header Bar */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl flex items-center gap-2.5">
            <span>Inbox & Replies</span>
          </h1>
          <p className="mt-1 max-w-xl text-sm text-gray-400">
            See who replied, understand their intent, and draft AI-assisted follow-ups.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isEmailsFetching}
            title="Reload saved replies from ColdMailerAI"
            className="h-8 px-3 text-xs sm:text-[13px] font-medium rounded-md border border-white/15 bg-surface-900 text-white hover:bg-white/5 transition-colors shadow-none inline-flex items-center gap-1.5"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-gray-400 ${
                isEmailsFetching ? "animate-spin text-brand" : ""
              }`}
            />
            Refresh
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => syncRepliesMutation.mutate()}
            disabled={syncRepliesMutation.isPending}
            title="Check Gmail/Outlook now for new incoming replies"
            className="h-8 px-3 text-xs sm:text-[13px] font-medium rounded-md border border-brand/30 bg-brand/10 text-brand-300 hover:bg-brand/20 transition-colors shadow-none inline-flex items-center gap-1.5"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-brand-300 ${
                syncRepliesMutation.isPending ? "animate-spin" : ""
              }`}
            />
            {syncRepliesMutation.isPending ? "Syncing..." : "Sync Replies"}
          </Button>

          {!((stats?.total ?? 0) > 0 || inboundEmails.length > 0) && (
            <Button
              type="button"
              size="sm"
              onClick={() => setSimulateModalOpen(true)}
              className="h-8 px-3.5 text-xs sm:text-[13px] font-semibold rounded-md bg-brand text-white hover:bg-brand-400 transition shadow-none"
            >
              Test Incoming Reply
            </Button>
          )}
        </div>
      </section>

      {/* Gmail Read Scope Notice if Re-auth is required */}
      {syncRepliesMutation.data?.reauthRequired?.length > 0 && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-start sm:items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold text-white">Gmail Read Permission Required: </span>
              Your connected Gmail mailbox was authorized prior to read syncing. To pull replies directly from Gmail, please reconnect it to approve email read permissions.
            </div>
          </div>
          <Button
            asChild
            size="sm"
            className="bg-amber-500 hover:bg-amber-600 text-white font-medium h-7 text-xs shrink-0 rounded-md shadow-none"
          >
            <Link to="/dashboard/mailboxes">Reconnect Account</Link>
          </Button>
        </div>
      )}

      {/* Triage Tabs & Filter Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Segmented Control Tabs */}
        <div className="inline-flex items-center rounded-lg border border-white/10 bg-surface-900 p-0.5 overflow-x-auto max-w-full">
          {[
            { id: "all" as FilterTab, label: "All Messages", count: stats?.total },
            { id: "unread" as FilterTab, label: "Unread", count: stats?.unreadCount },
            {
              id: "opportunities" as FilterTab,
              label: "Opportunities",
              count: (stats?.categories?.interested ?? 0) + (stats?.categories?.meeting_request ?? 0),
            },
            {
              id: "objections" as FilterTab,
              label: "Objections",
              count: (stats?.categories?.objection ?? 0) + (stats?.categories?.wrong_person ?? 0),
            },
          ].map((tab) => {
            const isActive = selectedFilterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setSelectedFilterTab(tab.id);
                  setSelectedCategory("all");
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-white/10 text-white font-semibold"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === "number" && tab.count > 0 && (
                  <span
                    className={`text-[11px] font-mono px-1.5 py-0.5 rounded-full tabular-nums ${
                      isActive ? "bg-brand text-white" : "bg-white/10 text-gray-300"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Secondary Category Filter & Search */}
        <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
          <Select
            value={selectedCategory}
            onValueChange={(val) => {
              setSelectedCategory(val);
              if (val === "interested" || val === "meeting_request") {
                setSelectedFilterTab("opportunities");
              } else if (val === "objection") {
                setSelectedFilterTab("objections");
              } else if (val === "all") {
                setSelectedFilterTab("all");
              }
            }}
          >
            <SelectTrigger className="h-8 w-44 text-xs bg-surface-900 border-white/15 text-white rounded-md">
              <SelectValue placeholder="Filter category..." />
            </SelectTrigger>
            <SelectContent className="bg-surface-950 border-white/15 text-white">
              <SelectItem value="all" className="text-xs">All Categories</SelectItem>
              <SelectItem value="interested" className="text-xs">Interested</SelectItem>
              <SelectItem value="meeting_request" className="text-xs">Meeting Request</SelectItem>
              <SelectItem value="objection" className="text-xs">Objection</SelectItem>
              <SelectItem value="out_of_office" className="text-xs">Out of Office</SelectItem>
              <SelectItem value="wrong_person" className="text-xs">Wrong Person</SelectItem>
              <SelectItem value="not_interested" className="text-xs">Not Interested</SelectItem>
              <SelectItem value="unsubscribe" className="text-xs">Unsubscribe</SelectItem>
              <SelectItem value="neutral" className="text-xs">General Inquiry</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Search sender, email, subject..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 bg-surface-900 border-white/15 text-xs text-white h-8 rounded-md focus:border-brand"
            />
          </div>
        </div>
      </section>

      {/* Two-Pane Master-Detail Inbox View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 h-auto lg:h-[calc(100dvh-340px)] min-h-[560px]">
        {/* Left Pane: Email Thread List (4 cols) */}
        <div className="lg:col-span-4 rounded-lg border border-white/10 bg-surface-900 flex flex-col overflow-hidden shadow-none h-full min-h-0">
          <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-surface-950 shrink-0">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
              Conversations ({conversationThreads.length})
            </span>
            {isEmailsFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/5 custom-scroll">
            {isEmailsLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="animate-pulse space-y-2 p-3 rounded-md bg-white/[0.02]">
                    <div className="flex items-center justify-between">
                      <div className="h-3 w-28 bg-white/10 rounded" />
                      <div className="h-2.5 w-12 bg-white/10 rounded" />
                    </div>
                    <div className="h-3.5 w-40 bg-white/10 rounded" />
                    <div className="h-2.5 w-full bg-white/5 rounded" />
                    <div className="h-4 w-20 bg-white/10 rounded-full mt-2" />
                  </div>
                ))}
              </div>
            ) : conversationThreads.length === 0 ? (
              <div className="p-10 text-center text-gray-400">
                <Inbox className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-xs font-semibold text-white">No replies found</p>
                <p className="text-[11px] text-gray-400 mt-1 max-w-xs mx-auto text-pretty">
                  Prospect replies will appear here automatically with AI intent detection and suggested next steps.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSimulateModalOpen(true)}
                  className="mt-4 h-8 px-3 text-xs font-medium border border-white/15 bg-surface-900 text-white hover:bg-white/5 shadow-none transition-colors"
                >
                  Test Incoming Reply
                </Button>
              </div>
            ) : (
              conversationThreads.map((thread) => {
                const email = thread.latestEmail;
                const config =
                  CATEGORY_CONFIG[email.classification?.category] || CATEGORY_CONFIG.unknown;
                const isSelected = activeThread?.key === thread.key;
                const companyName =
                  typeof email.leadId?.company === "object"
                    ? email.leadId.company?.name
                    : email.leadId?.company || "";

                return (
                  <div
                    key={thread.key}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectThread(thread)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectThread(thread);
                      }
                    }}
                    className={`p-3.5 cursor-pointer transition-colors border-l-2 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50 ${
                      isSelected
                        ? "bg-white/5 border-brand"
                        : "border-transparent hover:bg-white/[0.03]"
                    }`}
                  >
                    {/* Top Row: Sender + Company + Thread Count + Timestamp + Unread Dot */}
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-xs truncate ${
                            !thread.hasUnread
                              ? "text-gray-300 font-medium"
                              : "text-white font-semibold"
                          }`}
                        >
                          {email.from.name || email.from.email}
                        </span>
                        {thread.messages.length > 1 && (
                          <span className="text-[11px] font-mono text-gray-400 shrink-0 tabular-nums">
                            ({thread.messages.length})
                          </span>
                        )}
                        {companyName && (
                          <span className="text-[11px] text-gray-400 truncate max-w-[110px] hidden sm:inline">
                            · {companyName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-gray-400 whitespace-nowrap font-mono tabular-nums">
                          {formatInboundDate(email.receivedAt)}
                        </span>
                        {thread.hasUnread && (
                          <span
                            title="New unread reply"
                            className="h-2 w-2 rounded-full bg-brand shrink-0 -mt-1"
                          />
                        )}
                      </div>
                    </div>

                    {/* Middle Row: Subject Line */}
                    <p
                      className={`text-xs truncate mb-1 ${
                        isSelected ? "text-white font-medium" : "text-gray-200"
                      }`}
                    >
                      {email.subject || "(No Subject)"}
                    </p>

                    {/* Snippet Row */}
                    <p className="text-[11px] text-gray-400 truncate leading-relaxed">
                      {splitEmailThread(email.bodyText || "").mainText ||
                        email.bodyText ||
                        "No preview text"}
                    </p>

                    {/* Bottom Metadata: Status Pill + Sequence Tag */}
                    <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${config.badgeClass}`}
                      >
                        {config.icon}
                        <span>{config.label}</span>
                      </span>

                      {email.sequenceId && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-mono text-gray-400 bg-surface-950 border border-white/5 truncate max-w-[130px]">
                          {email.sequenceId.name}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Conversation & Action Surface (8 cols) */}
        <div className="lg:col-span-8 rounded-lg border border-white/10 bg-surface-900 flex flex-col overflow-hidden shadow-none h-full min-h-0">
          {activeEmail ? (
            <>
              {/* Thread Header Toolbar */}
              <div className="px-4 py-3 border-b border-white/10 bg-surface-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-[13px] font-semibold text-white truncate">
                      {activeEmail.from.name || activeEmail.from.email}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                        CATEGORY_CONFIG[activeEmail.classification?.category]?.badgeClass || CATEGORY_CONFIG.unknown.badgeClass
                      }`}
                    >
                      <span>{CATEGORY_CONFIG[activeEmail.classification?.category]?.label || CATEGORY_CONFIG.unknown.label}</span>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-gray-400 truncate mt-0.5">
                    <span className="font-mono">{activeEmail.from.email}</span>
                    {(typeof activeEmail.leadId?.company === "object"
                      ? activeEmail.leadId.company?.name
                      : activeEmail.leadId?.company) && (
                      <>
                        <span className="text-gray-600">·</span>
                        <span className="text-gray-300 truncate text-[11px] flex items-center gap-1 font-medium">
                          <Building2 className="h-3 w-3 text-gray-400 shrink-0" />
                          {typeof activeEmail.leadId?.company === "object"
                            ? activeEmail.leadId.company?.name
                            : activeEmail.leadId?.company}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setAiReplyModalOpen(true)}
                    className="h-7 px-2.5 text-[11px] font-semibold rounded-md bg-brand text-white hover:bg-brand-400 transition shadow-none inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="h-3 w-3" />
                    {activeConversationDrafts.length > 0 ? "View AI Reply" : "Draft AI Reply"}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => reclassifyMutation.mutate(activeEmail._id)}
                    disabled={reclassifyMutation.isPending}
                    title="Re-run AI intent detection"
                    className="h-7 px-2 text-[11px] font-medium rounded-md border border-white/15 bg-surface-900/60 text-white hover:bg-white/5 transition-colors shadow-none inline-flex items-center gap-1.5"
                  >
                    <RefreshCw
                      className={`h-3 w-3 text-gray-400 ${
                        reclassifyMutation.isPending ? "animate-spin text-brand" : ""
                      }`}
                    />
                    Reclassify
                  </Button>

                  {activeEmail.leadId?._id && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-[11px] font-medium rounded-md border border-white/15 bg-surface-900/60 text-white hover:bg-white/5 transition-colors shadow-none inline-flex items-center gap-1.5"
                    >
                      <Link to={`/dashboard/leads/${activeEmail.leadId._id}`}>
                        <User className="h-3 w-3 text-gray-400" />
                        Profile
                      </Link>
                    </Button>
                  )}

                  {activeEmail.sequenceId?._id && (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="h-7 px-2 text-[11px] font-medium rounded-md border border-white/15 bg-surface-900/60 text-white hover:bg-white/5 transition-colors shadow-none inline-flex items-center gap-1"
                    >
                      <Link to={`/dashboard/sequences/${activeEmail.sequenceId._id}`}>
                        <ExternalLink className="h-2.5 w-2.5 text-gray-400" />
                        Campaign
                      </Link>
                    </Button>
                  )}
                </div>
              </div>

              {/* Scrollable Content: Summary Card + Message Card */}
              <div className="flex-1 min-h-0 p-2 space-y-3 overflow-y-auto custom-scroll">
                {/* Summary Card */}
                {showSummaryCard && activeEmail.classification?.summary && (
                  <div className="rounded-lg border border-brand/20 bg-brand/5 p-3 text-white shadow-none space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-brand-300 shrink-0" />
                        <h3 className="text-xs font-semibold text-white tracking-tight">Summary</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSummaryCard(false)}
                        className="text-gray-400 hover:text-white transition-colors p-0.5 rounded"
                        title="Dismiss summary"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>

                    <p className="text-[11px] text-gray-300 leading-relaxed font-sans">
                      {activeEmail.classification.summary}
                    </p>

                    {activeEmail.classification?.suggestedAction && (
                      <div className="flex items-center gap-2 rounded-md bg-surface-900 border border-white/10 px-2.5 py-1.5 text-[11px]">
                        <Lightbulb className="h-3 w-3 text-amber-400 shrink-0" />
                        <div className="flex items-center gap-1.5 min-w-0 truncate">
                          <span className="font-semibold text-white shrink-0 text-[11px]">
                            Next <span className="text-brand-300 font-semibold">Action:</span>
                          </span>
                          <span className="text-gray-300 truncate text-[11px]">
                            {activeEmail.classification.suggestedAction}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Gmail-Style Two-Way Chronological Conversation Thread (Sent + Replies) */}
                <div className="space-y-2.5">
                  {combinedTimeline.map((entry, idx, arr) => {
                    const msg = entry.item;
                    const isOutbound = entry.kind === "outbound";
                    const isLatestMsg = idx === arr.length - 1;
                    const isExpanded = isLatestMsg || Boolean(expandedMessageIds[msg._id]);
                    const { mainText, quotedText } = splitEmailThread(msg.bodyText || "");
                    const senderLabel = isOutbound
                      ? msg.from?.name || "You"
                      : msg.from.name || msg.from.email;

                    if (!isExpanded) {
                      return (
                        <button
                          key={msg._id}
                          type="button"
                          onClick={() =>
                            setExpandedMessageIds((prev) => ({ ...prev, [msg._id]: true }))
                          }
                          className={`w-full text-left rounded-lg border px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                            isOutbound
                              ? "border-brand/25 bg-brand/5 hover:bg-brand/10"
                              : "border-white/10 bg-surface-950 hover:bg-white/5"
                          }`}
                        >
                          <div className="min-w-0 flex items-center gap-2">
                            {isOutbound && (
                              <span className="inline-flex items-center rounded-full bg-brand/15 px-1.5 py-0.5 text-[11px] font-semibold text-brand-300 uppercase shrink-0">
                                Sent
                              </span>
                            )}
                            <span className="text-xs font-medium text-white shrink-0">
                              {senderLabel}
                            </span>
                            <span className="text-[11px] text-gray-400 truncate">
                              {mainText || msg.bodyText || "No preview text"}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-gray-400 shrink-0">
                            {formatInboundDate(entry.timestamp)}
                          </span>
                        </button>
                      );
                    }

                    return (
                      <div
                        key={msg._id}
                        className={`rounded-lg border p-4 space-y-3 ${
                          isOutbound
                            ? "border-brand/25 bg-brand/5"
                            : "border-white/10 bg-surface-950"
                        }`}
                      >
                        <div
                          role={!isLatestMsg ? "button" : undefined}
                          tabIndex={!isLatestMsg ? 0 : undefined}
                          aria-expanded={!isLatestMsg ? true : undefined}
                          onClick={() => {
                            if (!isLatestMsg) {
                              setExpandedMessageIds((prev) => ({ ...prev, [msg._id]: false }));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (!isLatestMsg && (e.key === "Enter" || e.key === " ")) {
                              e.preventDefault();
                              setExpandedMessageIds((prev) => ({ ...prev, [msg._id]: false }));
                            }
                          }}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2.5 border-b border-white/10 ${
                            !isLatestMsg
                              ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 rounded-sm"
                              : ""
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                {isOutbound && (
                                  <span className="inline-flex items-center rounded-full bg-brand/15 border border-brand/25 px-2 py-0.5 text-[11px] font-semibold text-brand-300 uppercase shrink-0">
                                    Sent
                                  </span>
                                )}
                                <h2 className="text-xs sm:text-[13px] font-semibold text-white tracking-tight truncate">
                                  {msg.subject || "(No Subject)"}
                                </h2>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-0.5 truncate flex-wrap">
                                <span className="truncate">
                                  From:{" "}
                                  <span className="text-gray-300 font-normal">
                                    {msg.from?.name && msg.from?.email && msg.from.name !== msg.from.email
                                      ? `${msg.from.name} <${msg.from.email}>`
                                      : msg.from?.email || msg.from?.name || "You"}
                                  </span>
                                </span>
                                {msg.to && (
                                  <>
                                    <span className="text-gray-600">|</span>
                                    <span className="truncate">
                                      To: <span className="text-gray-300 font-normal">{msg.to}</span>
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 text-[11px] text-gray-400 shrink-0 whitespace-nowrap">
                            <Calendar className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                            <span>{isOutbound ? "Sent" : "Received"}</span>
                            <span className="font-mono text-white tabular-nums">
                              {new Date(entry.timestamp).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>

                        <div className="space-y-3 pt-0.5">
                          <div className="text-xs text-gray-200 leading-relaxed font-sans whitespace-pre-wrap text-pretty">
                            {mainText || msg.bodyText || "No text content available."}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Docked Inline Quick Reply Composer & Follow-Up Bar */}
              <div className="border-t border-white/10 bg-surface-950 shrink-0">
                {quickReplyOpen ? (
                  <div className="p-3 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-[11px] text-gray-400 truncate">
                        Replying to{" "}
                        <span className="font-mono text-white">{activeEmail.from.email}</span>
                      </span>
                      {activeMailboxes.length > 0 ? (
                        <Select
                          value={
                            quickReplyMailboxId ||
                            (
                              activeMailboxes.find((m) => m.provider === "gmail") ||
                              activeMailboxes.find((m) => m.isDefault) ||
                              activeMailboxes[0]
                            )?._id ||
                            ""
                          }
                          onValueChange={setQuickReplyMailboxId}
                          disabled={isSendingQuickReply}
                        >
                          <SelectTrigger className="h-7 w-full sm:w-56 bg-surface-900 border-white/15 text-[11px] [&>span]:text-[11px] text-white rounded-md">
                            <SelectValue placeholder="From mailbox..." />
                          </SelectTrigger>
                          <SelectContent>
                            {activeMailboxes.map((mb) => {
                              const providerLabel =
                                mb.provider === "gmail"
                                  ? "Gmail"
                                  : mb.provider === "outlook"
                                    ? "Outlook"
                                    : "SMTP";
                              return (
                                <SelectItem key={mb._id} value={mb._id} className="text-xs font-mono">
                                  {mb.email} · {providerLabel} ({mb.sentToday}/{mb.dailyLimit})
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-[11px] text-amber-400">No active mailbox</span>
                      )}
                    </div>

                    <Textarea
                      value={quickReplyText}
                      onChange={(e) => setQuickReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          handleQuickReplySend();
                        }
                      }}
                      disabled={isSendingQuickReply}
                      placeholder="Write a quick reply... (Ctrl+Enter to send)"
                      rows={3}
                      className="min-h-[72px] rounded-md border-white/15 bg-surface-900 text-xs md:text-xs text-white placeholder:text-gray-500 resize-none"
                    />

                    <div className="flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setQuickReplyOpen(false)}
                        disabled={isSendingQuickReply}
                        className="h-7 px-2.5 text-[11px] text-gray-400 hover:text-white"
                      >
                        Cancel
                      </Button>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setAiReplyModalOpen(true)}
                          disabled={isSendingQuickReply}
                          className="h-7 px-2.5 text-[11px] font-medium rounded-md border-white/15 bg-surface-900 text-white hover:bg-white/5 shadow-none inline-flex items-center gap-1"
                        >
                          <Sparkles className="h-3 w-3 text-brand-300" />
                          Draft with AI
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleQuickReplySend}
                          disabled={
                            isSendingQuickReply ||
                            !quickReplyText.trim() ||
                            activeMailboxes.length === 0
                          }
                          className="h-7 px-3 text-[11px] font-semibold rounded-md bg-brand text-white hover:bg-brand-400 shadow-none inline-flex items-center gap-1.5"
                        >
                          {isSendingQuickReply ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Send className="h-3 w-3" />
                          )}
                          Send Reply
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 text-[11px] text-gray-400 min-w-0">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span className="truncate">
                        Ready to follow up with{" "}
                        <strong className="text-white font-semibold">
                          {activeEmail.from.name || activeEmail.from.email}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setQuickReplyOpen(true)}
                        className="h-7 px-3 text-[11px] font-medium rounded-md border-white/15 bg-surface-900 text-white hover:bg-white/5 shadow-none inline-flex items-center gap-1.5"
                      >
                        <CornerUpLeft className="h-3 w-3 text-gray-400" />
                        Quick Reply
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setAiReplyModalOpen(true)}
                        className="h-7 px-3 text-[11px] font-semibold rounded-md bg-brand text-white hover:bg-brand-400 transition shadow-none inline-flex items-center gap-1.5"
                      >
                        <Sparkles className="h-3 w-3" />
                        Draft with AI
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="h-full rounded-lg border border-dashed border-white/15 bg-surface-900 p-8 text-center text-gray-400 flex flex-col items-center justify-center min-h-[460px]">
              <Mail className="h-8 w-8 text-gray-400 mb-2" />
              <p className="text-xs sm:text-[13px] font-semibold text-white">Select a reply from the list</p>
              <p className="text-[11px] text-gray-400 mt-1 max-w-xs text-pretty">
                Read message history, view AI-detected intent, and write tailored responses.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Reply Simulation Dialog */}
      <Dialog open={simulateModalOpen} onOpenChange={setSimulateModalOpen}>
        <DialogContent className="bg-surface-950 border border-white/15 text-white sm:max-w-lg shadow-none">
          <form onSubmit={handleSimulateSubmit} className="space-y-4">
            <DialogHeader>
              <DialogTitle className="text-base sm:text-lg font-semibold text-white flex items-center gap-2 text-balance">
                Test Incoming Reply
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-400 text-pretty">
                Simulates a contact replying so you can test automatic campaign pausing and AI reply detection.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 pt-2">
              <div>
                <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Select Contact
                </label>
                <Select value={simLeadId} onValueChange={setSimLeadId}>
                  <SelectTrigger className="bg-surface-900 border-white/15 text-xs text-white h-9 rounded-md">
                    <SelectValue placeholder="Choose a contact to test reply..." />
                  </SelectTrigger>
                  <SelectContent className="bg-surface-950 border-white/15 text-white max-h-56">
                    {leads.map((l: any) => {
                      const compName =
                        typeof l.company === "object" ? l.company?.name : l.company;
                      return (
                        <SelectItem key={l._id} value={l._id} className="text-xs">
                          {l.name} — {l.email} ({compName || "Lead"})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Reply Email Subject
                </label>
                <Input
                  value={simSubject}
                  onChange={(e) => setSimSubject(e.target.value)}
                  placeholder="Re: Following up"
                  className="bg-surface-900 border-white/15 text-xs text-white h-9 rounded-md"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Reply Message
                </label>
                <Textarea
                  rows={3}
                  value={simBody}
                  onChange={(e) => setSimBody(e.target.value)}
                  placeholder="Type a sample contact reply..."
                  className="bg-surface-900 border-white/15 md:text-[13px] text-white rounded-md resize-none"
                />
              </div>

              {/* Sample Intent Buttons */}
              <div>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-1.5">
                  Quick Intent Templates:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSimBody(
                        "This looks great! Could you send over pricing and a quick product overview deck?"
                      )
                    }
                    className="px-2.5 py-1 rounded-md bg-surface-900 hover:bg-white/5 text-[11px] text-gray-300 hover:text-white border border-white/10 transition-colors"
                  >
                    Interested
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSimBody(
                        "Let's jump on a quick call next Tuesday at 2pm. Here is my calendar: calendly.com/prospect"
                      )
                    }
                    className="px-2.5 py-1 rounded-md bg-surface-900 hover:bg-white/5 text-[11px] text-gray-300 hover:text-white border border-white/10 transition-colors"
                  >
                    Book Meeting
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSimBody(
                        "We already use Competitor X and have no budget this quarter. Check back in next year."
                      )
                    }
                    className="px-2.5 py-1 rounded-md bg-surface-900 hover:bg-white/5 text-[11px] text-gray-300 hover:text-white border border-white/10 transition-colors"
                  >
                    Objection
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSimBody(
                        "I am out of the office on annual leave until October 25th with limited email access."
                      )
                    }
                    className="px-2.5 py-1 rounded-md bg-surface-900 hover:bg-white/5 text-[11px] text-gray-300 hover:text-white border border-white/10 transition-colors"
                  >
                    Out of Office
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSimBody("Please unsubscribe me and remove my email from your database.")
                    }
                    className="px-2.5 py-1 rounded-md bg-surface-900 hover:bg-white/5 text-[11px] text-gray-300 hover:text-white border border-white/10 transition-colors"
                  >
                    Unsubscribe
                  </button>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSimulateModalOpen(false)}
                className="h-8 px-3 text-xs font-medium rounded-md border border-white/15 bg-surface-900 text-white hover:bg-white/5 transition-colors shadow-none"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={simulateMutation.isPending || !simLeadId}
                className="h-8 px-4 text-xs bg-brand text-white hover:bg-brand-400 font-semibold rounded-md shadow-none"
              >
                {simulateMutation.isPending ? "Analyzing..." : "Run Reply Test"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ContextualAIGeneratorModal
        open={aiReplyModalOpen}
        onOpenChange={setAiReplyModalOpen}
        conversationKey={activeConversationKey}
        initialLeadId={
          typeof activeEmail?.leadId === "string"
            ? activeEmail.leadId
            : activeEmail?.leadId?._id
        }
        replyContext={
          activeEmail
            ? {
                subject: activeEmail.subject,
                fromName: activeEmail.from?.name || activeEmail.from?.email?.split("@")[0],
                fromEmail: activeEmail.from?.email,
                companyName:
                  typeof activeEmail.leadId?.company === "object"
                    ? activeEmail.leadId?.company?.name
                    : typeof activeEmail.leadId?.company === "string"
                      ? activeEmail.leadId?.company
                      : undefined,
                summary: activeEmail.classification?.summary,
                suggestedAction: activeEmail.classification?.suggestedAction,
                bodySnippet: activeEmail.bodyText?.slice(0, 300),
                intent: activeEmail.classification?.intent,
              }
            : undefined
        }
      />
    </div>
  );
}
