export interface UserPaymentInfo {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  paymentDate?: string | Date;
}

export type SenderUseCase =
  | "job_search"
  | "client_sales"
  | "agency"
  | "recruiting"
  | "networking";

export type SenderCtaStyle =
  | "quick_question"
  | "book_call"
  | "referral"
  | "share_link";

export type SenderEmailLength = "ultra_short" | "short" | "detailed";

export interface SenderProfile {
  useCase?: SenderUseCase;
  name?: string;
  title?: string;
  company?: string;
  valueProposition?: string;
  proofPoint?: string;
  targetAudience?: string;
  defaultTone?: string;
  defaultCta?: SenderCtaStyle;
  preferredLength?: SenderEmailLength;
  language?: string;
  phone?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  meetingLink?: string;
  resumeUrl?: string;
  writingSample?: string;
  signatureBlock?: string;
  bannedWords?: string[];
  highlightBullets?: string[];
}

export function computeSenderProfileCompleteness(profile?: SenderProfile | null): {
  percent: number;
  missing: string[];
} {
  if (!profile) {
    return { percent: 0, missing: ["Use case", "Name", "Role / Title", "Pitch", "Proof point"] };
  }
  const checks: Array<[string, boolean]> = [
    ["Use case", Boolean(profile.useCase)],
    ["Name", Boolean(profile.name?.trim())],
    ["Role / Title", Boolean(profile.title?.trim())],
    ["Pitch", Boolean(profile.valueProposition?.trim())],
    ["Proof point", Boolean(profile.proofPoint?.trim())],
    ["Target audience", Boolean(profile.targetAudience?.trim())],
    [
      "Profile link",
      Boolean(
        profile.linkedinUrl?.trim() ||
          profile.portfolioUrl?.trim() ||
          profile.meetingLink?.trim() ||
          profile.resumeUrl?.trim()
      ),
    ],
    ["Signature", Boolean(profile.signatureBlock?.trim())],
  ];
  const filled = checks.filter(([, ok]) => ok).length;
  return {
    percent: Math.round((filled / checks.length) * 100),
    missing: checks.filter(([, ok]) => !ok).map(([label]) => label),
  };
}

export interface User {
  _id: string;
  username: string;
  email: string;
  authProvider?: "google" | "email" | null;
  isPaidUser?: boolean;
  planId?: string;
  planName?: string;
  planActivatedAt?: string | Date | null;
  planExpiresAt?: string | Date | null;
  paymentInfo?: UserPaymentInfo;
  activeWorkspaceId?: string | null;
  senderProfile?: SenderProfile;
  onboardingCompleted?: boolean;
  onboardingSkipped?: boolean;
  onboardingDismissedAt?: string | Date | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthSuccessData {
  user: User;
  accessToken?: string;
}

export interface AuthApiResponse {
  success: boolean;
  message: string;
  data?: AuthSuccessData;
}

export interface LoginCredentials {
  email: string;
  password?: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password?: string;
}
