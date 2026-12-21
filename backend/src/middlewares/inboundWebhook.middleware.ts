import crypto from "crypto";
import { Request, Response, NextFunction } from "express";

const MAILGUN_MAX_AGE_SECONDS = 15 * 60;

//  Constant-time string comparison using SHA-256 digests so differing lengths never throw or leak secret length via timing.
function safeEqualSecret(provided: string, expected: string): boolean {
  const a = crypto.createHash("sha256").update(provided).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

//  Constant-time hex digest comparison.
function safeEqualHex(providedHex: string, expectedHex: string): boolean {
  const normalizedProvided = providedHex.trim().toLowerCase().replace(/^sha256=/, "");
  if (!/^[0-9a-f]+$/.test(normalizedProvided) || normalizedProvided.length !== expectedHex.length) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(normalizedProvided, "hex"),
    Buffer.from(expectedHex, "hex")
  );
}

function verifyMailgunSignature(body: any, signingKey: string): boolean {
  const sigObj = body?.signature;
  
  if (!sigObj || typeof sigObj !== "object") {
    return false;
  }

  const timestamp = String(sigObj.timestamp || "");
  const token = String(sigObj.token || "");
  const signature = String(sigObj.signature || "");

  if (!timestamp || !token || !signature) {
    return false;
  }

  const tsNum = Number(timestamp);

  if (!Number.isFinite(tsNum)) {
    return false;
  }

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - tsNum);

  if (ageSeconds > MAILGUN_MAX_AGE_SECONDS) {
    return false;
  }

  const expectedHmac = crypto
    .createHmac("sha256", signingKey)
    .update(`${timestamp}${token}`)
    .digest("hex");

  return safeEqualHex(signature, expectedHmac);
}


// Authenticates external inbound email webhook requests.
// Fails closed (503) if no webhook secret/signing key is configured. 
// Supported authentication methods:
// 1. Mailgun webhook signature 
// 2. HMAC-SHA256 payload signature
// 3. Shared secret 
export const verifyInboundWebhook = (req: Request, res: Response, next: NextFunction) => {
  const sharedSecret = process.env.INBOUND_WEBHOOK_SECRET?.trim() || "";
  const mailgunKey = process.env.MAILGUN_WEBHOOK_SIGNING_KEY?.trim() || "";

  if (!sharedSecret && !mailgunKey) {
    return res.status(503).json({
      success: false,
      message: "Inbound webhook authentication is not configured on the server.",
    });
  }

  // 1. Mailgun signature verification (when Mailgun payload & signing key are present)
  if (mailgunKey && req.body?.signature) {
    if (verifyMailgunSignature(req.body, mailgunKey)) {
      return next();
    }

    return res.status(401).json({
      success: false,
      message: "Invalid or expired Mailgun webhook signature.",
    });
  }

  if (sharedSecret) {
    // 2. HMAC-SHA256 signature verification
    const signatureHeader =
      (req.headers["x-inbound-signature"] as string | undefined) ||
      (req.headers["x-webhook-signature"] as string | undefined);

    if (signatureHeader) {
      const payload = req.rawBody ?? JSON.stringify(req.body ?? {});
      const expectedHmac = crypto
        .createHmac("sha256", sharedSecret)
        .update(payload)
        .digest("hex");

      if (safeEqualHex(signatureHeader, expectedHmac)) {
        return next();
      }

      return res.status(401).json({
        success: false,
        message: "Invalid inbound webhook signature.",
      });
    }

    // 3. Shared secret header or Bearer token
    const headerSecret =
      (req.headers["x-inbound-webhook-secret"] as string | undefined) ||
      (req.headers["x-webhook-secret"] as string | undefined);

    const authHeader = req.headers.authorization;
    
    const bearerSecret =
        typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : undefined;

    const providedSecret = headerSecret?.trim() || bearerSecret;

    if (providedSecret && safeEqualSecret(providedSecret, sharedSecret)) {
      return next();
    }
  }

  return res.status(401).json({
    success: false,
    message: "Unauthorized: valid inbound webhook secret or signature required.",
  });
};
