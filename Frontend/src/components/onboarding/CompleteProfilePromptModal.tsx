import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { useUpdateSenderProfile } from "../../hooks/useUser";
import { computeSenderProfileCompleteness, User } from "../../types/user";
import {
  ArrowRight,
  Link2,
  Loader2,
  ShieldCheck,
  Sparkles,
  Target,
  UserCheck,
} from "lucide-react";

const PROFILE_BENEFITS = [
  {
    icon: ShieldCheck,
    title: "Eliminate generic placeholders",
    description:
      "AI uses your real name, role, company, and signature instead of [Your Name] or filler lines.",
  },
  {
    icon: Target,
    title: "Tailor every email to your goal",
    description:
      "Set your outreach type (sales, job search, recruiting, agency, or networking) so tone and structure fit.",
  },
  {
    icon: Sparkles,
    title: "Match your voice & proof points",
    description:
      "Share your pitch, key wins, banned words, and a writing sample so drafts actually sound like you.",
  },
  {
    icon: Link2,
    title: "Auto-insert the right links",
    description:
      "Keep your booking link, LinkedIn, portfolio, or resume ready so CTAs are accurate and ready to send.",
  },
];

interface CompleteProfilePromptModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: User;
}

export default function CompleteProfilePromptModal({
  open,
  onOpenChange,
  user,
}: CompleteProfilePromptModalProps) {
  const navigate = useNavigate();
  const updateProfile = useUpdateSenderProfile();
  const completeness = computeSenderProfileCompleteness(user?.senderProfile);

  const handleGoToProfile = () => {
    onOpenChange(false);
    navigate("/dashboard/profile");
  };

  const handleSkip = async () => {
    try {
      await updateProfile.mutateAsync({ onboardingSkipped: true });
    } catch {
      // Allow closing even if request fails
    }
    onOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (updateProfile.isPending) return;
    if (!nextOpen) {
      // Dismissing without going to Profile shouldn't trap the user; treat as skip
      void handleSkip();
      return;
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col gap-0 overflow-hidden border-white/10 bg-surface-900 p-0 text-white shadow-none sm:rounded-lg">
        <DialogHeader className="space-y-1.5 border-b border-white/10 bg-surface-950 px-5 py-4 pr-12 text-left">
          <DialogTitle className="text-lg font-semibold tracking-tight text-white">
            Complete your Sender Profile first
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed text-gray-400">
            Takes about 2 minutes. Adding your context once helps AI write sharper, ready-to-send
            outreach that needs far less editing.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Completeness Bar */}
          <div className="rounded-md border border-white/10 bg-surface-950 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Profile completeness
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-white">
                {completeness.percent}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-brand transition-[width] duration-300"
                style={{ width: `${Math.max(completeness.percent, 4)}%` }}
              />
            </div>
          </div>

          {/* Purpose / Benefits */}
          <div>
            <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Why this matters
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {PROFILE_BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-lg border border-white/10 bg-surface-950 p-3"
                  >
                    <p className="text-xs font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-gray-400">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-[11px] leading-relaxed text-gray-400">
            Applied automatically across{" "}
            <span className="font-medium text-white">Bulk Email Generator</span>,{" "}
            <span className="font-medium text-white">Single AI Drafts</span>,{" "}
            <span className="font-medium text-white">Campaigns</span>, and{" "}
            <span className="font-medium text-white">AI Reply Assistant</span>.
          </p>
        </div>

        <DialogFooter className="flex items-center justify-between gap-2 border-t border-white/10 bg-surface-950 px-5 py-3.5 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSkip}
            disabled={updateProfile.isPending}
            className="h-8 gap-1.5 px-2.5 text-xs text-gray-400 hover:text-white"
          >
            {updateProfile.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Skip for now
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleGoToProfile}
            disabled={updateProfile.isPending}
            className="h-9 gap-1.5 rounded-md bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-400 shadow-none"
          >
            Complete Profile
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
