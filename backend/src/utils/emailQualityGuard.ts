/**
 * Shared prompt context builders, security sanitizers, and post-generation
 * quality guardrails for all ColdMailerAI LLM flows.
 */

export const REFUSAL_SUBSTRING =
  "I'm designed specifically to assist with email generation and optimization";

export const PLACEHOLDER_REGEX =
  /\[(?:your|my|insert|recipient|company|link|phone|name|role|url|date|time|title|portfolio|linkedin|calendar|meeting)[^\]]*\]/i;

export const ATTACHMENT_CLAIM_REGEX =
  /\b(i have attached|i['’]ve attached|attached (?:my|is|below|here|the)|see attached|enclosed (?:is|my)|resume attached|cv attached)\b/i;

export interface ResolvedLeadContext {
  name: string;
  firstName: string;
  email: string;
  companyName: string;
  role: string;
  categoryName: string;
  notes: string;
}

export interface ResolvedSenderContext {
  useCase: string;
  name: string;
  title: string;
  company: string;
  valueProposition: string;
  proofPoint: string;
  targetAudience: string;
  defaultTone: string;
  defaultCta: string;
  preferredLength: string;
  language: string;
  phone: string;
  portfolioUrl: string;
  linkedinUrl: string;
  meetingLink: string;
  resumeUrl: string;
  writingSample: string;
  signatureBlock: string;
  bannedWords: string[];
  highlightBullets: string[];
}

export interface EmailQualityCheck {
  valid: boolean;
  cleanedSubject: string;
  cleanedBody: string;
  issues: string[];
}

/**
 * Safely extract plain-text lead fields for prompt injection without `[object Object]`.
 * Truncates long user/CSV fields to reduce token abuse and prompt-injection blast radius.
 */
export function resolveLeadContext(lead: any): ResolvedLeadContext {
  const rawName = String(lead?.name || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const firstName = rawName.split(/\s+/)[0] || "";
  const rawCompany =
    typeof lead?.company === "object" ? lead?.company?.name || "" : lead?.company || "";
  const companyName = String(rawCompany).replace(/\s+/g, " ").trim().slice(0, 120);
  const role = String(lead?.jobTitle || lead?.role || "").replace(/\s+/g, " ").trim().slice(0, 120);
  const categoryName = String(lead?.categoryId?.name || lead?.categoryName || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  const notes = String(lead?.notes || "").trim().slice(0, 600);
  const email = String(lead?.email || "").trim().slice(0, 160);

  return {
    name: rawName,
    firstName,
    email,
    companyName,
    role,
    categoryName,
    notes,
  };
}

/**
 * Safely resolve sender identity from optional sender profile + authenticated user record.
 */
export function resolveSenderContext(
  user: any,
  override?: Partial<ResolvedSenderContext> | null
): ResolvedSenderContext {
  const profile = user?.senderProfile || {};
  const toCleanArray = (val: any, maxItems: number, maxLen: number): string[] =>
    Array.isArray(val)
      ? val
          .map((item) => String(item || "").trim().slice(0, maxLen))
          .filter(Boolean)
          .slice(0, maxItems)
      : [];

  return {
    useCase: String(override?.useCase || profile.useCase || "").trim(),
    name: String(override?.name || profile.name || user?.username || "").trim().slice(0, 100),
    title: String(override?.title || profile.title || "").trim().slice(0, 100),
    company: String(override?.company || profile.company || "").trim().slice(0, 100),
    valueProposition: String(override?.valueProposition || profile.valueProposition || "")
      .trim()
      .slice(0, 400),
    proofPoint: String(override?.proofPoint || profile.proofPoint || "").trim().slice(0, 240),
    targetAudience: String(override?.targetAudience || profile.targetAudience || "")
      .trim()
      .slice(0, 240),
    defaultTone: String(override?.defaultTone || profile.defaultTone || "professional").trim(),
    defaultCta: String(override?.defaultCta || profile.defaultCta || "quick_question").trim(),
    preferredLength: String(override?.preferredLength || profile.preferredLength || "short").trim(),
    language: String(override?.language || profile.language || "English").trim().slice(0, 40),
    phone: String(override?.phone || profile.phone || "").trim().slice(0, 40),
    portfolioUrl: String(override?.portfolioUrl || profile.portfolioUrl || "").trim().slice(0, 200),
    linkedinUrl: String(override?.linkedinUrl || profile.linkedinUrl || "").trim().slice(0, 200),
    meetingLink: String(override?.meetingLink || profile.meetingLink || "").trim().slice(0, 200),
    resumeUrl: String(override?.resumeUrl || profile.resumeUrl || "").trim().slice(0, 200),
    writingSample: String(override?.writingSample || profile.writingSample || "")
      .trim()
      .slice(0, 1500),
    signatureBlock: String(override?.signatureBlock || profile.signatureBlock || "")
      .trim()
      .slice(0, 400),
    bannedWords: toCleanArray(override?.bannedWords ?? profile.bannedWords, 20, 40),
    highlightBullets: toCleanArray(override?.highlightBullets ?? profile.highlightBullets, 6, 180),
  };
}

/**
 * Append user's exact configured signature block deterministically if not already present.
 */
export function appendSignatureBlock(body: string, signatureBlock?: string): string {
  const cleanBody = String(body || "").trim();
  const cleanSig = String(signatureBlock || "").trim();
  if (!cleanSig) return cleanBody;
  if (cleanBody.endsWith(cleanSig)) return cleanBody;
  const sigFirstLine = cleanSig.split("\n")[0]?.trim();
  if (sigFirstLine && cleanBody.includes(sigFirstLine) && cleanBody.length > 20) {
    return cleanBody;
  }
  return `${cleanBody}\n\n${cleanSig}`;
}

/**
 * Strip ColdMailerAI tracking/unsubscribe JWT URLs and footer lines so live
 * signed action tokens are never sent to an external LLM API.
 */
export function stripTrackingAndUnsubscribe(text: string): string {
  if (!text) return "";
  return text
    .replace(
      /If you no longer wish to receive these emails,?\s*you can unsubscribe[\s\S]*?(?=\n\n|$)/gi,
      ""
    )
    .replace(/<?https?:\/\/[^\s>]*\/api\/v1\/track\/(?:click|open|unsubscribe)\?[^\s>]*>?/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Escape closing XML delimiter tags inside untrusted text so user/inbound content
 * cannot break out of `<lead_data>` or `<untrusted_email_body>`.
 */
export function sanitizePromptData(text: string, maxLength = 4000): string {
  if (!text) return "";
  return String(text)
    .slice(0, maxLength)
    .replace(/<\/?(?:lead_data|untrusted_email_body|outbound_context|system|instructions)[^>]*>/gi, "")
    .trim();
}

/**
 * Parse a JSON object from an LLM response (handles optional markdown code fences).
 */
export function parseJsonObject(raw: string): Record<string, any> | null {
  if (!raw || typeof raw !== "string") return null;
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/```$/, "").trim();
  }
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
}

/**
 * Sanitize and validate generated email subject/body before saving or sending.
 */
export function sanitizeAndValidateEmail(
  subject: string,
  body: string,
  {
    allowAttachments = false,
    maxWords = 150,
  }: { allowAttachments?: boolean; maxWords?: number } = {}
): EmailQualityCheck {
  const cleanedSubject = String(subject || "")
    .replace(/^```[a-z]*\s*/i, "")
    .replace(/```$/g, "")
    .replace(/^Subject:\s*/i, "")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s*–\s*/g, ", ")
    .trim();

  const cleanedBody = String(body || "")
    .replace(/^```[a-z]*\s*/i, "")
    .replace(/```$/g, "")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s*–\s*/g, ", ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const issues: string[] = [];

  if (!cleanedBody || cleanedBody.includes(REFUSAL_SUBSTRING)) {
    issues.push("Output was empty or triggered the email-only refusal string.");
  }
  if (!cleanedSubject) {
    issues.push("Missing email subject line.");
  }
  if (PLACEHOLDER_REGEX.test(cleanedSubject) || PLACEHOLDER_REGEX.test(cleanedBody)) {
    issues.push("Contains unresolved bracket placeholder (e.g. [Your Name], [Link]).");
  }
  if (!allowAttachments && ATTACHMENT_CLAIM_REGEX.test(cleanedBody)) {
    issues.push("Claims an attachment that is not included.");
  }
  const wordCount = cleanedBody.split(/\s+/).filter(Boolean).length;
  if (wordCount > maxWords) {
    issues.push(`Email is too long (${wordCount} words; target under ${maxWords}).`);
  }

  return {
    valid: issues.length === 0,
    cleanedSubject,
    cleanedBody,
    issues,
  };
}
