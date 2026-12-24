import { PageHeader } from "../components/dashboard/PageHeader";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Mail,
  ShieldCheck,
  Send,
  RefreshCw,
  Server,
  Activity,
  Settings,
  Trash2,
  PauseCircle,
  PlayCircle,
  ArrowRight,
  Lock,
  HelpCircle,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  AlertTriangle,
  KeyRound,
  Search,
  MoreHorizontal,
  Plus,
} from "lucide-react";
import Seo from "../components/common/Seo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../components/ui/dropdown-menu";
import { parseMailboxError } from "../utils/mailboxErrors";
import {
  useMailboxes,
  useConnectSmtpMailbox,
  useConnectGoogleMailbox,
  useConnectMicrosoftMailbox,
  useUpdateMailboxSettings,
  useTestMailboxConnection,
  useDeleteMailbox,
} from "../hooks/useMailboxes";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Checkbox } from "../components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../components/ui/dialog";
import ConfirmDeleteDialog from "../components/common/ConfirmDeleteDialog";
import { useToast } from "../hooks/use-toast";
import { api } from "../utils";

const GoogleIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
    />
    <path
      fill="#4285F4"
      d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
    />
    <path
      fill="#FBBC05"
      d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3 0-.8.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15.1c0 2.8.7 5.4 1.9 7.8l3.7-2.9z"
    />
    <path
      fill="#34A853"
      d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16c1.8 3.7 5.6 7 10.1 7z"
    />
  </svg>
);

const OutlookIcon = ({ className = "h-4 w-4" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#0078D4" d="M11 2H2v9h9V2z" />
    <path fill="#002050" d="M22 2h-9v9h9V2z" />
    <path fill="#40E0D0" d="M11 13H2v9h9v-9z" />
    <path fill="#2899F5" d="M22 13h-9v9h9v-9z" />
  </svg>
);

export default function Mailboxes() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const { data: mailboxes = [], isLoading, isFetching } = useMailboxes();
  const connectSmtpMutation = useConnectSmtpMailbox();
  const connectGoogleMutation = useConnectGoogleMailbox();
  const connectMicrosoftMutation = useConnectMicrosoftMailbox();
  const updateSettingsMutation = useUpdateMailboxSettings();
  const testConnectionMutation = useTestMailboxConnection();
  const deleteMailboxMutation = useDeleteMailbox();

  // Modals state
  const [smtpModalOpen, setSmtpModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [activeMailbox, setActiveMailbox] = useState(null);
  const [isOAuthRedirecting, setIsOAuthRedirecting] = useState(false);
  const [smtpHelpOpen, setSmtpHelpOpen] = useState(false);
  const [smtpHelpProvider, setSmtpHelpProvider] = useState("gmail");
  const [copiedField, setCopiedField] = useState(null);

  // Delete confirmation dialog
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [mailboxToDelete, setMailboxToDelete] = useState(null);

  // List filter & search (Chimp Mail editorial table style)
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Form states
  const [smtpForm, setSmtpForm] = useState({
    email: "",
    name: "",
    smtpHost: "",
    smtpPort: "587",
    smtpSecure: false,
    smtpUser: "",
    smtpPass: "",
    dailyLimit: "50",
  });

  const [settingsForm, setSettingsForm] = useState({
    name: "",
    dailyLimit: 50,
    isDefault: false,
    warmupEnabled: false,
  });

  // Handle OAuth callback on mount
  useEffect(() => {
    const oauthError = searchParams.get("error");
    const errorDesc = searchParams.get("error_description");
    if (oauthError) {
      toast({
        title: "OAuth Authorization Cancelled or Failed",
        description: errorDesc || oauthError,
        variant: "destructive",
      });
      searchParams.delete("error");
      searchParams.delete("error_description");
      searchParams.delete("state");
      searchParams.delete("session_state");
      setSearchParams(searchParams, { replace: true });
      return;
    }

    const callbackType = searchParams.get("callback");
    const code = searchParams.get("code");
    const state = searchParams.get("state");

    let provider = callbackType;
    if (!provider && code) {
      if (state) {
        try {
          // state is a signed JWT (header.payload.signature)
          const parts = state.split(".");
          if (parts.length >= 2) {
            const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
            const payload = JSON.parse(atob(base64));
            if (payload.provider === "gmail" || payload.provider === "google") {
              provider = "google";
            } else if (payload.provider === "outlook" || payload.provider === "microsoft") {
              provider = "outlook";
            }
          }
        } catch (e) {
          console.error("Failed to parse OAuth state:", e);
        }
      }

      // Fallback heuristics if state payload could not be extracted
      if (!provider) {
        if (searchParams.has("session_state")) {
          provider = "outlook";
        } else if (searchParams.has("authuser") || searchParams.has("prompt")) {
          provider = "google";
        }
      }
    }

    if (code && provider) {
      const redirectUri = `${window.location.origin}/dashboard/mailboxes`;
      if (provider === "google") {
        connectGoogleMutation.mutate(
          { code, redirectUri },
          {
            onSettled: () => {
              searchParams.delete("code");
              searchParams.delete("callback");
              searchParams.delete("state");
              searchParams.delete("scope");
              searchParams.delete("prompt");
              searchParams.delete("authuser");
              setSearchParams(searchParams, { replace: true });
            },
          }
        );
      } else if (provider === "outlook") {
        connectMicrosoftMutation.mutate(
          { code, redirectUri },
          {
            onSettled: () => {
              searchParams.delete("code");
              searchParams.delete("callback");
              searchParams.delete("state");
              searchParams.delete("session_state");
              setSearchParams(searchParams, { replace: true });
            },
          }
        );
      }
    } else if (code && !provider) {
      // Clear unrecognized code to prevent stale repeated attempts
      searchParams.delete("code");
      searchParams.delete("state");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams]);

  // Initiate Google OAuth
  const handleConnectGmail = async () => {
    try {
      setIsOAuthRedirecting(true);
      const redirectUri = `${window.location.origin}/dashboard/mailboxes`;
      const res = await api.get(
        `/api/v1/mailboxes/oauth/google/url?redirectUri=${encodeURIComponent(redirectUri)}`
      );
      if (res.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      setIsOAuthRedirecting(false);
      toast({
        title: "OAuth Initialization Failed",
        description:
          err.response?.data?.message || "Could not generate Google authorization URL.",
        variant: "destructive",
      });
    }
  };

  // Initiate Microsoft OAuth
  const handleConnectOutlook = async () => {
    try {
      setIsOAuthRedirecting(true);
      const redirectUri = `${window.location.origin}/dashboard/mailboxes`;
      const res = await api.get(
        `/api/v1/mailboxes/oauth/microsoft/url?redirectUri=${encodeURIComponent(redirectUri)}`
      );
      if (res.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      setIsOAuthRedirecting(false);
      toast({
        title: "OAuth Initialization Failed",
        description:
          err.response?.data?.message ||
          "Could not generate Microsoft authorization URL.",
        variant: "destructive",
      });
    }
  };

  // Handle SMTP form submit
  const handleSmtpSubmit = (e) => {
    e.preventDefault();
    if (!smtpForm.email || !smtpForm.smtpHost || !smtpForm.smtpPass) {
      toast({
        title: "Required Fields Missing",
        description: "Please fill in email, host, port, and password.",
        variant: "destructive",
      });
      return;
    }

    connectSmtpMutation.mutate(
      {
        ...smtpForm,
        smtpPort: Number(smtpForm.smtpPort),
        dailyLimit: Number(smtpForm.dailyLimit) || 50,
      },
      {
        onSuccess: () => {
          setSmtpModalOpen(false);
          setSmtpForm({
            email: "",
            name: "",
            smtpHost: "",
            smtpPort: "587",
            smtpSecure: false,
            smtpUser: "",
            smtpPass: "",
            dailyLimit: "50",
          });
        },
      }
    );
  };

  // Open settings modal
  const openSettings = (mailbox) => {
    setActiveMailbox(mailbox);
    setSettingsForm({
      name: mailbox.name || "",
      dailyLimit: mailbox.dailyLimit || 50,
      isDefault: Boolean(mailbox.isDefault),
      warmupEnabled: Boolean(mailbox.warmupEnabled),
    });
    setSettingsModalOpen(true);
  };

  const handleSettingsSave = (e) => {
    e.preventDefault();
    if (!activeMailbox) return;

    updateSettingsMutation.mutate(
      {
        mailboxId: activeMailbox._id,
        name: settingsForm.name,
        dailyLimit: Number(settingsForm.dailyLimit),
        isDefault: settingsForm.isDefault,
        warmupEnabled: settingsForm.warmupEnabled,
      },
      {
        onSuccess: () => {
          setSettingsModalOpen(false);
          setActiveMailbox(null);
        },
      }
    );
  };

  // Toggle pause/active
  const togglePause = (mailbox) => {
    const newStatus = mailbox.status === "paused" ? "active" : "paused";
    updateSettingsMutation.mutate({
      mailboxId: mailbox._id,
      status: newStatus,
    });
  };

  // Open delete dialog
  const promptDelete = (mailbox) => {
    setMailboxToDelete(mailbox);
    setDeleteConfirmOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!mailboxToDelete) return;
    deleteMailboxMutation.mutate(mailboxToDelete._id, {
      onSettled: () => {
        setDeleteConfirmOpen(false);
        setMailboxToDelete(null);
      },
    });
  };

  // 1-Click reconnect for mailboxes in error/expired state
  const handleReconnectMailbox = (mailbox: any) => {
    if (mailbox.provider === "gmail") {
      handleConnectGmail();
    } else if (mailbox.provider === "outlook") {
      handleConnectOutlook();
    } else if (mailbox.provider === "smtp") {
      setSmtpForm({
        email: mailbox.email || "",
        name: mailbox.name || "",
        smtpHost: mailbox.smtpConfig?.host || "",
        smtpPort: String(mailbox.smtpConfig?.port || 587),
        smtpSecure: Boolean(mailbox.smtpConfig?.secure),
        smtpUser: mailbox.smtpConfig?.username || mailbox.email || "",
        smtpPass: "",
        dailyLimit: String(mailbox.dailyLimit || 50),
      });
      setSmtpModalOpen(true);
    }
  };

  const handleActionByType = (actionType: string, mailbox: any) => {
    if (actionType === "reconnect_google") {
      handleConnectGmail();
    } else if (actionType === "reconnect_outlook") {
      handleConnectOutlook();
    } else if (actionType === "configure_smtp") {
      handleReconnectMailbox(mailbox);
    } else if (actionType === "edit_settings") {
      openSettings(mailbox);
    } else {
      testConnectionMutation.mutate(mailbox._id);
    }
  };

  // Aggregated stats
  const totalMailboxes = mailboxes.length;
  const activeCount = mailboxes.filter((m) => m.status === "active" && !m.health?.lastError).length;
  const pausedCount = mailboxes.filter((m) => m.status === "paused").length;
  const errorCount = mailboxes.filter((m) => m.status === "error" || Boolean(m.health?.lastError)).length;
  const totalSentToday = mailboxes.reduce((acc, m) => acc + (m.sentToday || 0), 0);
  const totalDailyCapacity = mailboxes.reduce((acc, m) => acc + (m.dailyLimit || 50), 0);
  const totalQuotaPercent =
    totalDailyCapacity > 0
      ? Math.min(100, Math.round((totalSentToday / totalDailyCapacity) * 100))
      : 0;
  const avgHealth =
    totalMailboxes > 0
      ? Math.round(
        mailboxes.reduce((acc, m) => acc + (m.health?.score ?? 100), 0) /
        totalMailboxes
      )
      : 100;

  const filteredMailboxes = mailboxes.filter((m) => {
    const hasErr = m.status === "error" || Boolean(m.health?.lastError);
    if (statusFilter === "active" && (m.status !== "active" || hasErr)) return false;
    if (statusFilter === "paused" && m.status !== "paused") return false;
    if (statusFilter === "error" && !hasErr) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (m.email || "").toLowerCase().includes(q) ||
      (m.name || "").toLowerCase().includes(q) ||
      (m.provider || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-full min-w-0 max-w-full bg-background font-sans text-foreground">
      <Seo title="Email Accounts" path="/dashboard/mailboxes" noIndex />

      <PageHeader
        title="Email Accounts"
        actions={
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  disabled={isOAuthRedirecting}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
                >
                  Connect provider
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-elev-2"
              >
                <DropdownMenuItem
                  onClick={handleConnectGmail}
                  className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium focus:bg-accent"
                >
                  <GoogleIcon className="h-3.5 w-3.5" />
                  Google Workspace (Gmail)
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleConnectOutlook}
                  className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium focus:bg-accent"
                >
                  <OutlookIcon className="h-3.5 w-3.5" />
                  Microsoft 365 (Outlook)
                </DropdownMenuItem>
                <DropdownMenuSeparator className="my-1 bg-border" />
                <DropdownMenuItem
                  onClick={() => setSmtpModalOpen(true)}
                  className="cursor-pointer gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium focus:bg-accent"
                >
                  <Server className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                  Custom SMTP server
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              type="button"
              onClick={() => setSmtpModalOpen(true)}
              className="flex h-8 items-center gap-1.5 rounded-md bg-brand px-3.5 text-xs font-semibold text-white shadow-none transition-colors hover:bg-brand-400 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />
              Add SMTP
            </Button>
          </div>
        }
      />

      <div className="w-full space-y-5 px-3 pb-12 pt-5 sm:px-4 lg:px-6">
        {/* Unified horizontal summary strip (editorial Chimp Mail density) */}
        <section className="grid grid-cols-2 divide-border/70 overflow-hidden rounded-xl border border-border bg-card shadow-elev-1 lg:grid-cols-4 lg:divide-x">
          <div className="border-b border-r border-border/70 px-5 py-4 lg:border-b-0 lg:border-r-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Connected
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-medium leading-none tracking-tight text-foreground tabular-nums">
                {totalMailboxes}
              </span>
              <span className="text-xs text-muted-foreground">
                {activeCount} active
              </span>
            </div>
          </div>

          <div className="border-b border-border/70 px-5 py-4 lg:border-b-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Sent today
            </p>
            <div className="mt-1.5 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-medium leading-none tracking-tight text-foreground tabular-nums">
                {totalSentToday}
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                / {totalDailyCapacity}
              </span>
            </div>
          </div>

          <div className="border-r border-border/70 px-5 py-4 lg:border-r-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Sender health
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-medium leading-none tracking-tight text-foreground tabular-nums">
                {avgHealth}%
              </span>
              <span className="text-xs text-muted-foreground">avg score</span>
            </div>
          </div>

          <div className="px-5 py-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Security
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="font-mono text-lg font-medium leading-none tracking-tight text-foreground tabular-nums">
                AES-256
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                <Lock className="h-2.5 w-2.5" strokeWidth={2} />
                Encrypted
              </span>
            </div>
          </div>
        </section>

        {/* Main Accounts Panel (Chimp Mail campaigns-list layout) */}
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-elev-1">
          {/* Toolbar: Filter Tabs + Search */}
          <div className="flex flex-col gap-3 border-b border-border/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: "all", label: "All", count: totalMailboxes },
                { id: "active", label: "Active", count: activeCount },
                { id: "paused", label: "Paused", count: pausedCount },
                { id: "error", label: "Needs attention", count: errorCount },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${
                    statusFilter === tab.id
                      ? "bg-accent text-foreground font-semibold"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10px] text-muted-foreground tabular-nums">
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                strokeWidth={1.75}
              />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search email or provider..."
                className="h-8 rounded-md border-border bg-background pl-8 text-xs text-foreground placeholder:text-muted-foreground focus-visible:ring-ring/40"
              />
            </div>
          </div>

          {mailboxes.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-border bg-muted/60 text-brand">
                <Mail className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-foreground">
                No email accounts connected
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
                Connect Gmail, Outlook, or a custom SMTP server below to start sending personalized outreach.
              </p>
            </div>
          ) : filteredMailboxes.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-foreground">No matching accounts</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try clearing your search or switching status filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setSearchQuery("");
                }}
                className="mt-3 text-xs font-medium text-brand hover:underline"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Column Header */}
              <div className="hidden grid-cols-12 items-center gap-4 border-b border-border/60 bg-muted/30 px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:grid">
                <div className="col-span-5">Account</div>
                <div className="col-span-2">Status</div>
                <div className="col-span-2">Daily Quota</div>
                <div className="col-span-1 text-right">Health</div>
                <div className="col-span-2 text-right">Actions</div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-border/60">
                {filteredMailboxes.map((mailbox) => {
                  const quotaPercent = Math.min(
                    100,
                    Math.round(((mailbox.sentToday || 0) / (mailbox.dailyLimit || 50)) * 100)
                  );
                  const isTesting =
                    testConnectionMutation.isPending &&
                    testConnectionMutation.variables === mailbox._id;
                  const hasError = mailbox.status === "error" || Boolean(mailbox.health?.lastError);
                  const isPaused = mailbox.status === "paused";
                  const healthScore = mailbox.health?.score ?? 100;
                  const errorDetails = hasError
                    ? parseMailboxError(mailbox.health?.lastError, mailbox.provider)
                    : null;

                  return (
                    <div
                      key={mailbox._id}
                      className="px-5 py-3.5 transition-colors hover:bg-accent/35"
                    >
                      <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12 md:gap-4">
                        {/* Account */}
                        <div className="flex min-w-0 items-center gap-3 md:col-span-5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40">
                            {mailbox.provider === "gmail" ? (
                              <GoogleIcon className="h-4 w-4" />
                            ) : mailbox.provider === "outlook" ? (
                              <OutlookIcon className="h-4 w-4" />
                            ) : (
                              <Server className="h-4 w-4 text-brand" strokeWidth={1.75} />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-mono text-[13px] font-medium text-foreground">
                                {mailbox.email}
                              </p>
                              {mailbox.isDefault && (
                                <span className="inline-flex items-center rounded-full border border-brand/25 bg-brand/10 px-1.5 py-0 text-[10px] font-medium text-brand">
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {mailbox.name ? `${mailbox.name} · ` : ""}
                              {mailbox.provider.toUpperCase()}
                            </p>
                          </div>
                        </div>

                        {/* Status */}
                        <div className="md:col-span-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2 py-0.5 text-[11px] font-medium text-foreground">
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                hasError
                                  ? "bg-destructive"
                                  : isPaused
                                  ? "bg-muted-foreground"
                                  : "bg-emerald-600 dark:bg-emerald-400"
                              }`}
                            />
                            {hasError ? "Action needed" : isPaused ? "Paused" : "Active"}
                          </span>
                        </div>

                        {/* Daily Quota */}
                        <div className="md:col-span-2">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-medium text-foreground tabular-nums">
                              {mailbox.sentToday || 0} / {mailbox.dailyLimit}
                            </span>
                            <span className="font-mono text-muted-foreground tabular-nums">
                              {quotaPercent}%
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                quotaPercent > 90 ? "bg-amber-600" : "bg-brand"
                              }`}
                              style={{ width: `${quotaPercent}%` }}
                            />
                          </div>
                        </div>

                        {/* Health */}
                        <div className="md:col-span-1 md:text-right">
                          <span className="font-mono text-xs font-medium text-foreground tabular-nums">
                            {healthScore}%
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1.5 md:col-span-2 md:justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => testConnectionMutation.mutate(mailbox._id)}
                            disabled={isTesting}
                            className="h-7 gap-1.5 rounded-md border-border bg-card px-2.5 text-xs font-medium text-foreground shadow-none hover:bg-accent hover:text-foreground"
                          >
                            <RefreshCw
                              className={`h-3 w-3 text-muted-foreground ${
                                isTesting ? "animate-spin text-brand" : ""
                              }`}
                            />
                            {isTesting ? "Testing" : "Test"}
                          </Button>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <button
                                type="button"
                                aria-label={`Actions for ${mailbox.email}`}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                              >
                                <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                              </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                              align="end"
                              className="w-44 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-elev-2"
                            >
                              {errorDetails && (
                                <DropdownMenuItem
                                  onClick={() => handleActionByType(errorDetails.actionType, mailbox)}
                                  className="cursor-pointer gap-2 rounded-md text-xs font-medium text-brand focus:bg-accent focus:text-brand"
                                >
                                  <KeyRound className="h-3.5 w-3.5" strokeWidth={1.75} />
                                  {errorDetails.actionLabel}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => togglePause(mailbox)}
                                className="cursor-pointer gap-2 rounded-md text-xs focus:bg-accent"
                              >
                                {isPaused ? (
                                  <>
                                    <PlayCircle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                    Resume sending
                                  </>
                                ) : (
                                  <>
                                    <PauseCircle className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                    Pause sending
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => openSettings(mailbox)}
                                className="cursor-pointer gap-2 rounded-md text-xs focus:bg-accent"
                              >
                                <Settings className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.75} />
                                Account settings
                              </DropdownMenuItem>
                              <DropdownMenuSeparator className="my-1 bg-border" />
                              <DropdownMenuItem
                                onClick={() => promptDelete(mailbox)}
                                className="cursor-pointer gap-2 rounded-md text-xs text-destructive focus:bg-destructive/10 focus:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                                Disconnect
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      {/* Inline compact error strip */}
                      {errorDetails && (
                        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 items-start gap-2.5">
                            <AlertTriangle
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive"
                              strokeWidth={1.75}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-destructive">
                                {errorDetails.title}
                              </p>
                              <p className="text-[11px] text-foreground/80">
                                {errorDetails.message}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleActionByType(errorDetails.actionType, mailbox)}
                            className="h-7 shrink-0 rounded-md bg-brand px-2.5 text-xs font-semibold text-white shadow-none hover:bg-brand-400"
                          >
                            {errorDetails.actionLabel}
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Quiet provider quick-connect strip (Chimp Mail RevenueWidget style) */}
        <section className="rounded-xl border border-border bg-card p-5 shadow-elev-1">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold tracking-tight text-foreground">
                Add another sending account
              </h2>
              <p className="text-xs text-muted-foreground">
                Scale outbound volume safely by rotating across multiple connected inboxes.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleConnectGmail}
              disabled={isOAuthRedirecting}
              className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-left transition-all hover:border-neutral-300 hover:bg-accent/40 disabled:opacity-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <GoogleIcon className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    Google Workspace
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">OAuth 2.0</p>
                </div>
              </div>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                strokeWidth={1.75}
              />
            </button>

            <button
              type="button"
              onClick={handleConnectOutlook}
              disabled={isOAuthRedirecting}
              className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-left transition-all hover:border-neutral-300 hover:bg-accent/40 disabled:opacity-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <OutlookIcon className="h-4 w-4 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    Microsoft 365
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">OAuth 2.0</p>
                </div>
              </div>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                strokeWidth={1.75}
              />
            </button>

            <button
              type="button"
              onClick={() => setSmtpModalOpen(true)}
              className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-left transition-all hover:border-neutral-300 hover:bg-accent/40"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Server className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} />
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    Custom SMTP
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    SES, SendGrid, Mailgun
                  </p>
                </div>
              </div>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                strokeWidth={1.75}
              />
            </button>
          </div>
        </section>

      {/* Connect Custom SMTP Modal */}
      <Dialog open={smtpModalOpen} onOpenChange={setSmtpModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto border border-border bg-card p-0 text-foreground shadow-elev-3 sm:rounded-xl">
          <DialogHeader className="space-y-1 border-b border-border px-6 pb-4 pt-5 text-left">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground sm:text-lg">
              Connect Custom Email (SMTP)
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Enter your email server details below. We&apos;ll test the connection before saving it securely.
            </DialogDescription>
          </DialogHeader>

          {/* SMTP Help Guide - Collapsible */}
          <div className="border-b border-border">
            <button
              type="button"
              onClick={() => setSmtpHelpOpen(!smtpHelpOpen)}
              className="flex w-full items-center justify-between px-6 py-3 text-left transition-colors hover:bg-accent/50"
            >
              <span className="flex items-center gap-2 text-xs font-medium text-brand">
                <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                How to find your SMTP details?
              </span>
              {smtpHelpOpen ? (
                <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              )}
            </button>

            {smtpHelpOpen && (
              <div className="px-6 pb-4 animate-in fade-in slide-in-from-top-1 duration-200">
                {/* Provider Tabs */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {[
                    { id: "gmail", label: "Gmail", color: "#EA4335" },
                    { id: "outlook", label: "Outlook", color: "#0078D4" },
                    { id: "zoho", label: "Zoho", color: "#E8453C" },
                    { id: "sendgrid", label: "SendGrid", color: "#1A82E2" },
                    { id: "mailgun", label: "Mailgun", color: "#F06B57" },
                    { id: "ses", label: "Amazon SES", color: "#FF9900" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSmtpHelpProvider(p.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-all ${smtpHelpProvider === p.id
                        ? "bg-accent text-foreground ring-1 ring-border"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                        }`}
                      style={smtpHelpProvider === p.id ? { borderBottom: `2px solid ${p.color}` } : {}}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {/* Provider Content */}
                {(() => {
                  const providers = {
                    gmail: {
                      host: "smtp.gmail.com",
                      port: "587",
                      secure: false,
                      username: "Your full Gmail address",
                      steps: [
                        { text: "Enable 2-Factor Authentication on your Google Account", link: "https://myaccount.google.com/signinoptions/two-step-verification" },
                        { text: "Go to App Passwords page", link: "https://myaccount.google.com/apppasswords" },
                        { text: 'Select "Mail" as the app → Generate' },
                        { text: "Copy the 16-character password and use it as SMTP Password" },
                      ],
                    },
                    outlook: {
                      host: "smtp.office365.com",
                      port: "587",
                      secure: false,
                      username: "Your full Outlook / Microsoft 365 email",
                      steps: [
                        { text: "Go to Microsoft Security settings", link: "https://account.microsoft.com/security" },
                        { text: 'Navigate to Advanced Security → App Passwords' },
                        { text: "Create a new App Password and copy it" },
                        { text: "Use your email as username, app password as SMTP Password" },
                      ],
                    },
                    zoho: {
                      host: "smtp.zoho.com",
                      port: "465",
                      secure: true,
                      username: "Your full Zoho email address",
                      steps: [
                        { text: "Go to Zoho Accounts → Security", link: "https://accounts.zoho.com/home#security/security_pwd" },
                        { text: "Generate an Application-Specific Password" },
                        { text: "Use port 465 with SSL/TLS enabled" },
                        { text: "Use the app-specific password as SMTP Password" },
                      ],
                    },
                    sendgrid: {
                      host: "smtp.sendgrid.net",
                      port: "587",
                      secure: false,
                      username: "apikey (use this literal string)",
                      steps: [
                        { text: "Go to SendGrid Dashboard → Settings → API Keys", link: "https://app.sendgrid.com/settings/api_keys" },
                        { text: 'Create an API Key with "Mail Send" permissions' },
                        { text: 'Set SMTP Username to the literal word: apikey' },
                        { text: "Paste your API key as the SMTP Password" },
                      ],
                    },
                    mailgun: {
                      host: "smtp.mailgun.org",
                      port: "587",
                      secure: false,
                      username: "Your Mailgun SMTP username",
                      steps: [
                        { text: "Go to Mailgun Dashboard → Sending → Domain Settings", link: "https://app.mailgun.com/mg/sending/domains" },
                        { text: 'Select your domain → SMTP Credentials' },
                        { text: "Copy the SMTP username (e.g. postmaster@yourdomain.com)" },
                        { text: "Reset or copy the SMTP password" },
                      ],
                    },
                    ses: {
                      host: "email-smtp.<region>.amazonaws.com",
                      port: "587",
                      secure: false,
                      username: "SMTP credentials from IAM",
                      steps: [
                        { text: "Go to AWS SES Console → SMTP Settings", link: "https://console.aws.amazon.com/ses/home#/smtp" },
                        { text: '"Create SMTP Credentials" → downloads an IAM user CSV' },
                        { text: "Replace <region> in host with your SES region (e.g. us-east-1)" },
                        { text: "Use the SMTP Username & Password from the CSV file" },
                      ],
                    },
                  };

                  const p = providers[smtpHelpProvider];
                  const copyToClipboard = (text, field) => {
                    navigator.clipboard.writeText(text);
                    setCopiedField(field);
                    setTimeout(() => setCopiedField(null), 1500);
                  };

                  return (
                    <div className="space-y-3 animate-in fade-in duration-150">
                      {/* Quick-fill settings */}
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: "Host", value: p.host, key: "host" },
                          { label: "Port", value: p.port, key: "port" },
                          { label: "SSL/TLS", value: p.secure ? "Yes" : "No", key: "secure" },
                        ].map((item) => (
                          <div
                            key={item.key}
                            role="button"
                            tabIndex={0}
                            aria-label={`Copy ${item.label}: ${item.value}`}
                            className="group relative rounded-md bg-white/[0.04] border border-white/[0.06] px-2.5 py-2 cursor-pointer hover:bg-white/[0.07] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                            onClick={() => copyToClipboard(item.value, item.key)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                copyToClipboard(item.value, item.key);
                              }
                            }}
                            title={`Click to copy: ${item.value}`}
                          >
                            <div className="text-[11px] uppercase tracking-wider text-gray-500 mb-0.5">{item.label}</div>
                            <div className="text-xs text-white font-mono flex items-center justify-between">
                              <span className="truncate">{item.value}</span>
                              {copiedField === item.key ? (
                                <Check className="h-3 w-3 text-green-400 shrink-0 ml-1" />
                              ) : (
                                <Copy className="h-3 w-3 text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1" />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-md bg-white/[0.04] border border-white/[0.06] px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-gray-500 mb-0.5">Username</div>
                        <div className="text-xs text-gray-200">{p.username}</div>
                      </div>

                      {/* Auto-fill button */}
                      <button
                        type="button"
                        onClick={() => {
                          setSmtpForm((prev) => ({
                            ...prev,
                            smtpHost: p.host.includes("<region>") ? prev.smtpHost : p.host,
                            smtpPort: p.port,
                            smtpSecure: p.secure,
                            smtpUser: smtpHelpProvider === "sendgrid" ? "apikey" : prev.smtpUser,
                          }));
                        }}
                        className="w-full rounded-md border border-brand/20 px-3 py-1.5 text-[11px] font-medium text-brand-300 hover:bg-brand/5 transition-colors"
                      >
                        Auto-fill Host, Port & Security settings
                      </button>

                      {/* Steps */}
                      <div className="space-y-1.5">
                        <div className="text-[10px] uppercase tracking-wider text-gray-500">Steps to get your password</div>
                        <ol className="space-y-1">
                          {p.steps.map((step, i) => (
                            <li key={i} className="flex items-start gap-2 text-[11px] text-gray-300">
                              <span className="shrink-0 flex items-center justify-center h-4 w-4 rounded-full bg-white/[0.06] text-[9px] font-bold text-gray-400 mt-0.5">
                                {i + 1}
                              </span>
                              <span className="leading-relaxed">
                                {step.text}
                                {step.link && (
                                  <a
                                    href={step.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 ml-1 text-brand-300 hover:text-brand-200 underline decoration-brand-300/30 hover:decoration-brand-200/50"
                                  >
                                    Open <ExternalLink className="h-2.5 w-2.5" />
                                  </a>
                                )}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <form onSubmit={handleSmtpSubmit}>
            <div className="space-y-4 px-6 py-5">
              <div>
                <label className="text-xs font-medium text-foreground">
                  Email Address <span className="text-destructive">*</span>
                </label>
                <Input
                  type="email"
                  required
                  placeholder="name@company.com"
                  value={smtpForm.email}
                  onChange={(e) => setSmtpForm({ ...smtpForm, email: e.target.value })}
                  className="mt-1 h-9 rounded-md border-border bg-background text-xs text-foreground focus-visible:ring-ring/40 sm:text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground">
                  Sender Display Name
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Alex from Acme"
                  value={smtpForm.name}
                  onChange={(e) => setSmtpForm({ ...smtpForm, name: e.target.value })}
                  className="mt-1 h-9 rounded-md border-border bg-background text-xs text-foreground focus-visible:ring-ring/40 sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-foreground">
                    SMTP Host <span className="text-destructive">*</span>
                  </label>
                  <Input
                    type="text"
                    required
                    placeholder="smtp.mailgun.org"
                    value={smtpForm.smtpHost}
                    onChange={(e) => setSmtpForm({ ...smtpForm, smtpHost: e.target.value })}
                    className="mt-1 h-9 rounded-md border-border bg-background text-xs text-foreground focus-visible:ring-ring/40 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">
                    SMTP Port <span className="text-destructive">*</span>
                  </label>
                  <Input
                    type="number"
                    required
                    placeholder="587"
                    value={smtpForm.smtpPort}
                    onChange={(e) => setSmtpForm({ ...smtpForm, smtpPort: e.target.value })}
                    className="mt-1 h-9 rounded-md border-border bg-background text-xs text-foreground focus-visible:ring-ring/40 sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-foreground">SMTP Username</label>
                  <Input
                    type="text"
                    placeholder="Same as email if blank"
                    value={smtpForm.smtpUser}
                    onChange={(e) => setSmtpForm({ ...smtpForm, smtpUser: e.target.value })}
                    className="mt-1 h-9 rounded-md border-border bg-background text-xs text-foreground focus-visible:ring-ring/40 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-foreground">
                    SMTP Password <span className="text-destructive">*</span>
                  </label>
                  <Input
                    type="password"
                    required
                    placeholder="••••••••••••"
                    value={smtpForm.smtpPass}
                    onChange={(e) => setSmtpForm({ ...smtpForm, smtpPass: e.target.value })}
                    className="mt-1 h-9 rounded-md border-border bg-background text-xs text-foreground focus-visible:ring-ring/40 sm:text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border/70 pt-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="smtp-secure-toggle"
                    checked={smtpForm.smtpSecure}
                    onCheckedChange={(checked) => setSmtpForm({ ...smtpForm, smtpSecure: Boolean(checked) })}
                  />
                  <label htmlFor="smtp-secure-toggle" className="cursor-pointer select-none text-xs text-foreground">
                    Use SSL/TLS (Port 465)
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Daily Limit:</span>
                  <Input
                    type="number"
                    min="1"
                    max="2000"
                    value={smtpForm.dailyLimit}
                    onChange={(e) => setSmtpForm({ ...smtpForm, dailyLimit: e.target.value })}
                    className="h-8 w-20 rounded-md border-border bg-background text-center font-mono text-xs text-foreground"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="flex flex-row items-center justify-end gap-2 border-t border-border bg-muted/35 px-6 py-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSmtpModalOpen(false)}
                className="h-8 rounded-md border-border bg-card text-xs font-medium text-foreground hover:bg-accent hover:text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={connectSmtpMutation.isPending}
                className="h-8 rounded-md bg-brand text-xs font-semibold text-white shadow-none hover:bg-brand-400"
              >
                {connectSmtpMutation.isPending ? "Verifying & Saving..." : "Test & Connect"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Settings Modal */}
      <Dialog open={settingsModalOpen} onOpenChange={setSettingsModalOpen}>
        <DialogContent className="max-w-md overflow-hidden border border-border bg-card p-0 text-foreground shadow-elev-3 sm:rounded-xl">
          <DialogHeader className="space-y-1 border-b border-border px-6 pb-4 pt-5 text-left">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground sm:text-lg">
              Account Settings
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update the sender name, daily send limit, and default account for {activeMailbox?.email}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSettingsSave}>
            <div className="space-y-4 px-6 py-5">
              <div>
                <label className="text-xs font-medium text-foreground">Sender Display Name</label>
                <Input
                  type="text"
                  value={settingsForm.name}
                  onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                  className="mt-1 h-9 rounded-md border-border bg-background text-xs text-foreground sm:text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground">
                  Daily Send Limit (emails / day)
                </label>
                <Input
                  type="number"
                  min="1"
                  max="2000"
                  value={settingsForm.dailyLimit}
                  onChange={(e) => setSettingsForm({ ...settingsForm, dailyLimit: Number(e.target.value) || 0 })}
                  className="mt-1 h-9 rounded-md border-border bg-background font-mono text-xs text-foreground sm:text-sm"
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Recommended safe limit: 50 emails/day for newly connected inboxes.
                </p>
              </div>

              <div className="space-y-3 border-t border-border/70 pt-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="settings-default-toggle"
                    checked={settingsForm.isDefault}
                    onCheckedChange={(checked) =>
                      setSettingsForm({ ...settingsForm, isDefault: Boolean(checked) })
                    }
                  />
                  <label htmlFor="settings-default-toggle" className="cursor-pointer select-none text-xs text-foreground">
                    Set as default sender for this workspace
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <Checkbox
                    id="settings-warmup-toggle"
                    checked={settingsForm.warmupEnabled}
                    onCheckedChange={(checked) =>
                      setSettingsForm({ ...settingsForm, warmupEnabled: Boolean(checked) })
                    }
                  />
                  <label htmlFor="settings-warmup-toggle" className="cursor-pointer select-none text-xs text-foreground">
                    Enable automated gradual warmup schedule
                  </label>
                </div>
              </div>
            </div>

            <DialogFooter className="flex flex-row items-center justify-end gap-2 border-t border-border bg-muted/35 px-6 py-3.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSettingsModalOpen(false)}
                className="h-8 rounded-md border-border bg-card text-xs font-medium text-foreground hover:bg-accent hover:text-foreground"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updateSettingsMutation.isPending}
                className="h-8 rounded-md bg-brand text-xs font-semibold text-white shadow-none hover:bg-brand-400"
              >
                {updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Disconnect Mailbox Confirmation Dialog */}
      <ConfirmDeleteDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Disconnect Email Account"
        description={`Are you sure you want to disconnect ${mailboxToDelete?.email}? You won't be able to send emails from this account unless you connect it again.`}
        confirmText="Disconnect"
        isDeleting={deleteMailboxMutation.isPending}
        onConfirm={handleDeleteConfirm}
      />
      </div>
    </div>
  );
}
