import React, { useState } from "react";
import { Clock, Mail, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useErrorToast } from "@/hooks/useErrorToast";
import { useContactMutation } from "../hooks/useAuth";

export default function Contact() {
  const { toast } = useToast();
  const showErrorToast = useErrorToast();
  const { mutate: sendContact, isPending: loading } = useContactMutation();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const email = formData.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast({
        title: "Invalid email",
        description: "Please enter a valid email address.",
        variant: "destructive",
      });
      return;
    }

    sendContact(
      {
        name: formData.name.trim(),
        email,
        message: formData.message.trim(),
        source: "contact",
      },
      {
        onSuccess: (res: any) => {
          if (res.status === 200) {
            toast({
              title: "Message submitted",
              description:
                "Thanks for reaching out. We received your message and will reply soon.",
            });
            setFormData({ email: "", name: "", message: "" });
            return;
          }

          toast({
            title: "Could not submit message",
            description: res.data?.message || "Please try again.",
            variant: "destructive",
          });
        },
        onError: (error: any) => {
          showErrorToast(error, {
            title: "Could not submit message",
            fallback: "An unexpected error occurred. Please try again later.",
          });
        },
      }
    );
  };

  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);

  const quickTopics = [
    {
      label: "Custom team plan",
      template: "Hi, we're interested in a custom team plan for our outreach volume.",
    },
    {
      label: "Mailbox & SMTP setup",
      template: "Hi, I need help connecting our Gmail / Outlook / SMTP mailbox.",
    },
    {
      label: "Campaigns & CSV import",
      template: "Hi, I have a question about importing leads or setting up sequences.",
    },
    {
      label: "AI inbox & replies",
      template: "Hi, I have a question about syncing replies or AI reply classification.",
    },
    {
      label: "Billing & upgrades",
      template: "Hi, I'd like help with my subscription plan, limits, or billing.",
    },
    {
      label: "Product feedback",
      template: "Hi, I'd like to share feedback or request a feature for ColdMailerAI:",
    },
  ];

  const handleSelectTopic = (label: string, template: string) => {
    setSelectedTopic(label);
    setFormData((prev) => ({ ...prev, message: template }));
  };

  return (
    <div className="flex flex-col lg:flex-row gap-12 lg:gap-16 relative">
      {/* Left side - Text content */}
      <div className="lg:w-1/2 flex flex-col justify-start gap-8">
        <div className="space-y-4">
          <h2 className="text-2xl sm:text-4xl font-medium tracking-[-0.03em] leading-tight text-white">
            Questions or custom team needs?
          </h2>
          <p className="text-gray-400 text-sm sm:text-base leading-relaxed max-w-md">
            Reach out for onboarding help, custom sending volume, or feedback on your outreach workflow.
          </p>
        </div>

        <div className="lt-card-lift rounded-xl border border-white/10 bg-surface-900 p-6 space-y-5">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Quick topics (click to prefill)
            </p>
            <div className="flex flex-wrap gap-2">
              {quickTopics.map((topic) => {
                const active = selectedTopic === topic.label;
                return (
                  <button
                    key={topic.label}
                    type="button"
                    onClick={() => handleSelectTopic(topic.label, topic.template)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "border-brand bg-brand text-white"
                        : "border-white/10 bg-surface-950 text-gray-300 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2 text-xs font-mono text-gray-400">
            <div className="flex items-center gap-2 text-gray-300">
              <Mail className="h-3.5 w-3.5 text-brand-300 shrink-0" />
              <span>krushnasakhare965@gmail.com</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>Typical response within 24 hours</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="lg:w-1/2">
        <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-white/10 bg-surface-900 p-6 sm:p-8 transition-colors hover:border-white/20">
          <div className="space-y-1.5">
            <label htmlFor="name" className="text-gray-200 block text-sm font-medium">
              Name
            </label>
            <input
              type="text"
              id="name"
              name="name"
              placeholder="Jane Smith"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-surface-950 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-gray-200 block text-sm font-medium">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              placeholder="jane@company.com"
              value={formData.email}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-surface-950 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="message" className="text-gray-200 block text-sm font-medium">
              Message
            </label>
            <textarea
              id="message"
              name="message"
              rows={4}
              placeholder="Tell us about your outreach volume or question..."
              value={formData.message}
              onChange={handleChange}
              className="w-full px-4 py-2.5 rounded-lg bg-surface-950 border border-white/10 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={
              loading ||
              !formData.name.trim() ||
              !formData.email.trim() ||
              !formData.message.trim()
            }
            className="lt-btn-press w-full min-h-[44px] px-5 bg-brand hover:bg-brand-400 disabled:opacity-50 text-white text-sm font-medium rounded-full transition-colors"
          >
            {loading ? "Sending..." : "Send Message"}
          </button>
        </form>
      </div>
    </div>
  );
}
