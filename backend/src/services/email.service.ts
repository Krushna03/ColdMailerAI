import { Email } from "../models/Email.model.js";
import { Lead } from "../models/Lead.model.js";
import { BatchJob } from "../models/BatchJob.model.js";
import User from "../models/User.model.js";
import { ApiError } from "../utils/ApiError.js";
import {
  buildPlanUsageSummary,
  getPlanConfigForUser,
  getMonthlyEmailUsage,
} from "../utils/planLimits.js";
import {
  generateAIContent,
  generateAIContentWithRole,
  isRateLimitError,
} from "./ai.service.js";
import {
  getLeadsByIdsService,
  syncLeadStatsFromEmails,
} from "./lead.service.js";
import { logActivity } from "./activity.service.js";
import {
  EMAIL_GENERATION_PROMPT,
  EMAIL_UPDATE_PROMPT,
  EMAIL_HISTORY_UPDATE_PROMPT,
  BATCH_EMAIL_GENERATION_PROMPT,
  BATCH_EMAIL_SYSTEM_INSTRUCTION,
} from "../constants/email.prompts.js";
import {
  resolveLeadContext,
  resolveSenderContext,
  parseJsonObject,
  sanitizeAndValidateEmail,
  appendSignatureBlock,
} from "../utils/emailQualityGuard.js";
import { convertImageToBase64 } from "../middlewares/upload.middleware.js";

const checkMonthlyLimit = async (user: any, now: Date) => {
  const planConfig = getPlanConfigForUser(user);
  if (planConfig?.id === 'TESTING') {
    return { planConfig, monthlyUsage: { used: 0 } };
  }

  const userId = user._id;
  const monthlyUsage = await getMonthlyEmailUsage({ userId, now });
  const monthlyLimit = planConfig?.limits?.monthlyEmailGenerations ?? null;

  if (monthlyLimit && monthlyUsage.used >= monthlyLimit) {
    throw new ApiError(
      403,
      `You have reached the ${planConfig.name} plan limit of ${monthlyLimit} emails this month. Please upgrade your plan to continue.`
    );
  }

  return { planConfig, monthlyUsage };
};

const checkBatchLimit = async (user: any, now: Date, requestedCount: number) => {
  const planConfig = getPlanConfigForUser(user);
  if (planConfig?.id === 'TESTING') {
    return { planConfig, monthlyUsage: { used: 0 } };
  }

  const userId = user._id;
  const monthlyUsage = await getMonthlyEmailUsage({ userId, now });
  const monthlyLimit = planConfig?.limits?.monthlyEmailGenerations ?? null;

  if (monthlyLimit && monthlyUsage.used + requestedCount > monthlyLimit) {
    const remaining = Math.max(monthlyLimit - monthlyUsage.used, 0);
    throw new ApiError(
      403,
      `This batch needs ${requestedCount} generations, but your ${planConfig.name} plan only has ${remaining} left this month. Select fewer leads or upgrade your plan.`
    );
  }

  return { planConfig, monthlyUsage };
};

const checkRegenerationLimit = (user: any, emailRecord: any) => {
  const planConfig = getPlanConfigForUser(user);
  if (planConfig?.id === 'TESTING') {
    return planConfig;
  }

  const maxRegenerations = planConfig?.limits?.maxRegenerationsPerEmail;
  const currentRegenerations = emailRecord.chatEmails?.length || 0;

  if (
    typeof maxRegenerations === "number" &&
    maxRegenerations >= 0 &&
    currentRegenerations >= maxRegenerations
  ) {
    throw new ApiError(
      403,
      `Your current plan allows ${maxRegenerations} update${
        maxRegenerations === 1 ? "" : "s"
      } per email. Upgrade for a higher revision limit.`
    );
  }

  return planConfig;
};

function buildWorkspaceScope(
  userId: any,
  workspaceId?: any,
  extra: Record<string, any> = {}
) {
  if (workspaceId) {
    return {
      ...extra,
      $or: [
        { workspaceId },
        { userId, workspaceId: null },
        { userId, workspaceId: { $exists: false } },
      ],
    };
  }
  return { ...extra, userId };
}

export const generateEmailService = async ({
  prompt,
  user,
  workspaceId = null,
  images = [],
}: {
  prompt: string;
  user: any;
  workspaceId?: any;
  images?: any[];
}) => {
  const now = new Date();

  const { planConfig, monthlyUsage } = await checkMonthlyLimit(user, now);

  const fullPrompt = EMAIL_GENERATION_PROMPT + prompt;
  const imageData = convertImageToBase64(images);

  const aiResponse = await generateAIContent(fullPrompt, imageData);

  if (!aiResponse.success) {
    throw new ApiError(aiResponse.statusCode || 500, aiResponse.error);
  }

  const fullEmail = aiResponse.data;

  const email = await Email.create({
    prompt,
    generatedEmail: fullEmail,
    userId: user._id,
    workspaceId: workspaceId || user?.activeWorkspaceId || null,
  });

  const updatedMonthlyUsage = {
    ...monthlyUsage,
    used: monthlyUsage.used + 1,
  };

  const usageSummary = await buildPlanUsageSummary({
    user,
    planConfig,
    now,
    monthlyUsageSnapshot: updatedMonthlyUsage,
  });

  return {
    fullEmail,
    emailId: email._id,
    usage: usageSummary,
  };
};

const generateGuardedBatchEmail = async ({
  lead,
  user,
  instructions = "",
  purpose = "",
  tone = "professional",
}: {
  lead: any;
  user: any;
  instructions?: string;
  purpose?: string;
  tone?: string;
}): Promise<{
  success: boolean;
  subject?: string;
  body?: string;
  formattedEmail?: string;
  error?: string;
}> => {
  const leadCtx = resolveLeadContext(lead);
  const senderCtx = resolveSenderContext(user);
  const effectiveTone = tone || senderCtx.defaultTone || "professional";
  const maxWords =
    senderCtx.preferredLength === "detailed"
      ? 180
      : senderCtx.preferredLength === "ultra_short"
        ? 110
        : 150;
  const fallbackSubject = (purpose || instructions || "Quick question").trim().slice(0, 70);

  const runOnce = async (fixIssues: string[] = [], previousAttempt = "") => {
    const prompt = BATCH_EMAIL_GENERATION_PROMPT(leadCtx, {
      instructions,
      purpose,
      tone: effectiveTone,
      sender: senderCtx,
      fixIssues,
      previousAttempt,
    });
    return generateWithRetry(prompt, {
      systemInstruction: BATCH_EMAIL_SYSTEM_INSTRUCTION,
      temperature: fixIssues.length > 0 ? 0.65 : 0.6,
    });
  };

  let aiResponse = await runOnce();
  if (!aiResponse.success) {
    return { success: false, error: aiResponse.error || "AI generation failed" };
  }

  let parsed = parseJsonObject(aiResponse.data || "");
  let rawSubject = parsed?.subject || fallbackSubject;
  let rawBody = parsed?.body || aiResponse.data || "";
  let check = sanitizeAndValidateEmail(rawSubject, rawBody, { maxWords });

  // One quality-repair retry if placeholders, false attachment claims, or refusal leaked
  if (!check.valid) {
    const retryResponse = await runOnce(check.issues, rawBody);
    if (retryResponse.success && retryResponse.data) {
      const retryParsed = parseJsonObject(retryResponse.data);
      const retrySubject = retryParsed?.subject || fallbackSubject;
      const retryBody = retryParsed?.body || retryResponse.data;
      const retryCheck = sanitizeAndValidateEmail(retrySubject, retryBody, { maxWords });
      if (retryCheck.issues.length <= check.issues.length) {
        check = retryCheck;
      }
    }
  }

  const finalSubject = check.cleanedSubject || fallbackSubject;
  const finalBody = appendSignatureBlock(check.cleanedBody, senderCtx.signatureBlock);
  if (!finalBody) {
    return { success: false, error: "AI returned an empty email body" };
  }

  return {
    success: true,
    subject: finalSubject,
    body: finalBody,
    formattedEmail: `Subject: ${finalSubject}\n\n${finalBody}`,
  };
};

export const generateBatchEmailsService = async ({
  leadIds,
  instructions = "",
  purpose = "",
  tone = "professional",
  user,
  workspaceId = null,
}: {
  leadIds: any[];
  instructions?: string;
  purpose?: string;
  tone?: string;
  user: any;
  workspaceId?: any;
}) => {
  const now = new Date();

  const leads = await getLeadsByIdsService({ leadIds, userId: user._id });

  const { planConfig, monthlyUsage } = await checkBatchLimit(
    user,
    now,
    leads?.length || 0
  );
  const goal = purpose || instructions;

  const results: any[] = [];
  let successCount = 0;

  for (let i = 0; i < leads.length; i++) {
    const lead = leads[i];

    if (i > 0) {
      await delay(BATCH_DELAY_MS);
    }

    try {
      const generated = await generateGuardedBatchEmail({
        lead,
        user,
        instructions,
        purpose: goal,
        tone,
      });

      if (!generated.success) {
        results.push({
          leadId: lead._id,
          leadName: lead.name,
          success: false,
          error: generated.error,
        });
        continue;
      }

      const email = await Email.create({
        prompt: goal || `Batch outreach email for ${lead.name}`,
        subject: generated.subject || null,
        generatedEmail: generated.formattedEmail || generated.body || "",
        userId: user._id,
        workspaceId: workspaceId || lead.workspaceId || user?.activeWorkspaceId || null,
        leadId: lead._id,
        sendStatus: "generated",
        sentAt: null,
      });

      await syncLeadStatsFromEmails(lead._id);

      successCount += 1;
      results.push({
        leadId: lead._id,
        leadName: lead.name,
        leadEmail: lead.email,
        leadCompany:
          (typeof lead.company === "object" ? lead.company?.name : lead.company) ||
          "",
        success: true,
        emailId: email._id,
        generatedEmail: generated.formattedEmail || generated.body || "",
      });
    } catch (err) {
      results.push({
        leadId: lead._id,
        leadName: lead.name,
        success: false,
        error: "Unexpected error during generation",
      });
    }
  }

  const updatedMonthlyUsage = {
    ...monthlyUsage,
    used: monthlyUsage.used + successCount,
  };

  const usageSummary = await buildPlanUsageSummary({
    user,
    planConfig,
    now,
    monthlyUsageSnapshot: updatedMonthlyUsage,
  });

  return {
    results,
    successCount,
    failureCount: (results?.length || 0) - successCount,
    usage: usageSummary,
  };
};

export const updateEmailService = async ({
  emailId,
  baseEmail,
  modifications,
  user,
  workspaceId = null,
  images = [],
}: {
  emailId: any;
  baseEmail: string;
  modifications: string;
  user: any;
  workspaceId?: any;
  images?: any[];
}) => {
  // Find email record
  const emailRecord = await Email.findOne(
    buildWorkspaceScope(user._id, workspaceId, { _id: emailId })
  );

  if (!emailRecord) {
    throw new ApiError(404, "Email not found");
  }

  checkRegenerationLimit(user, emailRecord);

  const systemPrompt = EMAIL_UPDATE_PROMPT(baseEmail, modifications);
  const imageData = convertImageToBase64(images);
  const aiResponse = await generateAIContentWithRole(
    systemPrompt,
    "user",
    imageData
  );

  if (!aiResponse.success) {
    throw new ApiError(aiResponse.statusCode || 500, aiResponse.error);
  }

  const updatedEmail = aiResponse.data || "";

  emailRecord.chatEmails.push({
    prompt: modifications,
    generatedEmail: updatedEmail,
  });

  await emailRecord.save();

  return updatedEmail;
};

export const updateEmailHistoryService = async ({
  emailId,
  modification,
  user,
  workspaceId = null,
  images = [],
}: {
  emailId: any;
  modification: string;
  user: any;
  workspaceId?: any;
  images?: any[];
}) => {
  const emailRecord = await Email.findOne(
    buildWorkspaceScope(user._id, workspaceId, { _id: emailId })
  );

  if (!emailRecord) {
    throw new ApiError(404, "Email not found");
  }

  checkRegenerationLimit(user, emailRecord);

  // Build full context from the DB record
  const chatHistory = emailRecord.chatEmails || [];

  // Get the latest email version (last iteration or original)
  const latestEmail =
    chatHistory.length > 0
      ? chatHistory[chatHistory.length - 1].generatedEmail
      : emailRecord.generatedEmail;

  // Build iteration history from last 5 iterations (modification requests only)
  const recentIterations = chatHistory.slice(-5);
  let iterationContext = "";
  for (let i = 0; i < recentIterations.length; i++) {
    iterationContext += `\n- Modification ${i + 1}: ${
      recentIterations[i].prompt
    }`;
  }

  const systemPrompt = EMAIL_HISTORY_UPDATE_PROMPT(
    emailRecord.prompt,
    emailRecord.generatedEmail,
    latestEmail,
    iterationContext,
    modification
  );
  const imageData = convertImageToBase64(images);
  const aiResponse = await generateAIContent(systemPrompt, imageData);

  if (!aiResponse.success) {
    throw new ApiError(aiResponse.statusCode || 500, aiResponse.error);
  }

  const fullEmail = aiResponse.data || "";

  emailRecord.chatEmails.push({
    prompt: modification,
    generatedEmail: fullEmail,
  });

  await emailRecord.save();

  return fullEmail;
};

export const getUserEmailHistoryService = async ({
  userId,
  workspaceId = null,
  limit,
  page,
}: {
  userId: any;
  workspaceId?: any;
  limit: number;
  page: number;
}) => {
  const emails = await Email.find(buildWorkspaceScope(userId, workspaceId))
    .select("_id prompt createdAt updatedAt")
    .sort({ createdAt: -1 })
    .limit(limit)
    .skip(page * limit)
    .lean();

  return {
    emails: emails || [],
    hasMore: emails.length === limit,
  };
};

export const getEmailByIdService = async ({
  emailId,
  userId,
  workspaceId = null,
}: {
  emailId: any;
  userId: any;
  workspaceId?: any;
}) => {
  const email = await Email.findOne(
    buildWorkspaceScope(userId, workspaceId, { _id: emailId })
  );

  if (!email) {
    throw new ApiError(404, "Email not found");
  }

  return email;
};

export const getUsageSummaryService = async (user: any) => {
  const planConfig = getPlanConfigForUser(user);
  const usageSummary = await buildPlanUsageSummary({
    user,
    planConfig,
    now: new Date(),
  });

  return usageSummary;
};

export const deleteEmailService = async ({
  emailId,
  userId,
  workspaceId = null,
}: {
  emailId: any;
  userId: any;
  workspaceId?: any;
}) => {
  const deletedEmail = await Email.findOneAndDelete(
    buildWorkspaceScope(userId, workspaceId, { _id: emailId })
  );

  if (!deletedEmail) {
    throw new ApiError(404, "Email not found or already deleted");
  }

  if (deletedEmail.leadId) {
    await syncLeadStatsFromEmails(deletedEmail.leadId);
  }

  return { success: true };
};

export const markEmailSentService = async ({
  emailId,
  userId,
  workspaceId = null,
}: {
  emailId: any;
  userId: any;
  workspaceId?: any;
}) => {
  const email = await Email.findOne(
    buildWorkspaceScope(userId, workspaceId, { _id: emailId })
  );

  if (!email) {
    throw new ApiError(404, "Email not found");
  }

  if (email.sendStatus === "sent") {
    return email;
  }

  email.sendStatus = "sent";
  email.sentAt = new Date();
  await email.save();

  if (email.leadId) {
    const lead = await Lead.findOne({ _id: email.leadId, userId });
    if (lead) {
      const oldStatus = lead.status;
      if (lead.status === "new") {
        lead.status = "contacted";
      }
      await lead.save();
      await syncLeadStatsFromEmails(lead._id);

      await logActivity({
        userId,
        workspaceId: lead.workspaceId,
        performedBy: userId,
        leadId: lead._id,
        type: "EMAIL_SENT",
        title: "Email sent",
        metadata: { emailId: email._id },
      });

      if (oldStatus === "new") {
        await logActivity({
          userId,
          workspaceId: lead.workspaceId,
          performedBy: userId,
          leadId: lead._id,
          type: "STATUS_CHANGED",
          title: "Status → Contacted",
          metadata: { oldStatus: "new", newStatus: "contacted" },
        });
      }
    }
  }

  return email;
};

export const unmarkEmailSentService = async ({
  emailId,
  userId,
  workspaceId = null,
}: {
  emailId: any;
  userId: any;
  workspaceId?: any;
}) => {
  const email = await Email.findOne(
    buildWorkspaceScope(userId, workspaceId, { _id: emailId })
  );

  if (!email) {
    throw new ApiError(404, "Email not found");
  }

  if (email.sendStatus !== "sent") {
    return email;
  }

  email.sendStatus = "generated";
  email.sentAt = null;
  await email.save();

  if (email.leadId) {
    await syncLeadStatsFromEmails(email.leadId);
  }

  return email;
};

// ---------------------------------------------------------------------------
// Batch Job Processing — Controlled concurrency + retry
// ---------------------------------------------------------------------------

const BATCH_CONCURRENCY = 2;
const BATCH_DELAY_MS = 1500;
const MAX_RETRIES = 5;
const RETRY_BASE_MS = 2000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const RETRYABLE_PATTERNS = [
  "rate limit",
  "429",
  "500",
  "503",
  "timeout",
  "temporarily",
  "overloaded",
  "quota",
  "ECONNABORTED",
  "ECONNRESET",
  "ETIMEDOUT",
  "Resource has been exhausted",
  "resource_exhausted",
  "too many requests",
];

const isRetryableError = (errorVal: any): boolean => {
  if (!errorVal) return false;
  if (isRateLimitError(errorVal)) return true;

  const errorMsg =
    typeof errorVal === "string"
      ? errorVal
      : errorVal?.error || errorVal?.message || "";

  if (!errorMsg) return false;
  const lower = errorMsg.toLowerCase();
  return RETRYABLE_PATTERNS.some((p) => lower.includes(p.toLowerCase()));
};

const generateWithRetry = async (
  prompt: string,
  options?: { systemInstruction?: string; temperature?: number }
): Promise<any> => {
  let lastResult: any = null;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      lastResult = await generateAIContent(prompt, null, options);
      if (lastResult.success) return lastResult;

      // Non-retryable AI error — fail immediately
      if (!isRetryableError(lastResult)) return lastResult;

      // Last attempt — return as-is
      if (attempt === MAX_RETRIES) return lastResult;

      // Exponential backoff + randomized jitter
      const rateLimited =
        lastResult?.isRateLimit || isRateLimitError(lastResult);
      const baseMs = rateLimited ? 2500 : RETRY_BASE_MS;
      const backoff = Math.pow(2, attempt - 1) * baseMs;
      const jitter = Math.floor(Math.random() * 1000);
      const waitTime = backoff + jitter;

      console.warn(
        `[Batch Retry] Attempt ${attempt}/${MAX_RETRIES} failed (Rate limit/Temporary error). Retrying in ${waitTime}ms...`
      );
      await delay(waitTime);
    } catch (err: any) {
      lastResult = {
        success: false,
        data: null,
        error: err.message || "Unexpected error",
      };

      if (!isRetryableError(err) || attempt === MAX_RETRIES) return lastResult;

      const backoff = Math.pow(2, attempt - 1) * RETRY_BASE_MS;
      const jitter = Math.floor(Math.random() * 1000);
      await delay(backoff + jitter);
    }
  }

  return lastResult;
};

/**
 * Runs an array of async tasks with a concurrency limit and optional delay between items to respect API rate limits.
 * Each task is a function returning a promise.
 */
const runWithConcurrency = async (
  tasks: (() => Promise<void>)[],
  concurrency: number,
  checkCancel: (() => Promise<boolean>) | null = null
) => {
  let idx = 0;
  const worker = async () => {
    while (idx < tasks.length) {
      if (checkCancel && (await checkCancel())) {
        break;
      }
      const i = idx++;
      await tasks[i]();
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(concurrency, tasks.length) }, () => worker())
  );
};

export const processBatchJobService = async (jobId: any) => {
  const job = await BatchJob.findById(jobId);
  if (!job || job.status === "cancelled") return;

  job.status = "processing";
  await job.save();

  const user = await User.findById(job.userId);
  if (!user) {
    job.status = "failed";
    await job.save();
    return;
  }

  let leads: any[];
  try {
    leads = await getLeadsByIdsService({
      leadIds: job.leadIds,
      userId: user._id,
    });
  } catch (err) {
    job.status = "failed";
    await job.save();
    return;
  }

  const goal = job.purpose || job.instructions;

  // Build a task for each lead
  const tasks = leads.map((lead: any, index: number) => async () => {
    // Check before running task if job was cancelled
    const checkJob = await BatchJob.findById(jobId).select("status");
    if (!checkJob || checkJob.status === "cancelled") return;

    // Introduce pacing delay between tasks to stay within API rate limits
    if (index > 0) {
      await delay(BATCH_DELAY_MS);
    }

    const resultEntry: any = {
      leadId: lead._id,
      leadName: lead.name,
      leadEmail: lead.email,
      leadCompany:
        (typeof lead.company === "object" ? lead.company?.name : lead.company) ||
        "",
      success: false,
      emailId: null,
      generatedEmail: null,
      error: null,
    };

    try {
      const generated = await generateGuardedBatchEmail({
        lead,
        user,
        instructions: job.instructions,
        purpose: goal,
        tone: job.tone,
      });

      if (!generated.success) {
        resultEntry.error = generated.error || "AI generation failed";
        await logActivity({
          userId: user._id,
          workspaceId: lead.workspaceId,
          performedBy: user._id,
          leadId: lead._id,
          type: "EMAIL_FAILED",
          title: "Email generation failed",
          metadata: { error: resultEntry.error },
        });
      } else {
        const email = await Email.create({
          prompt: goal || `Batch outreach email for ${lead.name}`,
          subject: generated.subject || null,
          generatedEmail: generated.formattedEmail || generated.body || "",
          userId: user._id,
          workspaceId: job.workspaceId || lead.workspaceId || user?.activeWorkspaceId || null,
          leadId: lead._id,
          sendStatus: "generated",
          sentAt: null,
        });

        await syncLeadStatsFromEmails(lead._id);

        await logActivity({
          userId: user._id,
          workspaceId: lead.workspaceId,
          performedBy: user._id,
          leadId: lead._id,
          type: "EMAIL_GENERATED",
          title: "Email generated",
          metadata: { emailId: email._id },
        });

        resultEntry.success = true;
        resultEntry.emailId = email._id;
        resultEntry.generatedEmail = generated.formattedEmail || generated.body || "";
      }
    } catch (err: any) {
      resultEntry.error = err.message || "Unexpected error during generation";
      await logActivity({
        userId: user._id,
        workspaceId: lead.workspaceId,
        performedBy: user._id,
        leadId: lead._id,
        type: "EMAIL_FAILED",
        title: "Email generation failed",
        metadata: { error: resultEntry.error },
      });
    }

    // Atomic update — safe for concurrent workers
    await BatchJob.updateOne(
      { _id: jobId },
      {
        $push: { results: resultEntry },
        $inc: {
          processedLeads: 1,
          successCount: resultEntry.success ? 1 : 0,
          failureCount: resultEntry.success ? 0 : 1,
        },
      }
    );
  });

  const checkCancel = async () => {
    const currentJob = await BatchJob.findById(jobId).select("status");
    return !currentJob || currentJob.status === "cancelled";
  };

  // Run with controlled concurrency
  await runWithConcurrency(tasks, BATCH_CONCURRENCY, checkCancel);

  // Set final status
  const finalJob = await BatchJob.findById(jobId);
  if (!finalJob || finalJob.status === "cancelled") return;

  if (finalJob.failureCount > 0 && finalJob.successCount > 0) {
    finalJob.status = "completed_with_errors";
  } else if (finalJob.failureCount > 0 && finalJob.successCount === 0) {
    finalJob.status = "failed";
  } else {
    finalJob.status = "completed";
  }
  await finalJob.save();
};

export const createBatchJobService = async ({
  leadIds,
  instructions = "",
  purpose = "",
  tone = "professional",
  user,
  workspaceId = null,
}: {
  leadIds: any[];
  instructions?: string;
  purpose?: string;
  tone?: string;
  user: any;
  workspaceId?: any;
}) => {
  const now = new Date();

  const leads = await getLeadsByIdsService({ leadIds, userId: user._id });
  if (leads.length === 0) {
    throw new ApiError(400, "No valid leads found");
  }

  // Plan-based batch size limit
  const planConfig = getPlanConfigForUser(user);
  const maxBatchSize = planConfig?.limits?.maxBatchSize ?? null;
  if (maxBatchSize && leads.length > maxBatchSize) {
    throw new ApiError(
      403,
      `Your ${planConfig.name} allows up to ${maxBatchSize} leads per batch. You selected ${leads.length}. Please select fewer leads or upgrade your plan.`
    );
  }

  await checkBatchLimit(user, now, leads.length);

  const job = await BatchJob.create({
    userId: user._id,
    workspaceId: workspaceId || user?.activeWorkspaceId || null,
    leadIds,
    instructions,
    purpose,
    tone,
    totalLeads: leads.length,
    status: "pending",
  });

  processBatchJobService(job._id).catch((err) => {
    console.error(`Error in batch job ${job._id}:`, err);
  });

  return job;
};

export const getBatchJobStatusService = async ({
  jobId,
  userId,
  workspaceId = null,
}: {
  jobId: any;
  userId: any;
  workspaceId?: any;
}) => {
  const job = await BatchJob.findOne(
    buildWorkspaceScope(userId, workspaceId, { _id: jobId })
  );
  if (!job) {
    throw new ApiError(404, "Batch job not found");
  }
  return job;
};

export const getBatchJobsService = async ({
  userId,
  workspaceId = null,
  limit,
  page,
}: {
  userId: any;
  workspaceId?: any;
  limit?: number;
  page?: number;
}) => {
  const scope = buildWorkspaceScope(userId, workspaceId);
  const query = BatchJob.find(scope)
    .select(
      "_id status totalLeads processedLeads successCount failureCount sentCount sendQueuedCount sendFailedCount tone purpose createdAt"
    )
    .sort({ createdAt: -1 });

  if (typeof limit === "number" && typeof page === "number") {
    const jobs = await query
      .limit(limit)
      .skip(page * limit)
      .lean();

    const total = await BatchJob.countDocuments(scope);
    return {
      jobs: jobs || [],
      hasMore: (page + 1) * limit < total,
    };
  }

  const jobs = await query.lean();
  return {
    jobs: jobs || [],
    hasMore: false,
  };
};

export const deleteBatchJobService = async ({
  jobId,
  userId,
  workspaceId = null,
}: {
  jobId: any;
  userId: any;
  workspaceId?: any;
}) => {
  const scope = buildWorkspaceScope(userId, workspaceId, { _id: jobId });
  const job = await BatchJob.findOne(scope);
  if (!job) {
    throw new ApiError(404, "Batch job not found");
  }

  if (job.status === "pending" || job.status === "processing") {
    job.status = "cancelled";
    await job.save();
  }

  await BatchJob.deleteOne(scope);
  return { success: true };
};
