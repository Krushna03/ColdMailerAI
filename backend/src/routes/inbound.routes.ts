import express from "express";
import rateLimit from "express-rate-limit";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { workspaceMiddleware } from "../middlewares/workspace.middleware.js";
import { idempotencyMiddleware } from "../middlewares/idempotency.middleware.js";
import { verifyInboundWebhook } from "../middlewares/inboundWebhook.middleware.js";
import {
  handleWebhook,
  handleMailboxWebhook,
  simulateReply,
  listInboundEmails,
  getInboundEmail,
  markAsRead,
  reclassifyReply,
  getInboundStats,
  syncMailboxReplies,
  syncAllWorkspaceMailboxes,
  handleGmailPush,
  handleOutlookPush,
  streamInboundEvents,
  getThreadSentEmails,
} from "../controllers/inbound.controller.js";

const router = express.Router();

const inboundWebhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many inbound webhook requests. Please try again shortly.",
  },
});

// 1. PUBLIC WEBHOOKS 
router.post("/webhook", inboundWebhookLimiter, verifyInboundWebhook, handleWebhook);
router.post("/webhook/:mailboxId", inboundWebhookLimiter, verifyInboundWebhook, handleMailboxWebhook);
router.post("/push/gmail", inboundWebhookLimiter, handleGmailPush);
router.post("/push/outlook", inboundWebhookLimiter, handleOutlookPush);

// 2. PROTECTED WORKSPACE ROUTES
router.use(verifyJWT, workspaceMiddleware, idempotencyMiddleware);

router.route("/events").get(streamInboundEvents);
router.route("/thread-sent").get(getThreadSentEmails);

router.route("/").get(listInboundEmails);
router.route("/stats").get(getInboundStats);
router.route("/simulate").post(simulateReply);
router.route("/sync").post(syncAllWorkspaceMailboxes);
router.route("/sync/:mailboxId").post(syncMailboxReplies);

router.route("/:id").get(getInboundEmail);
router.route("/:id/read").patch(markAsRead);
router.route("/:id/classify").post(reclassifyReply);

export default router;
