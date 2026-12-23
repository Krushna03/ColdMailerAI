import React, { useState, useEffect } from "react";
import {
  User,
  Target,
  Send,
  MessageSquare,
  Copy,
  Check,
  Loader2,
  Clock
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { useSelector } from "react-redux";
import { RootState } from "../../context/store";
import { useLeads } from "../../hooks/useLeads";
import {
  useLeadAIContext,
  useGenerateContextualEmail,
  useConversationAIDrafts,
  GeneratedContextualResult,
} from "../../hooks/useAIIntelligence";
import { useMailboxes, useSendGeneratedEmail } from "../../hooks/useMailboxes";
import { usePlanUsage } from "../../hooks/usePlanUsage";
import { useToast } from "../../hooks/use-toast";

export interface ContextualAIGeneratorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  conversationKey?: string;
  initialLeadId?: string;
  onSelectGeneratedEmail?: (email: { subject: string; body: string }) => void;
  replyContext?: {
    subject?: string;
    fromName?: string;
    fromEmail?: string;
    companyName?: string;
    summary?: string;
    suggestedAction?: string;
    bodySnippet?: string;
    intent?: string;
  };
}

const TONE_OPTIONS = [
  { value: "professional", label: "Professional & Authoritative" },
  { value: "conversational", label: "Conversational & Natural" },
  { value: "executive_direct", label: "Executive & Bold (Under 90 words)" },
  { value: "consultative", label: "Consultative & Advisory" },
  { value: "friendly_warm", label: "Warm & Friendly" },
  { value: "urgent", label: "Urgent & Time-Sensitive" },
];

const SEQUENCE_STEP_TYPES = [
  { value: "cold_outreach", label: "Step 1: Initial Cold Outreach" },
  { value: "follow_up", label: "Step 2: Gentle Bump & Reference" },
  { value: "value_add", label: "Step 3: Case Study / Metric Proof" },
  { value: "breakup", label: "Step 4: Clean Break-up / File Closing" },
];

export function ContextualAIGeneratorModal({
  open,
  onOpenChange,
  conversationKey,
  initialLeadId,
  onSelectGeneratedEmail,
  replyContext,
}: ContextualAIGeneratorModalProps) {
  const { toast } = useToast();
  const currentUser = useSelector((state: RootState) => state.auth.userData);
  const [selectedLeadId, setSelectedLeadId] = useState<string>(initialLeadId || "");
  const [copiedSubject, setCopiedSubject] = useState(false);
  const [copiedBody, setCopiedBody] = useState(false);
  const [activeTab, setActiveTab] = useState<"form" | "result">("form");
  const [selectedDraftIdx, setSelectedDraftIdx] = useState(0);
  const [localDraftsByConv, setLocalDraftsByConv] = useState<
    Record<string, GeneratedContextualResult[]>
  >({});

  // Form State for AI Context
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadRole, setLeadRole] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [companyIndustry, setCompanyIndustry] = useState("");
  const [companyDomain, setCompanyDomain] = useState("");
  const [campaignGoal, setCampaignGoal] = useState("Book a 15-minute product walkthrough");
  const [callToAction, setCallToAction] = useState("Are you free for 10 minutes next Tuesday?");
  const [tone, setTone] = useState("professional");
  const [senderName, setSenderName] = useState("");
  const [senderCompany, setSenderCompany] = useState("");
  const [senderValueProp, setSenderValueProp] = useState("");
  const [stepType, setStepType] = useState("cold_outreach");
  const [stepOrder, setStepOrder] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState("");

  const effectiveConversationKey =
    conversationKey || (selectedLeadId ? `lead:${selectedLeadId}` : "__manual__");

  const { data: persistedDrafts = [], isFetching: isDraftsFetching } =
    useConversationAIDrafts(
      effectiveConversationKey !== "__manual__" ? effectiveConversationKey : undefined,
      open
    );

  // Merge local optimistic drafts + DB drafts for the active conversation (newest first)
  const draftsForConversation: GeneratedContextualResult[] = (() => {
    const localList = localDraftsByConv[effectiveConversationKey] || [];
    const merged: GeneratedContextualResult[] = [...localList];
    for (const dbItem of persistedDrafts) {
      const exists = merged.some(
        (d) => d.emailId && dbItem.emailId && String(d.emailId) === String(dbItem.emailId)
      );
      if (!exists) merged.push(dbItem);
    }
    return merged;
  })();

  const generatedResult =
    draftsForConversation[selectedDraftIdx] || draftsForConversation[0] || null;

  // Load Leads for selection
  const { data: leadsData } = useLeads({});
  const leads = leadsData?.pages?.flatMap((p: any) => p.leads) || [];

  // Fetch contextual intelligence from DB when lead is selected
  const { data: contextData, isFetching: isContextFetching } = useLeadAIContext(selectedLeadId, {
    stepOrder,
  });

  // Reset conversation-scoped state when switching conversations or reopening modal
  useEffect(() => {
    if (!open) return;
    setSelectedLeadId(initialLeadId || "");
    setSelectedDraftIdx(0);

    // Reset lead/reply fields so previous conversation never leaks into current one
    setLeadName(replyContext?.fromName || "");
    setLeadEmail(replyContext?.fromEmail || "");
    setLeadRole("");
    setCompanyName(replyContext?.companyName || "");
    setCompanyDomain("");
    setCompanyIndustry("");

    // Prefill sender fields from saved Sender Profile
    const sp = currentUser?.senderProfile;
    if (sp) {
      setSenderName(sp.name || currentUser?.username || "");
      setSenderCompany(sp.company || "");
      setSenderValueProp(sp.valueProposition || "");
      if (sp.defaultTone) setTone(sp.defaultTone);
    }

    if (replyContext) {
      setCampaignGoal(
        replyContext.suggestedAction ||
          (replyContext.summary
            ? `Address: ${replyContext.summary}`
            : "Book a 15-minute product walkthrough")
      );
      setSpecialInstructions(
        replyContext.summary
          ? `Replying to prospect inquiry: "${replyContext.summary}"`
          : ""
      );
      setStepType("follow_up");
      setStepOrder(2);
    } else {
      setCampaignGoal("Book a 15-minute product walkthrough");
      setSpecialInstructions("");
      setStepType("cold_outreach");
      setStepOrder(1);
    }
  }, [open, conversationKey, initialLeadId]);

  // Default to latest saved draft tab when drafts load for this conversation
  useEffect(() => {
    if (!open) return;
    if (draftsForConversation.length > 0) {
      setSelectedDraftIdx(0);
      setActiveTab("result");
    } else {
      setActiveTab("form");
    }
  }, [open, effectiveConversationKey, persistedDrafts.length]);

  // When context data loads, prefill the fields
  useEffect(() => {
    if (contextData) {
      if (contextData.lead) {
        setLeadName(contextData.lead.name || "");
        setLeadEmail(contextData.lead.email || "");
        setLeadRole(contextData.lead.jobTitle || contextData.lead.role || "");
      }
      if (contextData.company) {
        setCompanyName(contextData.company.name || "");
        setCompanyDomain(contextData.company.domain || "");
        setCompanyIndustry(contextData.company.industry || "");
      }
      if (contextData.senderProfile) {
        setSenderName(contextData.senderProfile.name || senderName);
        setSenderCompany(contextData.senderProfile.company || senderCompany);
        setSenderValueProp(contextData.senderProfile.valueProposition || senderValueProp);
      }
      if (contextData.campaignObjective) {
        setCampaignGoal(contextData.campaignObjective.goal || campaignGoal);
        setCallToAction(contextData.campaignObjective.callToAction || callToAction);
      }
      if (contextData.tone) {
        setTone(contextData.tone);
      }
    }
  }, [contextData]);

  const generateMutation = useGenerateContextualEmail();
  const isGenerating = generateMutation.isPending;
  const { planUsage } = usePlanUsage();
  const { data: mailboxesData } = useMailboxes();
  const sendEmailMutation = useSendGeneratedEmail();
  const mailboxes = (mailboxesData || [])
    .filter((mb: any) => mb.status === "active")
    .sort((a: any, b: any) => (a.provider === "gmail" ? -1 : b.provider === "gmail" ? 1 : 0));
  const [selectedMailboxId, setSelectedMailboxId] = useState<string>("");
  const [confirmingSend, setConfirmingSend] = useState(false);

  const defaultMailbox =
    mailboxes.find((mb: any) => mb.provider === "gmail") ||
    mailboxes.find((mb: any) => mb.isDefault) ||
    mailboxes[0];
  const activeSelectedMailbox = mailboxes.find(
    (mb: any) => mb._id === (selectedMailboxId || defaultMailbox?._id)
  );

  const maxRegenerations: number | null =
    (planUsage as any)?.capabilities?.maxRegenerationsPerEmail ?? null;
  const regenerationsUsed = Math.max(0, draftsForConversation.length - 1);
  const isRegenLimitReached =
    maxRegenerations !== null && draftsForConversation.length >= 1 + maxRegenerations;

  const handleSendViaMailbox = async () => {
    if (!generatedResult?.emailId) {
      toast({
        title: "Draft Not Ready",
        description: "Please generate email before sending.",
        variant: "destructive",
      });
      return;
    }
    const targetMailboxId = selectedMailboxId || defaultMailbox?._id;
    if (!targetMailboxId) {
      toast({
        title: "No Mailbox Selected",
        description: "Please connect and select an active mailbox in Mailboxes to send directly.",
        variant: "destructive",
      });
      return;
    }
    if (!leadEmail) {
      toast({
        title: "Missing Recipient Email",
        description: "Please specify the prospect's recipient email address.",
        variant: "destructive",
      });
      return;
    }

    try {
      await sendEmailMutation.mutateAsync({
        emailId: generatedResult.emailId,
        mailboxId: targetMailboxId,
        to: leadEmail,
        subject: generatedResult.subject,
        text: generatedResult.body,
        body: generatedResult.body,
        leadId: selectedLeadId || initialLeadId || undefined,
      });
      onOpenChange(false);
    } catch (err: any) {
      toast({
        title: "Dispatch Failed",
        description: err.response?.data?.message || err.message || "Failed to send email.",
        variant: "destructive",
      });
    }
  };

  const handleGenerate = async () => {
    if (!selectedLeadId && !leadName.trim()) {
      toast({
        title: "Missing Information",
        description: "Please specify at least the prospect's name.",
        variant: "destructive",
      });
      return;
    }

    try {
      const payload: any = {
        overrideObjective: {
          goal: campaignGoal,
          callToAction,
          valueProposition: senderValueProp,
        },
        overrideTone: tone,
        overrideSenderProfile: {
          name: senderName,
          company: senderCompany,
          valueProposition: senderValueProp,
        },
        stepOrder,
        customInstructions: specialInstructions,
        conversationKey:
          effectiveConversationKey !== "__manual__" ? effectiveConversationKey : undefined,
        ...(activeTab === "result" &&
        generatedResult &&
        !generatedResult.body?.includes("I'm designed specifically to assist with email generation")
          ? {
              previousDraft: {
                subject: generatedResult.subject,
                body: generatedResult.body,
              },
            }
          : {}),
      };

      if (selectedLeadId) {
        payload.leadId = selectedLeadId;
      } else {
        payload.customContext = {
          lead: {
            name: leadName,
            email: leadEmail,
            jobTitle: leadRole,
          },
          company: {
            name: companyName || "Prospect Company",
            domain: companyDomain,
            industry: companyIndustry,
          },
        };
      }

      const res = await generateMutation.mutateAsync(payload);
      setLocalDraftsByConv((prev) => ({
        ...prev,
        [effectiveConversationKey]: [res, ...(prev[effectiveConversationKey] || [])],
      }));
      setSelectedDraftIdx(0);
      setActiveTab("result");
      toast({
        title: "Generated Successfully",
        description: "Personalized draft created successfully.",
        variant: "success",
      });
    } catch (err: any) {
      toast({
        title: "Generation Failed",
        description: err.response?.data?.message || err.message || "Failed to generate AI email.",
        variant: "destructive",
      });
    }
  };

  const copyToClipboard = (text: string, type: "subject" | "body") => {
    navigator.clipboard.writeText(text);
    if (type === "subject") {
      setCopiedSubject(true);
      setTimeout(() => setCopiedSubject(false), 2000);
    } else {
      setCopiedBody(true);
      setTimeout(() => setCopiedBody(false), 2000);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && isGenerating) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        onInteractOutside={(e) => {
          if (isGenerating) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (isGenerating) e.preventDefault();
        }}
        className={`max-w-4xl max-h-[90dvh] overflow-hidden flex flex-col gap-0 bg-surface-900 border border-white/10 text-white p-0 rounded-lg shadow-none ${
          isGenerating
            ? "[&>button[aria-label='Close']]:pointer-events-none [&>button[aria-label='Close']]:opacity-30"
            : ""
        }`}
      >
        {/* Header */}
        <DialogHeader className="border-b border-white/10 px-6 py-4 pr-12 bg-surface-950 text-left shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-semibold text-white flex items-center gap-2 text-balance">
                <span>{replyContext ? "AI Reply Assistant" : "AI Email Generator"}</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-400 mt-1 text-pretty">
                {replyContext
                  ? "Draft a personalized reply to your contact's message."
                  : "Generate personalized emails using contact details, goals, and campaign context."}
              </DialogDescription>
            </div>

            {generatedResult && (
              <div className="inline-flex self-start sm:self-auto items-center gap-1 bg-surface-900 p-1 rounded-md border border-white/10 text-xs shrink-0">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setActiveTab("form")}
                  className={`px-3 py-1 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    activeTab === "form" ? "bg-brand text-white shadow-none" : "text-gray-400 hover:text-white"
                  }`}
                >
                  Context Input
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setActiveTab("result")}
                  className={`px-3 py-1 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    activeTab === "result" ? "bg-brand text-white shadow-none" : "text-gray-400 hover:text-white"
                  }`}
                >
                  Generated
                </button>
              </div>
            )}
          </div>
        </DialogHeader>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 custom-scroll">
          {activeTab === "form" ? (
            <fieldset disabled={isGenerating} className="space-y-4 disabled:opacity-70">
              {/* Optional Reply Context Banner */}
              {replyContext && (
                <div className="rounded-lg border border-brand/25 bg-brand/5 p-3.5 flex items-start gap-3 text-xs">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand/15 text-brand-300 mt-0.5">
                    <MessageSquare className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-white truncate">
                      Replying to: <span className="text-gray-300 font-normal">{replyContext.subject || "Incoming Message"}</span>
                    </p>
                    {replyContext.summary && (
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                        <span className="text-brand-300 font-medium">Prospect Message: </span>
                        {replyContext.summary}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Prospect & Company Information */}
              <div className="rounded-lg border border-white/10 bg-surface-950 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/5 border border-white/5 text-brand-300">
                      <User className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="text-sm font-semibold text-white">
                      Contact &amp; Company Information
                    </h3>
                  </div>

                  {leads.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 shrink-0">Fill from Contact:</span>
                      <Select
                        disabled={isGenerating}
                        value={selectedLeadId || "__manual__"}
                        onValueChange={(val) => setSelectedLeadId(val === "__manual__" ? "" : val)}
                      >
                        <SelectTrigger className="h-8 w-full sm:w-52 bg-surface-900 border-white/15 text-xs [&>span]:text-xs text-white rounded-md">
                          <SelectValue placeholder="Select contact..." />
                        </SelectTrigger>
                        <SelectContent className="bg-surface-900 border-white/10 text-white max-h-56">
                          <SelectItem value="__manual__" className="text-xs">-- Manual Entry --</SelectItem>
                          {leads.map((l: any) => {
                            const companyName = (typeof l.company === "object" ? l.company?.name : l.company)?.toString().trim();
                            return (
                              <SelectItem key={l._id} value={l._id} className="text-xs">
                                {l.name}{companyName ? ` (${companyName})` : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {isContextFetching && (
                  <div className="flex items-center gap-2 text-xs text-brand-300 py-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Loading contact history &amp; campaign context...</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Contact Name *</label>
                    <Input
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="e.g. Jane Doe"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Job Title / Role</label>
                    <Input
                      value={leadRole}
                      onChange={(e) => setLeadRole(e.target.value)}
                      placeholder="e.g. VP of Sales"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Contact Email</label>
                    <Input
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="e.g. jane@acmecorp.com"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md font-mono focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Company Name</label>
                    <Input
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Acme Corp"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Company Domain</label>
                    <Input
                      value={companyDomain}
                      onChange={(e) => setCompanyDomain(e.target.value)}
                      placeholder="e.g. acmecorp.com"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md font-mono focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Industry</label>
                    <Input
                      value={companyIndustry}
                      onChange={(e) => setCompanyIndustry(e.target.value)}
                      placeholder="e.g. B2B SaaS"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                </div>
              </div>

              {/* Outreach Objective & Tone */}
              <div className="rounded-lg border border-white/10 bg-surface-950 p-4 space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/5 border border-white/5 text-brand-300">
                    <Target className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-sm font-semibold text-white">
                    Outreach Objective &amp; Tone
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                      Objective / Goal *
                    </label>
                    <Input
                      value={campaignGoal}
                      onChange={(e) => setCampaignGoal(e.target.value)}
                      placeholder="e.g. Schedule a 15-minute discovery call"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                      Call-to-Action (Single Ask)
                    </label>
                    <Input
                      value={callToAction}
                      onChange={(e) => setCallToAction(e.target.value)}
                      placeholder="e.g. Would you be open to a 10-minute chat this Thursday?"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Email Tone</label>
                  <Select disabled={isGenerating} value={tone} onValueChange={setTone}>
                    <SelectTrigger className="h-9 bg-surface-900 border-white/15 text-xs [&>span]:text-xs text-white rounded-md">
                      <SelectValue placeholder="Select tone..." />
                    </SelectTrigger>
                    <SelectContent className="bg-surface-900 border-white/15 text-white">
                      {TONE_OPTIONS.map((t) => (
                        <SelectItem key={t.value} value={t.value} className="text-xs">
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Sender Profile & Cadence Context */}
              <div className="rounded-lg border border-white/10 bg-surface-950 p-4 space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-white/5 border border-white/5 text-brand-300">
                    <Send className="h-3.5 w-3.5" />
                  </span>
                  <h3 className="text-sm font-semibold text-white">
                    Sender Details &amp; Campaign Step
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Sender Name</label>
                    <Input
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Sender Company</label>
                    <Input
                      value={senderCompany}
                      onChange={(e) => setSenderCompany(e.target.value)}
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                    Value Proposition / Pitch
                  </label>
                  <Input
                    value={senderValueProp}
                    onChange={(e) => setSenderValueProp(e.target.value)}
                    placeholder="What unique value do you deliver?"
                    className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Campaign Step</label>
                    <Select
                      disabled={isGenerating}
                      value={stepType}
                      onValueChange={(val) => {
                        setStepType(val);
                        if (val === "cold_outreach") setStepOrder(1);
                        else if (val === "follow_up") setStepOrder(2);
                        else if (val === "value_add") setStepOrder(3);
                        else if (val === "breakup") setStepOrder(4);
                      }}
                    >
                      <SelectTrigger className="h-9 bg-surface-900 border-white/15 text-xs [&>span]:text-xs text-white rounded-md">
                        <SelectValue placeholder="Select campaign step..." />
                      </SelectTrigger>
                      <SelectContent className="bg-surface-900 border-white/15 text-white">
                        {SEQUENCE_STEP_TYPES.map((st) => (
                          <SelectItem key={st.value} value={st.value} className="text-xs">
                            {st.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                      Custom Instructions (Optional)
                    </label>
                    <Input
                      value={specialInstructions}
                      onChange={(e) => setSpecialInstructions(e.target.value)}
                      placeholder="e.g. Reference their recent reply, pricing inquiry, or objection"
                      className="h-9 bg-surface-900 border-white/15 text-white text-xs md:text-xs rounded-md focus-visible:border-brand focus-visible:ring-1 focus-visible:ring-brand/20"
                    />
                  </div>
                </div>
              </div>
            </fieldset>
          ) : (
            /* Results View */
            generatedResult && (
              <div className="space-y-3">
                {/* Conversation Draft History Switcher */}
                <div className="rounded-lg border border-white/10 bg-surface-950 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Clock className="h-3.5 w-3.5 text-brand-300 shrink-0" />
                    <span className="font-semibold text-white">
                      Draft {draftsForConversation.length - selectedDraftIdx} of{" "}
                      {draftsForConversation.length}
                    </span>
                    {selectedDraftIdx === 0 && (
                      <span className="inline-flex items-center rounded-full bg-brand/15 px-2 py-0.5 text-[11px] font-medium text-brand-300">
                        Latest
                      </span>
                    )}
                    {generatedResult.sendStatus === "sent" && (
                      <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                        Sent
                      </span>
                    )}
                    {generatedResult.createdAt && (
                      <span className="text-[11px] font-mono text-gray-400">
                        {new Date(generatedResult.createdAt).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    )}
                    {isDraftsFetching && (
                      <Loader2 className="h-3 w-3 animate-spin text-gray-400" />
                    )}
                  </div>

                  {draftsForConversation.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1">
                      {draftsForConversation.map((d, idx) => {
                        const versionNum = draftsForConversation.length - idx;
                        const isActive = idx === selectedDraftIdx;
                        return (
                          <button
                            key={d.emailId ? String(d.emailId) : `draft-${idx}`}
                            type="button"
                            disabled={isGenerating}
                            onClick={() => setSelectedDraftIdx(idx)}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition-colors border disabled:opacity-50 disabled:cursor-not-allowed ${
                              isActive
                                ? "bg-brand text-white border-brand"
                                : "bg-surface-900 text-gray-400 border-white/10 hover:text-white"
                            }`}
                          >
                            v{versionNum}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Insights Banner */}
                <div className="rounded-lg border border-brand/30 bg-brand/10 p-4 flex items-start gap-3 text-xs text-brand-300">
                  <div>
                    <span className="font-semibold text-white block mb-0.5">
                      AI Personalization Strategy:
                    </span>
                    <span className="text-gray-300">{generatedResult.personalizationInsights}</span>
                  </div>
                </div>

                {/* Subject Line & A/B Variants */}
                <div className="rounded-lg border border-white/10 bg-surface-950 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Subject Line
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(generatedResult.subject, "subject")}
                      className="h-7 text-xs text-gray-400 hover:text-white hover:bg-white/5"
                    >
                      {copiedSubject ? (
                        <Check className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 mr-1" />
                      )}
                      {copiedSubject ? "Copied" : "Copy"}
                    </Button>
                  </div>
                  <div className="rounded-md bg-surface-900 border border-white/10 p-2.5 text-xs font-medium text-white">
                    {generatedResult.subject}
                  </div>

                  {generatedResult.alternativeSubjects &&
                    generatedResult.alternativeSubjects.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        <span className="text-[11px] font-medium text-gray-400">
                          Alternative Subject Line Variants:
                        </span>
                        {generatedResult.alternativeSubjects.map((sub, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between rounded-md bg-surface-900 border border-white/5 px-3 py-1.5 text-xs text-gray-300"
                          >
                            <span>{sub}</span>
                            <button
                              type="button"
                              aria-label={`Copy alternative subject line: ${sub}`}
                              onClick={() => copyToClipboard(sub, "subject")}
                              className="text-gray-400 hover:text-white text-[10px] ml-2 font-mono transition-colors"
                            >
                              Copy
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                </div>

                {/* Preheader Preview */}
                {generatedResult.preheader && (
                  <div className="rounded-lg border border-white/10 bg-surface-950 px-4 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-gray-400">Inbox Preview Text:</span>
                    <span className="text-gray-300 font-mono truncate max-w-[420px]">
                      {generatedResult.preheader}
                    </span>
                  </div>
                )}

                {/* Email Body */}
                <div className="rounded-lg border border-white/10 bg-surface-950 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Generated Email Body
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(generatedResult.body, "body")}
                      className="h-7 text-xs text-gray-400 hover:text-white hover:bg-white/5"
                    >
                      {copiedBody ? (
                        <Check className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 mr-1" />
                      )}
                      {copiedBody ? "Copied" : "Copy Body"}
                    </Button>
                  </div>
                  <div className="rounded-md bg-surface-900 border border-white/10 p-4 text-[13px] text-white whitespace-pre-wrap leading-relaxed font-sans text-pretty">
                    {generatedResult.body}
                  </div>
                </div>

                {/* Direct Mailbox Dispatch Strip */}
                <div className="rounded-lg border border-brand/30 bg-surface-950 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-white">Send Email Directly</h4>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Send email to <span className="font-mono font-medium text-white">{leadEmail || "contact"}</span> from a connected account.
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                      {mailboxes.length > 0 ? (
                        <Select
                          disabled={isGenerating || sendEmailMutation.isPending}
                          value={selectedMailboxId || defaultMailbox?._id}
                          onValueChange={(val) => {
                            setSelectedMailboxId(val);
                            setConfirmingSend(false);
                          }}
                        >
                          <SelectTrigger className="h-8 w-full sm:w-64 bg-surface-900 border-white/15 text-xs [&>span]:text-xs text-white rounded-md">
                            <SelectValue placeholder="Select active account..." />
                          </SelectTrigger>
                          <SelectContent className="bg-surface-900 border-white/15 text-white max-h-56">
                            {mailboxes.map((mb: any) => {
                              const providerLabel =
                                mb.provider === "gmail"
                                  ? "Gmail"
                                  : mb.provider === "outlook"
                                    ? "Outlook"
                                    : "SMTP";
                              return (
                                <SelectItem key={mb._id} value={mb._id} className="text-xs font-mono">
                                  {mb.email} · {providerLabel} ({mb.sentToday ?? 0}/{mb.dailyLimit ?? "—"} today)
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-[11px] text-amber-400">No active email account connected</span>
                      )}

                      {confirmingSend ? (
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setConfirmingSend(false)}
                            disabled={sendEmailMutation.isPending}
                            className="h-8 px-2.5 text-xs border-white/15 bg-surface-900 text-white hover:bg-white/5 rounded-md shadow-none"
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            onClick={async () => {
                              await handleSendViaMailbox();
                              setConfirmingSend(false);
                            }}
                            disabled={isGenerating || sendEmailMutation.isPending}
                            className="h-8 bg-brand text-white hover:bg-brand-400 text-xs font-semibold px-3 shadow-none rounded-md gap-1.5"
                          >
                            {sendEmailMutation.isPending ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Sending...
                              </>
                            ) : (
                              <>
                                <Send className="h-3.5 w-3.5" />
                                Confirm Send
                              </>
                            )}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          onClick={() => setConfirmingSend(true)}
                          disabled={
                            isGenerating ||
                            sendEmailMutation.isPending ||
                            mailboxes.length === 0 ||
                            !leadEmail ||
                            (activeSelectedMailbox &&
                              activeSelectedMailbox.dailyLimit > 0 &&
                              activeSelectedMailbox.sentToday >= activeSelectedMailbox.dailyLimit)
                          }
                          className="h-8 bg-brand text-white hover:bg-brand-400 text-xs font-semibold px-3 shadow-none rounded-md gap-1.5"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send Email
                        </Button>
                      )}
                    </div>
                  </div>
                  {activeSelectedMailbox &&
                    activeSelectedMailbox.dailyLimit > 0 &&
                    activeSelectedMailbox.sentToday >= activeSelectedMailbox.dailyLimit && (
                      <p className="text-[11px] text-amber-400">
                        Daily quota reached ({activeSelectedMailbox.sentToday}/{activeSelectedMailbox.dailyLimit}) for {activeSelectedMailbox.email}. Choose another active mailbox or wait for tomorrow&apos;s reset.
                      </p>
                    )}
                </div>
              </div>
            )
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-white/10 px-6 py-3.5 bg-surface-950 flex flex-wrap items-center justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            disabled={isGenerating}
            onClick={() => onOpenChange(false)}
            className="h-9 px-3 text-xs font-medium border border-white/15 bg-surface-900 text-white hover:bg-white/5 transition-colors rounded-md shadow-none disabled:opacity-50"
          >
            Close
          </Button>

          <div className="flex items-center gap-2.5">
            {activeTab === "result" && maxRegenerations !== null && (
              <span
                className={`text-[11px] font-mono ${
                  isRegenLimitReached ? "text-amber-400" : "text-gray-400"
                }`}
              >
                {regenerationsUsed}/{maxRegenerations} regenerations
                {isRegenLimitReached ? " (limit reached)" : ""}
              </span>
            )}

            {activeTab === "result" && onSelectGeneratedEmail && generatedResult && (
              <Button
                variant="outline"
                disabled={isGenerating}
                onClick={() => {
                  onSelectGeneratedEmail({
                    subject: generatedResult.subject,
                    body: generatedResult.body,
                  });
                  onOpenChange(false);
                }}
                className="h-9 border border-white/15 bg-surface-900 text-white hover:bg-white/5 text-xs rounded-md disabled:opacity-50"
              >
                Use in Editor
              </Button>
            )}

            <Button
              type="button"
              onClick={handleGenerate}
              disabled={
                generateMutation.isPending || (activeTab === "result" && isRegenLimitReached)
              }
              className="h-9 bg-brand hover:bg-brand-400 text-white text-xs font-semibold rounded-md px-4 shadow-none disabled:opacity-50"
            >
              {generateMutation.isPending ? (
                <>
                  <Loader2 className="mr-0.5 h-4 w-4 animate-spin" />
                  Generating Email...
                </>
              ) : (
                <>
                  {activeTab === "result" ? "Regenerate Email" : "Generate Email"}
                </>
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default ContextualAIGeneratorModal;
