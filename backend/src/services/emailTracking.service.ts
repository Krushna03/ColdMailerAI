import crypto from "crypto";
import { Types } from "mongoose";
import { SendJob } from "../models/SendJob.model.js";
import { EmailEvent } from "../models/EmailEvent.model.js";
import { SequenceStep } from "../models/SequenceStep.model.js";
import { SequenceEnrollment } from "../models/SequenceEnrollment.model.js";
import { Lead } from "../models/Lead.model.js";

export const TRANSPARENT_GIF_BUFFER = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64"
);

function getTrackingSecret(): string {
  return (
    process.env.TRACKING_SECRET ||
    process.env.ENCRYPTION_KEY ||
    process.env.ACCESS_TOKEN_SECRET ||
    "coldmailer-default-tracking-secret"
  );
}

export function getTrackingBaseUrl(): string {
  const configured =
    process.env.TRACKING_BASE_URL ||
    process.env.API_URL ||
    process.env.BACKEND_URL ||
    "";
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  const port = process.env.PORT || 5000;
  return `http://localhost:${port}`;
}

function signPayload(payload: Record<string, any>): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getTrackingSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyPayload<T = Record<string, any>>(token: string): T | null {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getTrackingSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function createOpenTrackingToken(sendJobId: string): string {
  return signPayload({ sid: sendJobId, t: "o" });
}

export function createClickTrackingToken(sendJobId: string, url: string): string {
  return signPayload({ sid: sendJobId, url, t: "c" });
}

export function createUnsubscribeToken({
  leadId,
  workspaceId,
  sequenceId,
  sendJobId,
}: {
  leadId: string;
  workspaceId?: string;
  sequenceId?: string;
  sendJobId?: string;
}): string {
  return signPayload({
    lid: leadId,
    wid: workspaceId,
    seq: sequenceId,
    sid: sendJobId,
    t: "u",
  });
}

export function getUnsubscribeUrl(params: {
  leadId: string;
  workspaceId?: string;
  sequenceId?: string;
  sendJobId?: string;
  baseUrl?: string;
}): string {
  const baseUrl = params.baseUrl || getTrackingBaseUrl();
  const token = createUnsubscribeToken(params);
  return `${baseUrl}/api/v1/track/unsubscribe?t=${encodeURIComponent(token)}`;
}

export function injectUnsubscribeFooter({
  html,
  text,
  unsubscribeUrl,
}: {
  html?: string;
  text?: string;
  unsubscribeUrl: string;
}): { html?: string; text?: string } {
  const footerHtml = `<p style="margin-top:24px;font-size:11px;color:#64748b;">If you no longer wish to receive these emails, you can <a href="${unsubscribeUrl}" style="color:#64748b;text-decoration:underline;">unsubscribe</a>.</p>`;
  const footerText = `\n\n---\nUnsubscribe: ${unsubscribeUrl}`;

  let nextHtml = html;
  if (nextHtml) {
    nextHtml = /<\/body>/i.test(nextHtml)
      ? nextHtml.replace(/<\/body>/i, `${footerHtml}</body>`)
      : `${nextHtml}${footerHtml}`;
  }

  const nextText = text ? `${text}${footerText}` : text;
  return { html: nextHtml, text: nextText };
}

/**
 * Rewrites http/https links and/or appends a 1x1 open-tracking pixel in outbound HTML.
 */
export function injectEmailTracking({
  html,
  sendJobId,
  trackOpens = true,
  trackClicks = true,
  baseUrl = getTrackingBaseUrl(),
}: {
  html: string;
  sendJobId: string;
  trackOpens?: boolean;
  trackClicks?: boolean;
  baseUrl?: string;
}): string {
  if (!html || !sendJobId) return html;

  let output = html;

  if (trackClicks) {
    output = output.replace(
      /(<a\b[^>]*?\bhref\s*=\s*)(["'])(https?:\/\/[^"']+)\2/gi,
      (full, prefix, quote, rawUrl) => {
        if (rawUrl.includes("/api/v1/track/click")) {
          return full;
        }
        const token = createClickTrackingToken(sendJobId, rawUrl);
        const trackedUrl = `${baseUrl}/api/v1/track/click?t=${encodeURIComponent(token)}`;
        return `${prefix}${quote}${trackedUrl}${quote}`;
      }
    );
  }

  if (trackOpens) {
    const token = createOpenTrackingToken(sendJobId);
    const pixelUrl = `${baseUrl}/api/v1/track/open?t=${encodeURIComponent(token)}`;
    const pixelTag = `<img src="${pixelUrl}" alt="" width="1" height="1" style="display:none;width:1px;height:1px;border:0;" />`;

    if (/<\/body>/i.test(output)) {
      output = output.replace(/<\/body>/i, `${pixelTag}</body>`);
    } else {
      output = `${output}${pixelTag}`;
    }
  }

  return output;
}

export async function recordOpenEvent(
  token: string,
  meta: { userAgent?: string; ip?: string } = {}
): Promise<{ recorded: boolean; unique: boolean }> {
  const payload = verifyPayload<{ sid?: string; t?: string }>(token);
  if (!payload || payload.t !== "o" || !payload.sid || !Types.ObjectId.isValid(payload.sid)) {
    return { recorded: false, unique: false };
  }

  const sendJob = await SendJob.findById(payload.sid).lean();
  if (!sendJob) {
    return { recorded: false, unique: false };
  }

  const alreadyOpened = await EmailEvent.exists({
    sendJobId: sendJob._id,
    type: "opened",
  });

  await EmailEvent.create({
    workspaceId: sendJob.workspaceId,
    userId: sendJob.userId,
    type: "opened",
    leadId: sendJob.leadId,
    sendJobId: sendJob._id,
    sequenceId: sendJob.sequenceId,
    stepId: sendJob.stepId,
    stepOrder: sendJob.stepOrder,
    enrollmentId: sendJob.enrollmentId,
    mailboxId: sendJob.mailboxId,
    emailId: sendJob.emailId,
    metadata: {
      userAgent: meta.userAgent,
      ip: meta.ip,
    },
    occurredAt: new Date(),
  });

  if (!alreadyOpened && sendJob.stepId) {
    await SequenceStep.updateOne(
      { _id: sendJob.stepId },
      { $inc: { "stats.openedCount": 1 } }
    );
  }

  return { recorded: true, unique: !alreadyOpened };
}

export async function recordClickEvent(
  token: string,
  meta: { userAgent?: string; ip?: string } = {}
): Promise<{ valid: boolean; url?: string }> {
  const payload = verifyPayload<{ sid?: string; url?: string; t?: string }>(token);
  if (
    !payload ||
    payload.t !== "c" ||
    !payload.sid ||
    !payload.url ||
    !Types.ObjectId.isValid(payload.sid)
  ) {
    return { valid: false };
  }

  if (!/^https?:\/\//i.test(payload.url)) {
    return { valid: false };
  }

  const sendJob = await SendJob.findById(payload.sid).lean();
  if (sendJob) {
    const alreadyClicked = await EmailEvent.exists({
      sendJobId: sendJob._id,
      type: "clicked",
    });

    await EmailEvent.create({
      workspaceId: sendJob.workspaceId,
      userId: sendJob.userId,
      type: "clicked",
      leadId: sendJob.leadId,
      sendJobId: sendJob._id,
      sequenceId: sendJob.sequenceId,
      stepId: sendJob.stepId,
      stepOrder: sendJob.stepOrder,
      enrollmentId: sendJob.enrollmentId,
      mailboxId: sendJob.mailboxId,
      emailId: sendJob.emailId,
      metadata: {
        url: payload.url,
        userAgent: meta.userAgent,
        ip: meta.ip,
      },
      occurredAt: new Date(),
    });

    if (!alreadyClicked && sendJob.stepId) {
      await SequenceStep.updateOne(
        { _id: sendJob.stepId },
        { $inc: { "stats.clickedCount": 1 } }
      );
    }
  }

  return { valid: true, url: payload.url };
}

export async function processUnsubscribeToken(
  token: string
): Promise<{ valid: boolean; leadId?: string; email?: string }> {
  const payload = verifyPayload<{
    lid?: string;
    wid?: string;
    seq?: string;
    sid?: string;
    t?: string;
  }>(token);

  if (!payload || payload.t !== "u" || !payload.lid || !Types.ObjectId.isValid(payload.lid)) {
    return { valid: false };
  }

  const leadId = new Types.ObjectId(payload.lid);
  const lead = await Lead.findByIdAndUpdate(
    leadId,
    { $addToSet: { tags: "unsubscribed" } },
    { new: true }
  ).lean();

  if (!lead) {
    return { valid: false };
  }

  await Promise.all([
    SequenceEnrollment.updateMany(
      { leadId, status: { $in: ["active", "paused"] } },
      {
        $set: {
          status: "unsubscribed",
          stopReason: "unsubscribed",
          stoppedAt: new Date(),
        },
      }
    ),
    SendJob.updateMany(
      { leadId, status: { $in: ["scheduled", "queued", "retry", "failed"] } },
      {
        $set: {
          status: "cancelled",
          lastError: "Lead unsubscribed via one-click link",
        },
      }
    ),
  ]);

  return { valid: true, leadId: lead._id.toString(), email: lead.email };
}
