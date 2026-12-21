import { Building2, Crown, Zap, LucideIcon } from "lucide-react";

export const ENTERPRISE_CONTACT_EMAIL = "krushnasakhare965@gmail.com";

export interface PricingPlan {
  name: string;
  price: string;
  period: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
  features: string[];
  buttonText: string;
  id: string;
  buttonVariant: "outline" | "default";
  popular: boolean;
  isCustom: boolean;
}

export const plans: PricingPlan[] = [
  {
    name: "Starter",
    price: "Free",
    period: "forever",
    description: "Try AI email generation and core outreach tools",
    icon: Zap,
    iconClassName: "h-6 w-6 text-brand",
    features: [
      "10 AI emails per month",
      "1 revision per email",
      "Tone & intent customization",
      "Contacts CRM & CSV import",
      "Copy & export functionality",
    ],
    buttonText: "Get Started",
    id: "GETSTARTED",
    buttonVariant: "outline",
    popular: false,
    isCustom: false,
  },
  {
    name: "Professional",
    price: "$15",
    period: "per month",
    description: "For founders and teams running daily outbound",
    icon: Crown,
    iconClassName: "h-6 w-6 text-brand",
    features: [
      "100 AI emails per month",
      "3 revisions per email",
      "Bulk AI batch generation",
      "Auto-pausing campaigns & mailboxes",
      "Unified AI reply inbox",
    ],
    buttonText: "Upgrade to Pro",
    id: "STARTFREETRIAL",
    buttonVariant: "default",
    popular: true,
    isCustom: false,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "pricing",
    description: "Custom volume, mailboxes, and support for agencies",
    icon: Building2,
    iconClassName: "h-6 w-6 text-brand",
    features: [
      "Custom monthly email volume",
      "Higher revision & batch limits",
      "Multiple connected mailboxes",
      "Dedicated onboarding & support",
      "Custom terms for teams",
    ],
    buttonText: "Contact sales",
    id: "ENTERPRISE",
    buttonVariant: "outline",
    popular: false,
    isCustom: true,
  },
];
