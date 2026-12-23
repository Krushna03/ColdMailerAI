import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { RootState } from "../context/store";
import Seo from "../components/common/Seo";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useExtractSenderProfileUrl, useUpdateSenderProfile } from "../hooks/useUser";
import {
  computeSenderProfileCompleteness,
  SenderCtaStyle,
  SenderEmailLength,
  SenderProfile,
  SenderUseCase,
} from "../types/user";
import { Globe, Loader2, Plus, Save, X } from "lucide-react";

export default function SenderProfilePage() {
  const { toast } = useToast();
  const user = useSelector((state: RootState) => state.auth.userData);
  const updateProfile = useUpdateSenderProfile();
  const extractUrl = useExtractSenderProfileUrl();

  const [autofillUrl, setAutofillUrl] = useState("");
  const [newBullet, setNewBullet] = useState("");
  const [newBannedWord, setNewBannedWord] = useState("");

  const [form, setForm] = useState<SenderProfile>({
    useCase: "client_sales",
    name: "",
    title: "",
    company: "",
    valueProposition: "",
    proofPoint: "",
    targetAudience: "",
    defaultTone: "professional",
    defaultCta: "quick_question",
    preferredLength: "short",
    language: "English",
    phone: "",
    linkedinUrl: "",
    portfolioUrl: "",
    meetingLink: "",
    resumeUrl: "",
    writingSample: "",
    signatureBlock: "",
    bannedWords: [],
    highlightBullets: [],
  });

  useEffect(() => {
    if (!user) return;
    const p = user.senderProfile || {};
    setForm({
      useCase: p.useCase || "client_sales",
      name: p.name || user.username || "",
      title: p.title || "",
      company: p.company || "",
      valueProposition: p.valueProposition || "",
      proofPoint: p.proofPoint || "",
      targetAudience: p.targetAudience || "",
      defaultTone: p.defaultTone || "professional",
      defaultCta: p.defaultCta || "quick_question",
      preferredLength: p.preferredLength || "short",
      language: p.language || "English",
      phone: p.phone || "",
      linkedinUrl: p.linkedinUrl || "",
      portfolioUrl: p.portfolioUrl || "",
      meetingLink: p.meetingLink || "",
      resumeUrl: p.resumeUrl || "",
      writingSample: p.writingSample || "",
      signatureBlock: p.signatureBlock || "",
      bannedWords: p.bannedWords || [],
      highlightBullets: p.highlightBullets || [],
    });
  }, [user]);

  const updateField = <K extends keyof SenderProfile>(key: K, value: SenderProfile[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const completeness = computeSenderProfileCompleteness(form);

  const handleAutoFill = async () => {
    if (!autofillUrl.trim()) return;
    try {
      const extracted = await extractUrl.mutateAsync(autofillUrl.trim());
      setForm((prev) => ({
        ...prev,
        company: extracted.company || prev.company,
        valueProposition: extracted.valueProposition || prev.valueProposition,
        targetAudience: extracted.targetAudience || prev.targetAudience,
        proofPoint: extracted.proofPoint || prev.proofPoint,
      }));
      toast({
        title: "Details extracted",
        description: "Review the extracted fields and click Save Profile.",
      });
    } catch (err: any) {
      toast({
        title: "Could not extract from URL",
        description: err?.response?.data?.message || err.message || "Enter details manually.",
        variant: "destructive",
      });
    }
  };

  const handleAddBullet = () => {
    const val = newBullet.trim();
    if (!val) return;
    const current = form.highlightBullets || [];
    if (current.length >= 6) return;
    updateField("highlightBullets", [...current, val.slice(0, 180)]);
    setNewBullet("");
  };

  const handleAddBannedWord = () => {
    const val = newBannedWord.trim();
    if (!val) return;
    const current = form.bannedWords || [];
    if (current.length >= 20 || current.includes(val)) return;
    updateField("bannedWords", [...current, val.slice(0, 40)]);
    setNewBannedWord("");
  };

  const handleSave = async () => {
    try {
      await updateProfile.mutateAsync({
        senderProfile: form,
        onboardingCompleted: true,
      });
      toast({
        title: "Sender profile saved",
        description: "All AI generators will now use your updated context.",
      });
    } catch (err: any) {
      toast({
        title: "Could not save profile",
        description: err?.response?.data?.message || err.message || "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-w-0 max-w-full space-y-5 font-sans">
      <Seo title="Sender Profile" path="/dashboard/profile" noIndex />

      <section className="flex flex-col gap-3 border-b border-white/10 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Sender Profile
          </h1>
          <p className="mt-1 max-w-xl text-sm text-gray-400">
            Your identity, pitch, proof, and voice reused automatically across every AI email draft.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={updateProfile.isPending}
            className="h-9 gap-1.5 rounded-md bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-400 shadow-none"
          >
            {updateProfile.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Profile
          </Button>
        </div>
      </section>

      {/* Completeness Card */}
      <article className="rounded-lg border border-white/10 bg-surface-900 px-4 py-3 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Profile Completeness
          </p>
          <span className="font-mono text-sm font-semibold text-brand-300 tabular-nums">
            {completeness.percent}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full bg-brand transition-[width] duration-300"
            style={{ width: `${completeness.percent}%` }}
          />
        </div>
        {completeness.missing.length > 0 && (
          <p className="text-xs text-gray-400">
            Add for sharper emails:{" "}
            <span className="text-gray-300">{completeness.missing.join(", ")}</span>
          </p>
        )}
      </article>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Identity & Use Case */}
        <article className="rounded-lg border border-white/10 bg-surface-900 p-4 space-y-3.5">
          <h2 className="text-sm font-semibold text-white">Identity &amp; Goal</h2>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Auto-fill from URL
            </label>
            <div className="flex gap-2">
              <Input
                value={autofillUrl}
                onChange={(e) => setAutofillUrl(e.target.value)}
                placeholder="https://yourcompany.com"
                className="h-9 flex-1 rounded-md border-white/15 bg-surface-950 font-mono text-xs text-white md:text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAutoFill}
                disabled={!autofillUrl.trim() || extractUrl.isPending}
                className="h-9 gap-1 rounded-md border-white/15 bg-surface-900 px-3 text-xs font-medium text-white hover:bg-white/5 shadow-none"
              >
                {extractUrl.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Globe className="h-3.5 w-3.5" />
                )}
                Fetch
              </Button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Primary Use Case
              </label>
              <Select
                value={form.useCase || "client_sales"}
                onValueChange={(v) => updateField("useCase", v as SenderUseCase)}
              >
                <SelectTrigger className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white [&>span]:text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="job_search" className="text-xs">Job Search</SelectItem>
                  <SelectItem value="client_sales" className="text-xs">Client Sales</SelectItem>
                  <SelectItem value="agency" className="text-xs">Agency / Partnership</SelectItem>
                  <SelectItem value="recruiting" className="text-xs">Recruiting</SelectItem>
                  <SelectItem value="networking" className="text-xs">Networking</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Your Name
              </label>
              <Input
                value={form.name || ""}
                onChange={(e) => updateField("name", e.target.value)}
                className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Role / Title
              </label>
              <Input
                value={form.title || ""}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="e.g. Full Stack Developer"
                className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Company
              </label>
              <Input
                value={form.company || ""}
                onChange={(e) => updateField("company", e.target.value)}
                placeholder="Optional"
                className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
              />
            </div>
          </div>
        </article>

        {/* Links & Contact */}
        <article className="rounded-lg border border-white/10 bg-surface-900 p-4 space-y-3.5">
          <h2 className="text-sm font-semibold text-white">Links &amp; Contact Details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                LinkedIn URL
              </label>
              <Input
                value={form.linkedinUrl || ""}
                onChange={(e) => updateField("linkedinUrl", e.target.value)}
                placeholder="https://linkedin.com/in/you"
                className="h-9 rounded-md border-white/15 bg-surface-950 font-mono text-xs text-white md:text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Portfolio / Website
              </label>
              <Input
                value={form.portfolioUrl || ""}
                onChange={(e) => updateField("portfolioUrl", e.target.value)}
                placeholder="https://yoursite.com"
                className="h-9 rounded-md border-white/15 bg-surface-950 font-mono text-xs text-white md:text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Meeting / Calendar Link
              </label>
              <Input
                value={form.meetingLink || ""}
                onChange={(e) => updateField("meetingLink", e.target.value)}
                placeholder="https://cal.com/you"
                className="h-9 rounded-md border-white/15 bg-surface-950 font-mono text-xs text-white md:text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Resume / Deck Link
              </label>
              <Input
                value={form.resumeUrl || ""}
                onChange={(e) => updateField("resumeUrl", e.target.value)}
                placeholder="https://drive.google.com/..."
                className="h-9 rounded-md border-white/15 bg-surface-950 font-mono text-xs text-white md:text-xs"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Phone (optional)
              </label>
              <Input
                value={form.phone || ""}
                onChange={(e) => updateField("phone", e.target.value)}
                placeholder="+91 ..."
                className="h-9 rounded-md border-white/15 bg-surface-950 font-mono text-xs text-white md:text-xs"
              />
            </div>
          </div>
        </article>

        {/* Pitch, Proof & Writing Defaults */}
        <article className="rounded-lg border border-white/10 bg-surface-900 p-4 space-y-3.5">
          <h2 className="text-sm font-semibold text-white">Pitch, Proof &amp; Defaults</h2>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              1-Line Pitch / Value Proposition
            </label>
            <Textarea
              value={form.valueProposition || ""}
              onChange={(e) => updateField("valueProposition", e.target.value)}
              rows={2}
              placeholder="What you build, offer, or specialize in..."
              className="rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Proof Point / Credibility
            </label>
            <Input
              value={form.proofPoint || ""}
              onChange={(e) => updateField("proofPoint", e.target.value)}
              placeholder="e.g. Shipped SaaS app with 2k+ users"
              className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Target Audience
            </label>
            <Input
              value={form.targetAudience || ""}
              onChange={(e) => updateField("targetAudience", e.target.value)}
              placeholder="e.g. HR / Engineering managers hiring React devs"
              className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Default Tone
              </label>
              <Select
                value={form.defaultTone || "professional"}
                onValueChange={(v) => updateField("defaultTone", v)}
              >
                <SelectTrigger className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white [&>span]:text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional" className="text-xs">Professional</SelectItem>
                  <SelectItem value="friendly" className="text-xs">Friendly</SelectItem>
                  <SelectItem value="concise" className="text-xs">Concise</SelectItem>
                  <SelectItem value="persuasive" className="text-xs">Persuasive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Default CTA Style
              </label>
              <Select
                value={form.defaultCta || "quick_question"}
                onValueChange={(v) => updateField("defaultCta", v as SenderCtaStyle)}
              >
                <SelectTrigger className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white [&>span]:text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="quick_question" className="text-xs">Quick question</SelectItem>
                  <SelectItem value="book_call" className="text-xs">Book short call</SelectItem>
                  <SelectItem value="referral" className="text-xs">Ask for referral</SelectItem>
                  <SelectItem value="share_link" className="text-xs">Share link / deck</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Preferred Length
              </label>
              <Select
                value={form.preferredLength || "short"}
                onValueChange={(v) => updateField("preferredLength", v as SenderEmailLength)}
              >
                <SelectTrigger className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white [&>span]:text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ultra_short" className="text-xs">Ultra-short (40-70w)</SelectItem>
                  <SelectItem value="short" className="text-xs">Short (55-100w)</SelectItem>
                  <SelectItem value="detailed" className="text-xs">Detailed (100-140w)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Language
              </label>
              <Input
                value={form.language || "English"}
                onChange={(e) => updateField("language", e.target.value)}
                placeholder="English"
                className="h-9 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
              />
            </div>
          </div>
        </article>

        {/* Power Context */}
        <article className="rounded-lg border border-white/10 bg-surface-900 p-4 space-y-3.5">
          <h2 className="text-sm font-semibold text-white">Voice, Highlights &amp; Signature</h2>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Highlight Bullets (max 6 — AI picks 1 per email)
            </label>
            <div className="flex gap-2">
              <Input
                value={newBullet}
                onChange={(e) => setNewBullet(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddBullet();
                  }
                }}
                placeholder="e.g. Built Node.js + MongoDB billing engine"
                className="h-8 flex-1 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddBullet}
                disabled={(form.highlightBullets?.length || 0) >= 6}
                className="h-8 gap-1 rounded-md border-white/15 bg-surface-900 px-2.5 text-xs text-white shadow-none"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {(form.highlightBullets || []).length > 0 && (
              <div className="space-y-1.5">
                {(form.highlightBullets || []).map((b, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-md border border-white/10 bg-surface-950 px-2.5 py-1.5 text-xs text-gray-200"
                  >
                    <span className="truncate">{b}</span>
                    <button
                      type="button"
                      aria-label={`Remove highlight ${idx + 1}`}
                      onClick={() =>
                        updateField(
                          "highlightBullets",
                          (form.highlightBullets || []).filter((_, i) => i !== idx)
                        )
                      }
                      className="text-gray-400 hover:text-red-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Words to Never Use
            </label>
            <div className="flex gap-2">
              <Input
                value={newBannedWord}
                onChange={(e) => setNewBannedWord(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddBannedWord();
                  }
                }}
                placeholder="e.g. synergy, guru, touch base"
                className="h-8 flex-1 rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddBannedWord}
                className="h-8 gap-1 rounded-md border-white/15 bg-surface-900 px-2.5 text-xs text-white shadow-none"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>
            {(form.bannedWords || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {(form.bannedWords || []).map((w) => (
                  <span
                    key={w}
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-surface-950 px-2 py-0.5 text-[11px] text-gray-300"
                  >
                    {w}
                    <button
                      type="button"
                      aria-label={`Remove banned word ${w}`}
                      onClick={() =>
                        updateField(
                          "bannedWords",
                          (form.bannedWords || []).filter((item) => item !== w)
                        )
                      }
                      className="text-gray-400 hover:text-red-400"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Writing Sample (&ldquo;Sound like me&rdquo;)
            </label>
            <Textarea
              value={form.writingSample || ""}
              onChange={(e) => updateField("writingSample", e.target.value)}
              rows={3}
              placeholder="Paste one real email you wrote before. AI mirrors your tone and rhythm without copying facts."
              className="rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Default Signature Block (appended automatically)
            </label>
            <Textarea
              value={form.signatureBlock || ""}
              onChange={(e) => updateField("signatureBlock", e.target.value)}
              rows={3}
              placeholder={"Best,\nKrushna Sakhare\nhttps://linkedin.com/in/you"}
              className="rounded-md border-white/15 bg-surface-950 text-xs text-white md:text-xs"
            />
          </div>
        </article>
      </div>
    </div>
  );
}
