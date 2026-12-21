export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const faqData: FaqItem[] = [
  {
    id: "item-1",
    question: "What does ColdMailerAI actually include?",
    answer:
      "ColdMailerAI is a complete outreach workspace: an AI cold email & contextual reply generator, a Contacts CRM with CSV import and saved segments, bulk AI batch generation, multi-step automated campaigns, Gmail/Outlook/SMTP mailbox connections, and a unified inbox with AI reply classification.",
  },
  {
    id: "item-2",
    question: "How do multi-step campaigns and auto-pause work?",
    answer:
      "You can build sequences with multiple follow-up steps and custom delays, enroll leads or segments in one click, and monitor the live sending queue. As soon as a prospect replies, ColdMailerAI automatically pauses their sequence so you never send an awkward follow-up.",
  },
  {
    id: "item-3",
    question: "Which email accounts can I connect for sending?",
    answer:
      "You can connect Google (Gmail), Microsoft (Outlook), or any custom SMTP mailbox directly in the Email Accounts dashboard. Each mailbox supports connection testing, health monitoring, and configurable daily send limits.",
  },
  {
    id: "item-4",
    question: "How does the Unified Inbox & AI reply classification work?",
    answer:
      "Inbound replies from your connected mailboxes sync into one unified inbox. Our AI automatically classifies each reply—such as Interested, Meeting Request, Not Interested, Out of Office, or Unsubscribe—and lets you draft a contextual AI response in one click.",
  },
  {
    id: "item-5",
    question: "Can I import my existing lead lists and generate emails in bulk?",
    answer:
      "Yes! Upload any CSV spreadsheet with our interactive preview, organize contacts into categories and saved segments, and run Bulk AI Batch Generation to create personalized emails for your entire list with real-time progress tracking.",
  },
  {
    id: "item-6",
    question: "Is there a free plan to get started?",
    answer:
      "Yes. The Starter plan is free forever and includes 10 AI email generations per month, tone customization, and full access to try the platform before upgrading to Professional or Enterprise.",
  },
];
