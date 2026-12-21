export interface NavigationLink {
  label: string;
  target: string;
  offset: number;
}

export const navigationLinks: NavigationLink[] = [
  { label: "Features", target: "features", offset: -80 },
  { label: "Pricing", target: "pricing", offset: -80 },
  { label: "Testimonials", target: "testimonials", offset: -80 },
  { label: "FAQs", target: "faqs", offset: -80 },
  { label: "Contact", target: "contact", offset: -80 },
];

export interface Feature {
  title: string;
  description: string;
  iconName: "sparkles" | "users" | "layers" | "workflow" | "mail" | "inbox";
}

export const features: Feature[] = [
  {
    title: "AI Email & Reply Studio",
    description:
      "Generate tailored cold emails and contextual replies with custom tone presets and instant revisions.",
    iconName: "sparkles",
  },
  {
    title: "Contacts CRM & CSV Import",
    description:
      "Import spreadsheets with preview, organize by category, verify deliverability, and save dynamic segments.",
    iconName: "users",
  },
  {
    title: "Bulk AI Batch Generation",
    description:
      "Generate personalized drafts for entire contact lists at once with live background progress tracking.",
    iconName: "layers",
  },
  {
    title: "Auto-Pausing Campaigns",
    description:
      "Run multi-step follow-up sequences that automatically pause the moment a prospect replies.",
    iconName: "workflow",
  },
  {
    title: "Gmail, Outlook & SMTP",
    description:
      "Connect your mailboxes with one-click connection tests, daily send limits, and health monitoring.",
    iconName: "mail",
  },
  {
    title: "Unified AI Inbox",
    description:
      "Sync inbound replies and auto-classify intent: Interested, Meeting Request, OOO, or Unsubscribe.",
    iconName: "inbox",
  },
];

export interface WorkflowStep {
  step: string;
  title: string;
  subtitle: string;
}

export const workflowSteps: WorkflowStep[] = [
  { step: "01", title: "Import Leads", subtitle: "CSV upload & segments" },
  { step: "02", title: "Batch AI Drafts", subtitle: "Personalized at scale" },
  { step: "03", title: "Build Campaigns", subtitle: "Auto pause on reply" },
  { step: "04", title: "Manage Replies", subtitle: "AI classified inbox" },
];
