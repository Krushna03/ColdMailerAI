import { Request, Response } from "express";
import {
  TRANSPARENT_GIF_BUFFER,
  recordOpenEvent,
  recordClickEvent,
  processUnsubscribeToken,
} from "../services/emailTracking.service.js";

export const trackEmailOpen = async (req: Request, res: Response) => {
  const token = typeof req.query.t === "string" ? req.query.t : "";

  try {
    if (token) {
      await recordOpenEvent(token, {
        userAgent: req.headers["user-agent"],
        ip: req.ip,
      });
    }
  } catch (err) {
    console.error("[Tracking Open Error]", err);
  }

  res.setHeader("Content-Type", "image/gif");
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  return res.status(200).send(TRANSPARENT_GIF_BUFFER);
};

export const trackEmailClick = async (req: Request, res: Response) => {
  const token = typeof req.query.t === "string" ? req.query.t : "";

  try {
    const result = await recordClickEvent(token, {
      userAgent: req.headers["user-agent"],
      ip: req.ip,
    });

    if (!result.valid || !result.url) {
      return res.status(400).json({
        success: false,
        message: "Invalid or tampered tracking link",
      });
    }

    return res.redirect(302, result.url);
  } catch (err) {
    console.error("[Tracking Click Error]", err);
    return res.status(400).json({
      success: false,
      message: "Invalid tracking link",
    });
  }
};

export const handleUnsubscribe = async (req: Request, res: Response) => {
  const token =
    typeof req.query.t === "string"
      ? req.query.t
      : typeof req.body?.t === "string"
      ? req.body.t
      : "";

  try {
    const result = await processUnsubscribeToken(token);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired unsubscribe link",
      });
    }

    if (req.method === "POST") {
      return res.status(200).json({
        success: true,
        message: "Unsubscribed successfully",
      });
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    return res.status(200).send(
      `<!DOCTYPE html><html><body style="font-family:sans-serif;max-width:480px;margin:64px auto;text-align:center;color:#0f172a;"><h2>You have been unsubscribed</h2><p style="color:#475569;">You will no longer receive emails from this campaign.</p></body></html>`
    );
  } catch (err) {
    console.error("[Unsubscribe Error]", err);
    return res.status(500).json({
      success: false,
      message: "Failed to process unsubscribe request",
    });
  }
};
