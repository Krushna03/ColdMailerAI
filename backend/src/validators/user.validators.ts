import { Request, Response, NextFunction } from "express";
import { z } from "zod";

export const normalizedEmailSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
  z.string().email("Invalid email format")
);

export const registerSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be atleast 3 characters")
    .max(30, "Username must not exceed 30 characters"),

  email: normalizedEmailSchema,

  password: z.string().min(5, "Password must be at least 5 characters long"),
});

export const loginSchema = z.object({
  email: normalizedEmailSchema,
  password: z.string().min(5, "Password must be at least 5 characters long"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

// Zod exposes validation problems on `issues`
const firstIssueMessage = (err: any, fallback = "Invalid input") =>
  (err?.issues ?? err?.errors ?? [])[0]?.message ?? fallback;

export const validateRegister = (req: Request, res: Response, next: NextFunction) => {
  try {
    req.body = registerSchema.parse(req.body);
    next();
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: firstIssueMessage(err),
    });
  }
};

export const validateLogin = (req: Request, res: Response, next: NextFunction) => {
  try {
    req.body = loginSchema.parse(req.body);
    next();
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: firstIssueMessage(err),
    });
  }
};

const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(250, "URL is too long")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://" }
  );

export const senderProfileSchema = z.object({
  senderProfile: z
    .object({
      useCase: z
        .enum(["job_search", "client_sales", "agency", "recruiting", "networking"])
        .optional(),
      name: z.string().trim().max(100, "Name is too long").optional(),
      title: z.string().trim().max(100, "Title is too long").optional(),
      company: z.string().trim().max(100, "Company is too long").optional(),
      valueProposition: z.string().trim().max(400, "Pitch is too long").optional(),
      proofPoint: z.string().trim().max(240, "Proof point is too long").optional(),
      targetAudience: z.string().trim().max(240, "Target audience is too long").optional(),
      defaultTone: z.string().trim().max(40, "Tone is too long").optional(),
      defaultCta: z
        .enum(["quick_question", "book_call", "referral", "share_link"])
        .optional(),
      preferredLength: z.enum(["ultra_short", "short", "detailed"]).optional(),
      language: z.string().trim().max(40, "Language is too long").optional(),
      phone: z.string().trim().max(40, "Phone is too long").optional(),
      linkedinUrl: safeHttpUrlSchema.optional(),
      portfolioUrl: safeHttpUrlSchema.optional(),
      meetingLink: safeHttpUrlSchema.optional(),
      resumeUrl: safeHttpUrlSchema.optional(),
      writingSample: z.string().trim().max(1500, "Writing sample is too long").optional(),
      signatureBlock: z.string().trim().max(400, "Signature block is too long").optional(),
      bannedWords: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
      highlightBullets: z.array(z.string().trim().min(1).max(180)).max(6).optional(),
    })
    .optional(),
  onboardingCompleted: z.boolean().optional(),
  onboardingSkipped: z.boolean().optional(),
});

export const extractProfileUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL is required")
    .max(300, "URL is too long")
    .refine(
      (val) => {
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Please enter a valid http:// or https:// URL" }
    ),
});

export const validateSenderProfile = (req: Request, res: Response, next: NextFunction) => {
  try {
    req.body = senderProfileSchema.parse(req.body);
    next();
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: firstIssueMessage(err),
    });
  }
};

export const validateExtractProfileUrl = (req: Request, res: Response, next: NextFunction) => {
  try {
    req.body = extractProfileUrlSchema.parse(req.body);
    next();
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: firstIssueMessage(err),
    });
  }
};
