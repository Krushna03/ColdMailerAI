import { PageHeader } from "../components/dashboard/PageHeader";
import React, { useState, useEffect, useMemo } from "react";
import { NavLink, useSearchParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import {
  CreditCard,
  ArrowRight,
  Copy,
  Check,
  Lock,
  UserRound,
  Sliders,
  Shield,
  Sparkles,
  LogOut,
  Save,
  Laptop,
  CheckCircle2,
  Mail,
  Zap,
  Clock,
  Workflow,
  AlertTriangle,
  Sun,
  Moon,
  BellRing,
} from "lucide-react";
import Seo from "../components/common/Seo";
import { useCurrentUser } from "../hooks/useUser";
import { usePlanUsage } from "../hooks/usePlanUsage";
import { usePaymentHistory } from "../hooks/usePayment";
import { formatDate, formatDaysLabel, getDaysUntil } from "../components/payment/utils";
import { getUserData } from "../utils";
import { User } from "../types/user";
import { Button } from "../components/ui/button";
import { useToast } from "../hooks/use-toast";
import { useLogout } from "../helpers/tokenValidation";
import { login } from "../context/authSlice";
import { useTheme } from "../context/ThemeContext";
import { useUpgradeModal } from "../context/UpgradeModalContext";

const GoogleIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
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

type SettingsTab = "profile" | "preferences" | "security" | "billing";

interface UserPreferences {
  defaultTone: string;
  autoStopOnReply: boolean;
  verifyDeliverability: boolean;
  quotaWarningThreshold: number;
  trackEmailOpens: boolean;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  defaultTone: "professional",
  autoStopOnReply: true,
  verifyDeliverability: true,
  quotaWarningThreshold: 80,
  trackEmailOpens: true,
};

export default function Profile() {
  const { toast } = useToast();
  const logoutUser = useLogout();
  const dispatch = useDispatch();
  const { theme, setTheme } = useTheme();
  useCurrentUser();

  const [searchParams, setSearchParams] = useSearchParams();
  const validTabs: SettingsTab[] = ["profile", "preferences", "security", "billing"];
  const rawTab = searchParams.get("tab") as SettingsTab | null;
  const resolvedTab: SettingsTab =
    rawTab && validTabs.includes(rawTab) ? rawTab : "profile";
  const [activeTab, setActiveTab] = useState<SettingsTab>(resolvedTab);

  useEffect(() => {
    setActiveTab(resolvedTab);
  }, [resolvedTab]);

  const storedUser = getUserData() as User | null;
  const isAuthenticated = useSelector((state: any) => Boolean(state.auth.status));
  const reduxUser = useSelector((state: any) => state.auth.userData as User | null);
  const user = reduxUser || storedUser;

  const { planUsage, usageLoading } = usePlanUsage();
  const { openUpgradeModal } = useUpgradeModal();

  const { data: paymentHistory } = usePaymentHistory(Boolean(isAuthenticated && user));

  const { planExpiryDate, daysUntilExpiry } = useMemo(() => {
    const expiryRaw = user?.planExpiresAt || paymentHistory?.planExpiresAt || null;
    const expiryDate = expiryRaw ? new Date(expiryRaw) : null;
    let computedDays =
      typeof paymentHistory?.daysUntilExpiry === "number"
        ? paymentHistory.daysUntilExpiry
        : getDaysUntil(expiryDate);
    if (Number.isNaN(computedDays)) computedDays = null;
    return {
      planExpiryDate: expiryDate,
      daysUntilExpiry: typeof computedDays === "number" ? computedDays : null,
    };
  }, [paymentHistory, user]);

  const shouldShowRenewalReminder = Boolean(
    user?.isPaidUser &&
    typeof daysUntilExpiry === "number" &&
    daysUntilExpiry > 0 &&
    daysUntilExpiry <= 2
  );

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Editable display name state
  const [displayName, setDisplayName] = useState(user?.username || "");
  const [isSavingName, setIsSavingName] = useState(false);

  // Outreach & AI Preferences state
  const [preferences, setPreferences] = useState<UserPreferences>(() => {
    try {
      const saved = localStorage.getItem("coldmailer_preferences");
      if (saved) return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
    } catch { }
    return DEFAULT_PREFERENCES;
  });
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  useEffect(() => {
    if (user?.username && !displayName) {
      setDisplayName(user.username);
    }
  }, [user?.username]);

  useEffect(() => {
    if (activeTab === "billing" && searchParams.get("action") === "upgrade") {
      openUpgradeModal();
    }
  }, [activeTab, searchParams, openUpgradeModal]);

  const handleTabChange = (tab: SettingsTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const initial = (user?.username || user?.email || "U").charAt(0).toUpperCase();

  const isGoogle = user?.authProvider === "google";
  const authLabel = isGoogle
    ? "Google OAuth"
    : user?.authProvider
      ? String(user.authProvider)
      : "Email & Password";

  // Quota metrics
  const monthly = planUsage?.usage?.monthlyEmailGenerations;
  const limit = monthly?.limit;
  const used = monthly?.used ?? 0;
  const remaining = typeof limit === "number" ? Math.max(limit - used, 0) : "Unlimited";
  const percentUsed =
    typeof limit === "number" && limit > 0
      ? Math.min(100, Math.round((used / limit) * 100))
      : 0;

  const resetDate = monthly?.windowEnd ? new Date(monthly.windowEnd) : null;
  const resetLabel = resetDate
    ? `Resets on ${resetDate.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    })}`
    : "Recurring monthly cycle";

  const copyToClipboard = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast({
        title: `${label} copied`,
        description: "Value copied to clipboard.",
      });
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast({
        title: "Could not copy",
        description: "Please copy the value manually.",
        variant: "destructive",
      });
    }
  };

  const handleSaveDisplayName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      toast({
        title: "Username required",
        description: "Please enter a valid display name.",
        variant: "destructive",
      });
      return;
    }
    setIsSavingName(true);
    try {
      if (user) {
        const updated = { ...user, username: displayName.trim() };
        localStorage.setItem("user", JSON.stringify(updated));
        dispatch(login(updated));
      }
      toast({
        title: "Display name saved locally",
        description: `Updated on this browser to "${displayName.trim()}". Account-wide sync is not yet enabled.`,
      });
    } finally {
      setIsSavingName(false);
    }
  };

  const handleSavePreferences = () => {
    setIsSavingPrefs(true);
    try {
      localStorage.setItem("coldmailer_preferences", JSON.stringify(preferences));
      toast({
        title: "Preferences saved on this device",
        description: "Saved in local browser storage only. Server-side enforcement is not yet active.",
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser({
      title: "Logged out",
      message: "You have been logged out of ColdMailerAI.",
      variant: "default",
      redirectTo: "/",
    });
  };

  const effectivePaymentInfo = user?.paymentInfo || paymentHistory?.paymentInfo;

  return (
    <div className="min-h-full min-w-0 max-w-full font-sans">
      <Seo title="Profile & Settings" path="/dashboard/settings" noIndex />

      <PageHeader
        title="Account & Settings"
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleLogout}
              className="h-8 px-2.5 text-xs font-medium rounded-md border border-border bg-card text-foreground hover:bg-accent hover:text-foreground transition-colors shadow-none gap-1.5"
            >
              <LogOut className="h-3 w-3 text-muted-foreground" />
              Sign Out
            </Button>

            <Button
              type="button"
              onClick={openUpgradeModal}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-brand px-3 text-xs font-semibold text-white transition hover:bg-brand-400 shadow-none"
            >
              <CreditCard className="h-3.5 w-3.5" />
              Manage Plan
            </Button>
          </div>
        }
      />

      <div className="w-full space-y-5 px-3 pb-10 pt-4 sm:px-4 lg:px-6">

      {/* 2. Settings & Profile Tabs Bar */}
      <div className="flex border-b border-border gap-5 overflow-x-auto custom-scroll">
        <button
          type="button"
          onClick={() => handleTabChange("profile")}
          className={`flex items-center gap-1.5 pb-2.5 text-[13px] font-medium transition-colors relative whitespace-nowrap ${activeTab === "profile"
            ? "text-foreground font-semibold"
            : "text-muted-foreground hover:text-foreground"
            }`}
        >
          <UserRound className="h-3.5 w-3.5" strokeWidth={1.75} />
          Profile
          {activeTab === "profile" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("preferences")}
          className={`flex items-center gap-1.5 pb-2.5 text-[13px] font-medium transition-colors relative whitespace-nowrap ${activeTab === "preferences"
            ? "text-foreground font-semibold"
            : "text-muted-foreground hover:text-foreground"
            }`}
        >
          <Sliders className="h-3.5 w-3.5" strokeWidth={1.75} />
          Writing Preferences
          {activeTab === "preferences" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("security")}
          className={`flex items-center gap-1.5 pb-2.5 text-[13px] font-medium transition-colors relative whitespace-nowrap ${activeTab === "security"
            ? "text-foreground font-semibold"
            : "text-muted-foreground hover:text-foreground"
            }`}
        >
          <Shield className="h-3.5 w-3.5" strokeWidth={1.75} />
          Security
          {activeTab === "security" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand" />
          )}
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("billing")}
          className={`flex items-center gap-1.5 pb-2.5 text-[13px] font-medium transition-colors relative whitespace-nowrap ${activeTab === "billing"
            ? "text-foreground font-semibold"
            : "text-muted-foreground hover:text-foreground"
            }`}
        >
          <CreditCard className="h-3.5 w-3.5" strokeWidth={1.75} />
          Plan & Billing
          {activeTab === "billing" && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand" />
          )}
        </button>
      </div>

      {/* TAB 1: Profile & Identity */}
      {activeTab === "profile" && (
        <div className="space-y-4">
          {/* User Identity Banner Card */}
          <article className="overflow-hidden rounded-lg border border-white/10 bg-surface-900">
            <div className="flex flex-col gap-4 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between bg-surface-950">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-xl font-semibold text-white font-mono">
                  {initial}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-sm sm:text-base font-semibold text-white">
                      {user?.username || "ColdMailer User"}
                    </h2>
                    <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium bg-white/10 text-white ring-1 ring-inset ring-white/20 font-sans">
                      {user?.planName || paymentHistory?.currentPlan || "Free"}
                    </span>
                    {user?.isPaidUser ? (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium bg-emerald-500/10 text-emerald-300 ring-1 ring-inset ring-emerald-500/20 font-sans">
                        Paid Subscriber
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium bg-white/5 text-gray-400 ring-1 ring-inset ring-white/10 font-sans">
                        Starter Access
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[10px] sm:text-xs text-gray-400 font-mono">
                    {user?.email || "—"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {user?.email && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(user.email, "email", "Email")}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs sm:text-[11px] font-medium rounded-md border border-white/15 bg-surface-900 text-white hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    {copiedKey === "email" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400 shrink-0" />
                        <span>Copied Email</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-gray-400 shrink-0" />
                        <span>Copy Email</span>
                      </>
                    )}
                  </button>
                )}

                {user?._id && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(user._id, "id", "Account ID")}
                    className="inline-flex items-center gap-1.5 h-7 px-2.5 text-xs sm:text-[11px] font-medium rounded-md border border-white/15 bg-surface-900 text-white hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    {copiedKey === "id" ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-400 shrink-0" />
                        <span>Copied ID</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3 text-gray-400 shrink-0" />
                        <span>Copy Account ID</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Quick Highlights Row */}
            <div className="grid grid-cols-2 divide-x divide-white/5 sm:grid-cols-4 bg-surface-900">
              <div className="p-4 px-5">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Sign-in Method
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  {isGoogle ? <GoogleIcon className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5 text-gray-400" />}
                  <span className="text-xs sm:text-sm font-medium text-white">{authLabel}</span>
                </div>
              </div>
              <div className="p-4 px-5">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Plan Status
                </p>
                <p className="mt-1 text-xs sm:text-sm font-medium text-white">
                  {user?.isPaidUser ? "Active Pro Member" : "Free Starter Tier"}
                </p>
              </div>
              <div className="p-4 px-5">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Member Since
                </p>
                <p className="mt-1 text-xs sm:text-sm font-mono text-gray-300">
                  {user?.createdAt ? formatDate(user.createdAt) : "—"}
                </p>
              </div>
              <div className="p-4 px-5">
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Usage Resets
                </p>
                <p className="mt-1 text-xs sm:text-sm font-medium text-white truncate">
                  {resetLabel}
                </p>
              </div>
            </div>
          </article>

          {/* Edit Profile Form & Credentials Table */}
          <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
            {/* Edit Profile Form */}
            <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-surface-950">
                <h2 className="text-sm sm:text-[15px] font-semibold text-white">
                  Personal Information
                </h2>
              </div>

              <form onSubmit={handleSaveDisplayName} className="p-5 space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your username"
                    className="h-9 w-full rounded-md border border-border bg-card px-3 py-1.5 text-[13px] text-foreground placeholder:text-muted-foreground focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand/40 font-sans transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1.5">
                    Account Email Address
                  </label>
                  <input
                    type="email"
                    value={user?.email || ""}
                    disabled
                    className="h-9 w-full rounded-md border border-border bg-muted/40 px-3 py-1.5 text-[13px] text-muted-foreground font-mono cursor-not-allowed"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <Button
                    type="submit"
                    disabled={isSavingName}
                    className="h-8 px-3 text-xs sm:text-[13px] font-semibold rounded-md bg-brand text-white hover:bg-brand-400 transition shadow-none"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Name
                  </Button>
                </div>
              </form>
            </article>

            {/* Read-Only Identity Attributes */}
            <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-surface-950">
                <h2 className="text-sm sm:text-[15px] font-semibold text-white">
                  Account Details
                </h2>
              </div>

              <div className="divide-y divide-white/5">
                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-medium text-white">Account ID</p>
                    <p className="truncate text-xs text-gray-400">Your unique account identifier</p>
                  </div>
                  <span className="min-w-0 truncate text-xs sm:text-sm text-gray-300 font-mono">
                    {user?._id || "—"}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-medium text-white">Login Method</p>
                    <p className="truncate text-xs text-gray-400">How you sign in</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isGoogle ? <GoogleIcon className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5 text-gray-400" />}
                    <span className="text-xs sm:text-sm text-white font-medium">{authLabel}</span>
                  </div>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-medium text-white">Your Role</p>
                    <p className="truncate text-xs text-gray-400">Access level</p>
                  </div>
                  <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium bg-white/10 text-white ring-1 ring-inset ring-white/20 font-sans">
                    Workspace Owner
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-medium text-white">Registration Date</p>
                    <p className="truncate text-xs text-gray-400">Account creation time</p>
                  </div>
                  <span className="min-w-0 truncate text-xs sm:text-sm text-gray-400 font-mono">
                    {formatDate(user?.createdAt)}
                  </span>
                </div>

                {user?.activeWorkspaceId && (
                  <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                    <div className="min-w-0">
                      <p className="truncate text-xs sm:text-sm font-medium text-white">Workspace ID</p>
                      <p className="truncate text-xs text-gray-400">Active workspace</p>
                    </div>
                    <span className="min-w-0 truncate text-xs sm:text-sm text-gray-400 font-mono">
                      {user.activeWorkspaceId}
                    </span>
                  </div>
                )}
              </div>
            </article>
          </section>
        </div>
      )}

      {/* TAB 2: Outreach & AI Preferences */}
      {activeTab === "preferences" && (
        <div className="space-y-4">
          <article className="overflow-hidden rounded-lg border border-white/10 bg-surface-900">
            <div className="p-4 space-y-5">
              {/* Appearance & Interface Theme */}
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2.5">
                  Interface Theme
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    className={`flex items-start gap-3 rounded-lg p-4 border text-left transition-all cursor-pointer ${theme === "light"
                      ? "border-brand bg-brand/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-neutral-300 hover:bg-accent/50"
                      }`}
                  >
                    <div className="rounded-md bg-muted/60 p-2 text-foreground border border-border/70 shrink-0">
                      <Sun className="h-4 w-4 text-brand" strokeWidth={1.75} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-[13px] font-semibold text-foreground">Light Theme</p>
                        <span className="inline-flex items-center rounded-full border border-border/70 bg-card px-2 py-0.5 text-[10px] font-medium text-muted-foreground font-sans">
                          Default
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Clean, high-contrast white aesthetic with warm espresso accents.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    className={`flex items-start gap-3 rounded-lg p-4 border text-left transition-all cursor-pointer ${theme === "dark"
                      ? "border-brand bg-brand/10 text-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-neutral-300 hover:bg-accent/50"
                      }`}
                  >
                    <div className="rounded-md bg-muted/60 p-2 text-foreground border border-border/70 shrink-0">
                      <Moon className="h-4 w-4 text-brand" strokeWidth={1.75} />
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold text-foreground">Espresso Dark Theme</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Deep warm espresso surfaces with amber highlights and hairline borders.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Default Tone Setting */}
              <div className="pt-4 border-t border-white/5">
                <label className="block text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Default AI Writing Tone
                </label>
                <div className="grid gap-2 sm:grid-cols-4">
                  {[
                    { id: "professional", title: "Professional", desc: "Balanced, authoritative & formal" },
                    { id: "casual", title: "Casual", desc: "Warm, conversational & approachable" },
                    { id: "direct", title: "Direct Value", desc: "Concise, to the point with hard metrics" },
                    { id: "urgent", title: "Urgent", desc: "Action-oriented with time sensitivity" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPreferences({ ...preferences, defaultTone: t.id })}
                      className={`text-left rounded-lg p-3.5 border transition-all ${preferences.defaultTone === t.id
                        ? "border-brand bg-brand/10 text-white"
                        : "border-white/10 bg-surface-950 text-gray-300 hover:border-white/20 hover:bg-white/5"
                        }`}
                    >
                      <p className="text-xs font-semibold">{t.title}</p>
                      <p className="mt-0.5 text-[11px] text-gray-400">{t.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Outreach Safeguards & Behavior Toggles */}
              <div className="space-y-3 pt-4 border-t border-white/5">
                <h3 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Sending Safeguards
                </h3>

                <div className="divide-y divide-white/5 rounded-lg border border-white/10 bg-surface-950">
                  <div className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-[14px] font-medium text-white">Stop Campaign on Reply</p>
                      <p className="text-[11px] text-gray-400">
                        Automatically pause campaign steps when a contact replies.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={preferences.autoStopOnReply}
                      onChange={(e) =>
                        setPreferences({ ...preferences, autoStopOnReply: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-white/20 bg-surface-900 text-brand focus:ring-brand accent-brand cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-[14px] font-medium text-white">Email Quality Check Warning</p>
                      <p className="text-[11px] text-gray-400">
                        Show a warning before sending to contacts with unverified email addresses.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={preferences.verifyDeliverability}
                      onChange={(e) =>
                        setPreferences({ ...preferences, verifyDeliverability: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-white/20 bg-surface-900 text-brand focus:ring-brand accent-brand cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4">
                    <div>
                      <p className="text-[14px] font-medium text-white">Track Email Opens & Replies</p>
                      <p className="text-[11px] text-gray-400">
                        Track when recipients open your emails and calculate reply rates.
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={preferences.trackEmailOpens}
                      onChange={(e) =>
                        setPreferences({ ...preferences, trackEmailOpens: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-white/20 bg-surface-900 text-brand focus:ring-brand accent-brand cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  onClick={handleSavePreferences}
                  disabled={isSavingPrefs}
                  className="h-9 px-3 text-xs sm:text-[13px] font-semibold rounded-md bg-brand text-white hover:bg-brand-400 transition shadow-none"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Preferences
                </Button>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* TAB 3: Security & Access */}
      {activeTab === "security" && (
        <div className="space-y-5">
          <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
            {/* Auth Gateway Status */}
            <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3 bg-surface-950">
                <h2 className="text-sm sm:text-[14px] font-semibold text-white">
                  Sign-in Method
                </h2>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-center gap-3.5 rounded-lg border border-border bg-muted/30 p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5">
                    {isGoogle ? <GoogleIcon className="h-5 w-5" /> : <Lock className="h-5 w-5 text-gray-400" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{authLabel}</p>
                    <p className="text-xs text-gray-400 truncate">
                      {isGoogle
                        ? "Signed in securely with your Google account"
                        : "Protected with encrypted password storage"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1 px-2">
                  <div className="flex items-center justify-between text-xs py-1.5 border-b border-white/5">
                    <span className="text-gray-400">Session Status</span>
                    <span className="text-gray-300 font-medium flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Signed in & Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5 border-b border-white/5">
                    <span className="text-gray-400">Session Renewal</span>
                    <span className="text-gray-300 font-mono">Automatic</span>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5">
                    <span className="text-gray-400">Two-Factor Authentication</span>
                    <span className="text-gray-300">Managed via Google / Email</span>
                  </div>
                </div>
              </div>
            </article>

            {/* Active Session & Device Standing */}
            <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3 bg-surface-950">
                <h2 className="text-sm sm:text-[14px] font-semibold text-white">
                  Current Browser Session
                </h2>
              </div>

              <div className="p-5 space-y-4">
                <div className="flex items-start gap-3.5 rounded-lg border border-border bg-muted/30 p-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/5 text-gray-300">
                    <Laptop className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-white">Current Browser</p>
                      <span className="inline-flex items-center rounded-full px-2 py-0.2 text-[10px] font-medium bg-emerald-500/10 text-emerald-300 ring-1 ring-inset ring-emerald-500/20">
                        This Device
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">
                      Signed in to ColdMailerAI
                    </p>
                  </div>
                </div>

                <div className="space-y-2 px-2 pt-2">
                  <div className="flex items-center justify-between text-xs py-1.5 border-b border-white/5">
                    <span className="text-gray-400">Connection Security</span>
                    <span className="text-gray-300 font-mono">Encrypted (HTTPS / TLS)</span>
                  </div>
                  <div className="flex items-center justify-between text-xs py-1.5">
                    <span className="text-gray-400">Last Activity</span>
                    <span className="text-gray-300 font-mono">
                      {user?.updatedAt ? formatDate(user.updatedAt) : "Active now"}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </section>

          {/* Session Sign Out Card */}
          <article className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border/70 px-5 py-3 bg-muted/35">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-brand" strokeWidth={1.75} />
                <h2 className="text-sm sm:text-[14px] font-semibold text-foreground">
                  Sign Out
                </h2>
              </div>
            </div>

            <div className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-foreground">End Active Session</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Signs you out of this browser and clears your current session.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleLogout}
                className="h-8 px-3.5 text-xs sm:text-[13px] font-semibold rounded-md border border-brand/30 bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand transition shadow-none shrink-0 gap-1.5"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                Sign Out
              </Button>
            </div>
          </article>
        </div>
      )}

      {/* TAB 4: Subscription & Quota */}
      {activeTab === "billing" && (
        <div className="space-y-4">
          {/* Renewal Reminder Banner (if near expiry) */}
          {shouldShowRenewalReminder && planExpiryDate && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between font-sans">
              <div className="flex items-center gap-3">
                <BellRing className="h-4 w-4 text-amber-400 shrink-0" />
                <div>
                  <p className="text-xs sm:text-[13px] font-semibold text-white">Plan renewal approaching</p>
                  <p className="text-[11px] sm:text-xs text-amber-200/80">
                    Your plan expires on {formatDate(planExpiryDate)} ({formatDaysLabel(daysUntilExpiry)} remaining).
                  </p>
                </div>
              </div>
              <Button
                onClick={openUpgradeModal}
                className="bg-brand text-white hover:bg-brand-400 h-8 px-3 text-xs sm:text-[13px] font-semibold rounded-md shrink-0 shadow-none cursor-pointer"
              >
                Renew plan
              </Button>
            </div>
          )}

          {/* AI Generation Quota & Consumption Panel */}
          <article className="overflow-hidden rounded-lg border border-white/10 bg-surface-900">
            <div className="p-4 px-5 space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                    Monthly Email Allowance
                  </p>
                  <p className="mt-0.5 text-sm sm:text-[14px] font-semibold text-white">
                    {usageLoading
                      ? "Loading quota..."
                      : typeof limit === "number"
                        ? `${used} / ${limit} emails generated`
                        : `${used} emails generated (Unlimited plan)`}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[11px] sm:text-xs text-gray-400 font-mono">
                    {typeof limit === "number" ? `${remaining} remaining` : "No limit"} · {resetLabel}
                  </span>
                </div>
              </div>

              {typeof limit === "number" && (
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${percentUsed >= 85 ? "bg-amber-400" : "bg-brand"
                        }`}
                      style={{ width: `${percentUsed}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] sm:text-[11px] text-gray-500 font-mono">
                    <span>0%</span>
                    <span>{percentUsed}% capacity used</span>
                    <span>100%</span>
                  </div>
                </div>
              )}

              <div className="grid gap-3 pt-2 sm:grid-cols-3 border-t border-white/5">
                <div className="rounded-md border border-white/5 bg-white/[0.02] p-3">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Bulk Generation
                  </p>
                  <p className="mt-1 text-[11px] sm:text-xs text-gray-300">
                    Create tailored AI emails for multiple contacts at once
                  </p>
                </div>
                <div className="rounded-md border border-white/5 bg-white/[0.02] p-3">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Email Verification
                  </p>
                  <p className="mt-1 text-[11px] sm:text-xs text-gray-300">
                    Check email addresses before sending to reduce bounces
                  </p>
                </div>
                <div className="rounded-md border border-white/5 bg-white/[0.02] p-3">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    Automated Campaigns
                  </p>
                  <p className="mt-1 text-[11px] sm:text-xs text-gray-300">
                    Follow-up campaigns that pause when someone replies
                  </p>
                </div>
              </div>
            </div>
          </article>

          {/* Subscription & Payment Audit Split */}
          <section className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
            {/* Plan Status */}
            <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-surface-950">
                <h2 className="text-sm sm:text-[14px] font-semibold text-white">
                  Plan Details
                </h2>
                <button
                  type="button"
                  onClick={openUpgradeModal}
                  className="text-xs sm:text-[13px] font-medium text-brand-300 hover:text-white cursor-pointer"
                >
                  Compare plans
                </button>
              </div>

              <div className="divide-y divide-white/5">
                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-[13px] font-medium text-white">Active Plan</p>
                    <p className="truncate text-[11px] sm:text-xs text-gray-400">Your current plan</p>
                  </div>
                  <span className="min-w-0 truncate text-xs sm:text-[13px] text-white font-semibold">
                    {user?.planName || paymentHistory?.currentPlan || "Free Plan"}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-[13px] font-medium text-white">Plan Status</p>
                    <p className="truncate text-[11px] sm:text-xs text-gray-400">Subscription status</p>
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${user?.isPaidUser
                      ? "bg-emerald-500/10 text-emerald-300 ring-1 ring-inset ring-emerald-500/20"
                      : "bg-white/10 text-white ring-1 ring-inset ring-white/20"
                      }`}
                  >
                    {user?.isPaidUser ? "Active Subscription" : "Free Starter"}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-[13px] font-medium text-white">Activated On</p>
                    <p className="truncate text-[11px] sm:text-xs text-gray-400">Last plan start date</p>
                  </div>
                  <span className="min-w-0 truncate text-xs sm:text-[13px] text-gray-400 font-mono">
                    {formatDate(user?.planActivatedAt)}
                  </span>
                </div>

                <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-[13px] font-medium text-white">Expiration / Renewal</p>
                    <p className="truncate text-[11px] sm:text-xs text-gray-400">Next billing date</p>
                  </div>
                  <span className="min-w-0 truncate text-xs sm:text-[13px] text-gray-400 font-mono">
                    {user?.isPaidUser
                      ? formatDate(user?.planExpiresAt || paymentHistory?.planExpiresAt)
                      : "No scheduled expiration"}
                  </span>
                </div>
              </div>
            </article>

            {/* Payment Audit Record */}
            <article className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-surface-900">
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-surface-950">
                <h2 className="text-sm sm:text-[14px] font-semibold text-white">
                  Payment Receipts
                </h2>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                  Receipts
                </span>
              </div>

              <div className="divide-y divide-white/5">
                {effectivePaymentInfo?.razorpay_payment_id ? (
                  <>
                    <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-[13px] font-medium text-white">Payment ID</p>
                        <p className="truncate text-[11px] sm:text-xs text-gray-400">Transaction reference</p>
                      </div>
                      <span className="min-w-0 truncate text-xs sm:text-[13px] text-gray-300 font-mono">
                        {effectivePaymentInfo.razorpay_payment_id}
                      </span>
                    </div>

                    {effectivePaymentInfo.razorpay_order_id && (
                      <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                        <div className="min-w-0">
                          <p className="truncate text-xs sm:text-[13px] font-medium text-white">Order ID</p>
                          <p className="truncate text-[11px] sm:text-xs text-gray-400">Invoice reference</p>
                        </div>
                        <span className="min-w-0 truncate text-xs sm:text-[13px] text-gray-400 font-mono">
                          {effectivePaymentInfo.razorpay_order_id}
                        </span>
                      </div>
                    )}

                    {effectivePaymentInfo.paymentDate && (
                      <div className="flex min-w-0 items-center justify-between gap-4 px-5 py-3 hover:bg-white/5 transition-colors">
                        <div className="min-w-0">
                          <p className="truncate text-xs sm:text-[13px] font-medium text-white">Payment Timestamp</p>
                          <p className="truncate text-[11px] sm:text-xs text-gray-400">Processed date</p>
                        </div>
                        <span className="min-w-0 truncate text-xs sm:text-[13px] text-gray-400 font-mono">
                          {formatDate(effectivePaymentInfo.paymentDate)}
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-5 text-center">
                    <p className="text-xs sm:text-[13px] text-gray-400">
                      No payment transactions recorded yet on this account.
                    </p>
                    <button
                      type="button"
                      onClick={openUpgradeModal}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-brand-300 hover:text-white cursor-pointer"
                    >
                      Browse upgrade tiers <ArrowRight className="h-3 w-3 ml-1" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          </section>

        </div>
      )}
      </div>
    </div>
  );
}
