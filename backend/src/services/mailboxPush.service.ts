import crypto from "crypto";
import { Types } from "mongoose";
import { Mailbox, IMailboxDocument } from "../models/Mailbox.model.js";
import {
  getDecryptedMailboxCredentials,
  saveMailboxCredentials,
} from "./mailboxEncryption.service.js";
import {
  refreshGoogleTokens,
  refreshMicrosoftTokens,
} from "./mailboxOAuth.service.js";
import { syncMailboxRepliesService } from "./mailboxInboundSync.service.js";
import { emitInboundReplyEvent } from "./inboundEvents.service.js";

const RENEWAL_BUFFER_MS = 24 * 60 * 60 * 1000; // Renew 24h before expiration
const OUTLOOK_SUBSCRIPTION_MINUTES = 4200; // Max MS Graph mail subscription is 4230 min (~2.9 days)

async function getValidAccessToken(mailbox: IMailboxDocument): Promise<string | null> {
  const decrypted = await getDecryptedMailboxCredentials(mailbox._id);
  const creds = decrypted?.credentials;
  if (!creds) return null;

  let accessToken = creds.accessToken || null;
  const refreshToken = creds.refreshToken;
  const now = Date.now();
  const expiresAt = mailbox.tokenExpiresAt ? new Date(mailbox.tokenExpiresAt).getTime() : 0;

  if ((!accessToken || (expiresAt && expiresAt - now < 5 * 60 * 1000)) && refreshToken) {
    if (mailbox.provider === "gmail") {
      const refreshed = await refreshGoogleTokens({ refreshToken });
      accessToken = refreshed.accessToken;
      await saveMailboxCredentials({
        mailboxId: mailbox._id,
        workspaceId: mailbox.workspaceId,
        provider: mailbox.provider,
        authType: "oauth2",
        credentials: {
          ...creds,
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken || refreshToken,
        },
      });
      mailbox.tokenExpiresAt = refreshed.tokenExpiresAt;
      await mailbox.save();
    } else if (mailbox.provider === "outlook") {
      const refreshed = await refreshMicrosoftTokens({ refreshToken });
      accessToken = refreshed.accessToken;
      await saveMailboxCredentials({
        mailboxId: mailbox._id,
        workspaceId: mailbox.workspaceId,
        provider: mailbox.provider,
        authType: "oauth2",
        credentials: {
          ...creds,
          accessToken: refreshed.accessToken,
          refreshToken: refreshed.refreshToken || refreshToken,
        },
      });
      mailbox.tokenExpiresAt = refreshed.tokenExpiresAt;
      await mailbox.save();
    }
  }

  return accessToken;
}

/**
 * Registers or renews Gmail Pub/Sub watch for a Gmail mailbox.
 * Requires GMAIL_PUBSUB_TOPIC (e.g. projects/<project-id>/topics/<topic-name>).
 */
export async function registerGmailPushWatch(
  mailboxId: string | Types.ObjectId
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const topicName = process.env.GMAIL_PUBSUB_TOPIC?.trim();
  if (!topicName) {
    return { ok: false, skipped: true, error: "GMAIL_PUBSUB_TOPIC not configured" };
  }

  const mailbox = await Mailbox.findById(mailboxId);
  if (!mailbox || mailbox.provider !== "gmail" || mailbox.status !== "active") {
    return { ok: false, skipped: true };
  }

  try {
    const accessToken = await getValidAccessToken(mailbox);
    if (!accessToken) {
      throw new Error("Missing Gmail OAuth access token");
    }

    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/watch", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topicName,
        labelIds: ["INBOX"],
      }),
    });

    const data: any = await res.json();
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gmail watch failed (${res.status})`);
    }

    mailbox.pushSubscription = {
      ...(mailbox.pushSubscription || {}),
      historyId: data.historyId ? String(data.historyId) : mailbox.pushSubscription?.historyId || null,
      expiresAt: data.expiration ? new Date(Number(data.expiration)) : new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
      lastRenewedAt: new Date(),
      lastError: null,
    };
    await mailbox.save();

    return { ok: true };
  } catch (err: any) {
    mailbox.pushSubscription = {
      ...(mailbox.pushSubscription || {}),
      lastError: err.message,
    };
    await mailbox.save().catch(() => {});
    return { ok: false, error: err.message };
  }
}

/**
 * Registers or renews Microsoft Graph inbox subscription for an Outlook mailbox.
 * Requires PUBLIC_WEBHOOK_BASE_URL (https://...).
 */
export async function registerOutlookPushSubscription(
  mailboxId: string | Types.ObjectId
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const baseUrl = process.env.PUBLIC_WEBHOOK_BASE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl || !baseUrl.startsWith("https://")) {
    return { ok: false, skipped: true, error: "PUBLIC_WEBHOOK_BASE_URL (https) not configured" };
  }

  const mailbox = await Mailbox.findById(mailboxId);
  if (!mailbox || mailbox.provider !== "outlook" || mailbox.status !== "active") {
    return { ok: false, skipped: true };
  }

  try {
    const accessToken = await getValidAccessToken(mailbox);
    if (!accessToken) {
      throw new Error("Missing Outlook OAuth access token");
    }

    const expirationDateTime = new Date(
      Date.now() + OUTLOOK_SUBSCRIPTION_MINUTES * 60 * 1000
    ).toISOString();

    // Try renewing existing subscription first
    const existingSubId = mailbox.pushSubscription?.providerSubscriptionId;
    if (existingSubId) {
      const patchRes = await fetch(
        `https://graph.microsoft.com/v1.0/subscriptions/${encodeURIComponent(existingSubId)}`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ expirationDateTime }),
        }
      );

      if (patchRes.ok) {
        const patchData: any = await patchRes.json();
        mailbox.pushSubscription = {
          ...(mailbox.pushSubscription || {}),
          expiresAt: new Date(patchData.expirationDateTime || expirationDateTime),
          lastRenewedAt: new Date(),
          lastError: null,
        };
        await mailbox.save();
        return { ok: true };
      }
    }

    // Create a fresh subscription
    const clientState =
      process.env.OUTLOOK_WEBHOOK_CLIENT_STATE?.trim() ||
      mailbox.pushSubscription?.clientState ||
      crypto.randomBytes(16).toString("hex");

    const notificationUrl = `${baseUrl}/api/v1/inbound/push/outlook`;

    const createRes = await fetch("https://graph.microsoft.com/v1.0/subscriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        changeType: "created",
        notificationUrl,
        resource: "me/mailFolders('Inbox')/messages",
        expirationDateTime,
        clientState,
      }),
    });

    const createData: any = await createRes.json();
    if (!createRes.ok) {
      throw new Error(createData?.error?.message || `Outlook subscription failed (${createRes.status})`);
    }

    mailbox.pushSubscription = {
      ...(mailbox.pushSubscription || {}),
      providerSubscriptionId: createData.id,
      expiresAt: new Date(createData.expirationDateTime || expirationDateTime),
      clientState,
      lastRenewedAt: new Date(),
      lastError: null,
    };
    await mailbox.save();

    return { ok: true };
  } catch (err: any) {
    mailbox.pushSubscription = {
      ...(mailbox.pushSubscription || {}),
      lastError: err.message,
    };
    await mailbox.save().catch(() => {});
    return { ok: false, error: err.message };
  }
}

/**
 * Registers push watch/subscription for a mailbox based on provider.
 * Safe to call fire-and-forget during OAuth connect.
 */
export async function registerMailboxPush(mailbox: IMailboxDocument): Promise<void> {
  if (mailbox.provider === "gmail") {
    await registerGmailPushWatch(mailbox._id);
  } else if (mailbox.provider === "outlook") {
    await registerOutlookPushSubscription(mailbox._id);
  }
}

/**
 * Renewal cron job: renews Gmail watches and Outlook subscriptions
 * that are missing or expire within the next 24 hours.
 */
export async function renewExpiringPushSubscriptions(): Promise<{
  checked: number;
  renewed: number;
  failed: number;
}> {
  const hasGmailTopic = Boolean(process.env.GMAIL_PUBSUB_TOPIC?.trim());
  const hasPublicWebhook = Boolean(
    process.env.PUBLIC_WEBHOOK_BASE_URL?.trim().startsWith("https://")
  );

  if (!hasGmailTopic && !hasPublicWebhook) {
    return { checked: 0, renewed: 0, failed: 0 };
  }

  const providers: string[] = [];
  if (hasGmailTopic) providers.push("gmail");
  if (hasPublicWebhook) providers.push("outlook");

  const threshold = new Date(Date.now() + RENEWAL_BUFFER_MS);

  const mailboxes = await Mailbox.find({
    status: "active",
    provider: { $in: providers },
    $or: [
      { "pushSubscription.expiresAt": null },
      { "pushSubscription.expiresAt": { $exists: false } },
      { "pushSubscription.expiresAt": { $lte: threshold } },
    ],
  });

  let renewed = 0;
  let failed = 0;

  for (const mailbox of mailboxes) {
    const result =
      mailbox.provider === "gmail"
        ? await registerGmailPushWatch(mailbox._id)
        : await registerOutlookPushSubscription(mailbox._id);

    if (result.ok) {
      renewed++;
    } else if (!result.skipped) {
      failed++;
      console.warn(
        `[Push Renewal] Failed for ${mailbox.email} (${mailbox.provider}): ${result.error}`
      );
    }
  }

  if (renewed > 0 || failed > 0) {
    console.log(
      `[Push Renewal] Checked ${mailboxes.length}, renewed ${renewed}, failed ${failed}`
    );
  }

  return { checked: mailboxes.length, renewed, failed };
}

/**
 * Handles Google Pub/Sub push notification for Gmail inbox updates.
 */
export async function handleGmailPushNotification(body: any): Promise<{
  processed: boolean;
  emailAddress?: string;
  newRepliesCount: number;
}> {
  const rawData = body?.message?.data;
  if (!rawData || typeof rawData !== "string") {
    return { processed: false, newRepliesCount: 0 };
  }

  let decoded: { emailAddress?: string; historyId?: string | number } = {};
  try {
    decoded = JSON.parse(Buffer.from(rawData, "base64").toString("utf-8"));
  } catch {
    return { processed: false, newRepliesCount: 0 };
  }

  const emailAddress = decoded.emailAddress?.trim().toLowerCase();
  if (!emailAddress) {
    return { processed: false, newRepliesCount: 0 };
  }

  const mailboxes = await Mailbox.find({
    provider: "gmail",
    status: "active",
    email: emailAddress,
  });

  let totalNewReplies = 0;
  for (const mailbox of mailboxes) {
    const res = await syncMailboxRepliesService(mailbox._id);
    totalNewReplies += res.newRepliesCount;
    if (res.newRepliesCount > 0) {
      emitInboundReplyEvent(String(mailbox.workspaceId), {
        newRepliesCount: res.newRepliesCount,
        mailboxId: String(mailbox._id),
        source: "gmail_push",
      });
    }
  }

  return { processed: true, emailAddress, newRepliesCount: totalNewReplies };
}

/**
 * Handles Microsoft Graph change notifications for Outlook inbox updates.
 */
export async function handleOutlookPushNotification(body: any): Promise<{
  processed: number;
  newRepliesCount: number;
}> {
  const notifications = Array.isArray(body?.value) ? body.value : [];
  if (notifications.length === 0) {
    return { processed: 0, newRepliesCount: 0 };
  }

  const syncedMailboxIds = new Set<string>();
  let processed = 0;
  let totalNewReplies = 0;

  for (const item of notifications) {
    const subId = item?.subscriptionId;
    if (!subId) continue;

    const mailbox = await Mailbox.findOne({
      provider: "outlook",
      status: "active",
      "pushSubscription.providerSubscriptionId": subId,
    });

    if (!mailbox) continue;

    if (
      mailbox.pushSubscription?.clientState &&
      item.clientState &&
      mailbox.pushSubscription.clientState !== item.clientState
    ) {
      continue;
    }

    const mbId = String(mailbox._id);
    if (syncedMailboxIds.has(mbId)) continue;
    syncedMailboxIds.add(mbId);

    const res = await syncMailboxRepliesService(mailbox._id);
    processed++;
    totalNewReplies += res.newRepliesCount;

    if (res.newRepliesCount > 0) {
      emitInboundReplyEvent(String(mailbox.workspaceId), {
        newRepliesCount: res.newRepliesCount,
        mailboxId: mbId,
        source: "outlook_push",
      });
    }
  }

  return { processed, newRepliesCount: totalNewReplies };
}
