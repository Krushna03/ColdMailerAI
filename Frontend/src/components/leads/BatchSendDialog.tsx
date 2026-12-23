import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { useMailboxes } from "../../hooks/useMailboxes";
import { useSendBatchEmails } from "../../hooks/useLeads";
import { useToast } from "@/hooks/use-toast";
import { BatchJobResult } from "../../types/lead";
import { Send, Loader2, AlertTriangle, Clock, MailCheck } from "lucide-react";

const DELAY_OPTIONS = [
  { value: "0", label: "Instant (0s)" },
  { value: "5", label: "5s between emails" },
  { value: "8", label: "8s between emails (Recommended)" },
  { value: "15", label: "15s between emails" },
  { value: "30", label: "30s between emails" },
  { value: "60", label: "60s between emails" },
];

const PLACEHOLDER_WARNING_REGEX =
  /\[(?:your|my|insert|recipient|company|link|phone|name|role|url|date|time|title|portfolio|linkedin|calendar|meeting)[^\]]*\]/i;
const ATTACHMENT_WARNING_REGEX =
  /\b(i have attached|i['’]ve attached|attached (?:my|is|below|here|the)|see attached|enclosed (?:is|my)|resume attached|cv attached)\b/i;

function getDraftWarnings(text: string): string[] {
  const warnings: string[] = [];
  if (PLACEHOLDER_WARNING_REGEX.test(text)) {
    warnings.push("contains unresolved placeholders (e.g. [Your Name])");
  }
  if (ATTACHMENT_WARNING_REGEX.test(text)) {
    warnings.push("mentions an attachment that is not included");
  }
  return warnings;
}

function parseSubjectAndBody(rawText: string, fallbackSubject: string) {
  const raw = rawText || "";
  const lines = raw.split("\n");
  const idx = lines.findIndex((l) => /^Subject:\s*/i.test(l.trim()));
  if (idx !== -1) {
    const subject = lines[idx].trim().replace(/^Subject:\s*/i, "").trim();
    const body = [...lines.slice(0, idx), ...lines.slice(idx + 1)]
      .join("\n")
      .trim();
    return {
      subject: subject || fallbackSubject,
      body: body || raw.trim(),
    };
  }
  return { subject: fallbackSubject, body: raw.trim() };
}

interface BatchSendDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobId: string;
  jobPurpose?: string;
  allResults: BatchJobResult[];
  /** When set, opens in single-email send mode with editable subject & body. */
  targetResult?: BatchJobResult | null;
}

export default function BatchSendDialog({
  open,
  onOpenChange,
  jobId,
  jobPurpose = "",
  allResults,
  targetResult = null,
}: BatchSendDialogProps) {
  const { toast } = useToast();
  const { data: mailboxes = [], isLoading: isMailboxesLoading } = useMailboxes();
  const sendMutation = useSendBatchEmails();

  const activeMailboxes = useMemo(
    () =>
      mailboxes
        .filter((m) => m.status === "active")
        .sort((a, b) => (a.provider === "gmail" ? -1 : b.provider === "gmail" ? 1 : 0)),
    [mailboxes]
  );

  const [mailboxId, setMailboxId] = useState("");
  const [delaySeconds, setDelaySeconds] = useState("8");
  const [singleSubject, setSingleSubject] = useState("");
  const [singleBody, setSingleBody] = useState("");

  const isSingleMode = Boolean(targetResult);
  const fallbackSubject = jobPurpose.trim()
    ? jobPurpose.trim().slice(0, 80)
    : "Quick question";

  useEffect(() => {
    if (!open) return;

    if (activeMailboxes.length > 0 && !mailboxId) {
      const def =
        activeMailboxes.find((m) => m.provider === "gmail") ||
        activeMailboxes.find((m) => m.isDefault) ||
        activeMailboxes[0];
      setMailboxId(def._id);
    }

    if (targetResult) {
      const parsed = parseSubjectAndBody(
        targetResult.generatedEmail || "",
        fallbackSubject
      );
      setSingleSubject(parsed.subject);
      setSingleBody(parsed.body);
    } else {
      setSingleSubject("");
      setSingleBody("");
    }
    setDelaySeconds("8");
  }, [open, activeMailboxes, targetResult, fallbackSubject, mailboxId]);

  const summary = useMemo(() => {
    const candidates = isSingleMode && targetResult ? [targetResult] : allResults;
    let eligible = 0;
    let alreadySent = 0;
    let inQueue = 0;
    let missingEmail = 0;
    let failedDraft = 0;

    for (const r of candidates) {
      if (!r.success || !r.generatedEmail) {
        failedDraft++;
        continue;
      }
      if (r.sendStatus === "sent") {
        alreadySent++;
        continue;
      }
      if (
        r.sendStatus === "queued" ||
        r.sendStatus === "scheduled" ||
        r.sendStatus === "sending"
      ) {
        inQueue++;
        continue;
      }
      if (!r.leadEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.leadEmail.trim())) {
        missingEmail++;
        continue;
      }
      eligible++;
    }

    const delayNum = Math.max(0, Number(delaySeconds) || 0);
    const estSeconds = eligible > 1 ? (eligible - 1) * delayNum : 0;

    return {
      eligible,
      skipped: alreadySent + inQueue + missingEmail + failedDraft,
      alreadySent,
      inQueue,
      missingEmail,
      estSeconds,
    };
  }, [allResults, isSingleMode, targetResult, delaySeconds]);

  const selectedMailbox = activeMailboxes.find((m) => m._id === mailboxId);

  const draftQualityWarningCount = useMemo(() => {
    const candidates = isSingleMode && targetResult ? [targetResult] : allResults;
    return candidates.filter((r) => {
      if (!r.success || !r.generatedEmail) return false;
      if (r.sendStatus === "sent") return false;
      const textToCheck = isSingleMode ? `${singleSubject}\n${singleBody}` : r.generatedEmail;
      return getDraftWarnings(textToCheck).length > 0;
    }).length;
  }, [allResults, isSingleMode, targetResult, singleSubject, singleBody]);

  const handleConfirmSend = async () => {
    if (!mailboxId) {
      toast({
        title: "Select a mailbox",
        description: "Please choose an active mailbox to send from.",
        variant: "destructive",
      });
      return;
    }

    if (isSingleMode && targetResult?._id) {
      if (!singleSubject.trim() || !singleBody.trim()) {
        toast({
          title: "Subject & body required",
          description: "Please fill in both subject and email body.",
          variant: "destructive",
        });
        return;
      }
    }

    try {
      const res = await sendMutation.mutateAsync({
        jobId,
        mailboxId,
        resultIds:
          isSingleMode && targetResult?._id ? [targetResult._id] : undefined,
        delaySeconds: isSingleMode ? 0 : Number(delaySeconds) || 8,
        overrides:
          isSingleMode && targetResult?._id
            ? {
                [targetResult._id]: {
                  subject: singleSubject.trim(),
                  body: singleBody.trim(),
                },
              }
            : undefined,
      });

      const queuedCount = res?.data?.queuedCount ?? 0;
      const skippedCount = res?.data?.skippedCount ?? 0;

      toast({
        title: queuedCount > 0 ? "Emails queued for sending" : "Nothing queued",
        description:
          queuedCount > 0
            ? `${queuedCount} email${queuedCount === 1 ? "" : "s"} added to sending queue${skippedCount > 0 ? ` (${skippedCount} skipped)` : ""}.`
            : "All selected drafts were already sent or ineligible.",
      });
      onOpenChange(false);
    } catch (err: any) {
      toast({
        title: "Failed to queue emails",
        description:
          err?.response?.data?.message || err.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  const formatEstTime = (secs: number) => {
    if (secs <= 0) return "Immediate";
    if (secs < 60) return `~${secs}s`;
    const mins = Math.ceil(secs / 60);
    return `~${mins} min`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88vh] max-w-xl flex-col gap-0 overflow-hidden border-white/10 bg-surface-900 p-0 text-white shadow-none sm:rounded-lg">
        <DialogHeader className="space-y-1 border-b border-white/10 bg-surface-950 px-5 py-4 pr-12 text-left">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold text-white">
            {isSingleMode ? "Send Draft Email" : "Send Bulk Emails"}
          </DialogTitle>
          <DialogDescription className="text-xs text-gray-400">
            {isSingleMode
              ? `Queue email to ${targetResult?.leadName || "contact"} (${targetResult?.leadEmail || "—"}).`
              : "Queue unsent drafts through the background sending engine."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Mailbox selector */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Send From Mailbox
            </label>
            {isMailboxesLoading ? (
              <div className="flex h-9 items-center gap-2 rounded-md border border-white/10 bg-surface-950 px-3 text-xs text-gray-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                Loading mailboxes...
              </div>
            ) : activeMailboxes.length === 0 ? (
              <div className="flex items-center justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-300">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  No active mailbox connected.
                </span>
                <Button
                  asChild
                  size="sm"
                  className="h-7 rounded-md bg-brand px-2.5 text-[11px] font-semibold text-white hover:bg-brand-400 shadow-none"
                >
                  <Link to="/dashboard/mailboxes">Connect Mailbox</Link>
                </Button>
              </div>
            ) : (
              <Select value={mailboxId} onValueChange={setMailboxId}>
                <SelectTrigger className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white [&>span]:text-xs">
                  <SelectValue placeholder="Choose mailbox" />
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
                      <SelectItem key={mb._id} value={mb._id} className="text-xs">
                        <span className="font-mono">{mb.email}</span>
                        <span className="ml-2 rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-brand-300">
                          {providerLabel}
                        </span>
                        <span className="ml-2 text-[11px] text-gray-400 font-mono">
                          ({mb.sentToday}/{mb.dailyLimit} today)
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
            {selectedMailbox && selectedMailbox.sentToday >= selectedMailbox.dailyLimit && (
              <p className="text-[11px] text-amber-400">
                Daily limit reached. Queued emails will automatically send in the next UTC window.
              </p>
            )}
          </div>

          {/* Stagger delay (bulk mode only) */}
          {!isSingleMode && (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Delay Between Emails
              </label>
              <Select value={delaySeconds} onValueChange={setDelaySeconds}>
                <SelectTrigger className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white [&>span]:text-xs">
                  <SelectValue placeholder="Select delay" />
                </SelectTrigger>
                <SelectContent>
                  {DELAY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value} className="text-xs">
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Summary cards (bulk mode) */}
          {!isSingleMode && (
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-md border border-white/10 bg-surface-950 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Will Queue
                </p>
                <p className="mt-1 font-mono text-base font-semibold text-white">
                  {summary.eligible}
                </p>
              </div>
              <div className="rounded-md border border-white/10 bg-surface-950 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Skipped
                </p>
                <p className="mt-1 font-mono text-base font-semibold text-gray-300">
                  {summary.skipped}
                </p>
              </div>
              <div className="rounded-md border border-white/10 bg-surface-950 p-3">
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  <Clock className="h-3 w-3" /> 
                  Est. Time
                </p>
                <p className="mt-1 font-mono text-base font-semibold text-brand-300">
                  {formatEstTime(summary.estSeconds)}
                </p>
              </div>
            </div>
          )}

          {/* Single-email editable subject & body */}
          {isSingleMode && targetResult && (
            <div className="space-y-3 rounded-lg border border-white/10 bg-surface-950 p-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="batch-send-subject"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400"
                >
                  Subject Line
                </label>
                <Input
                  id="batch-send-subject"
                  value={singleSubject}
                  onChange={(e) => setSingleSubject(e.target.value)}
                  className="h-9 rounded-md border-white/15 bg-surface-900 text-xs text-white md:text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="batch-send-body"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-gray-400"
                >
                  Email Body
                </label>
                <Textarea
                  id="batch-send-body"
                  value={singleBody}
                  onChange={(e) => setSingleBody(e.target.value)}
                  rows={7}
                  className="rounded-md border-white/15 bg-surface-900 font-sans text-xs leading-relaxed text-white md:text-xs"
                />
              </div>
            </div>
          )}

          {draftQualityWarningCount > 0 && (
            <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[11px] text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>
                {isSingleMode
                  ? `Heads up: this draft ${getDraftWarnings(`${singleSubject}\n${singleBody}`).join(" and ")}. Edit it above before sending.`
                  : `${draftQualityWarningCount} draft${draftQualityWarningCount === 1 ? "" : "s"} contain unresolved placeholders (like [Your Name]) or mention an attachment. Review before sending.`}
              </span>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-md border border-white/5 bg-surface-950 px-3 py-2 text-[11px] text-gray-400">
            <MailCheck className="h-3.5 w-3.5 shrink-0 text-brand-300" />
            <span>
              Includes unsubscribe header &amp; open/click tracking. Safe to close after queuing.
            </span>
          </div>
        </div>

        <DialogFooter className="flex items-center justify-end gap-2 border-t border-white/10 bg-surface-950 px-5 py-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={sendMutation.isPending}
            className="h-8 rounded-md border-white/15 bg-surface-900 px-3 text-xs font-medium text-white hover:bg-white/5 shadow-none"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleConfirmSend}
            disabled={
              sendMutation.isPending ||
              activeMailboxes.length === 0 ||
              !mailboxId ||
              summary.eligible === 0
            }
            className="h-8 gap-1.5 rounded-md bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-400 shadow-none"
          >
            {sendMutation.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
             isSingleMode
              ? "Send Email"
              : `Queue ${summary.eligible} Email${summary.eligible === 1 ? "" : "s"}`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
