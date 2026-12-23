import express, { Router } from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { workspaceMiddleware } from "../middlewares/workspace.middleware.js";
import {
  deleteEmail,
  generateEmail,
  generateBatchEmails,
  getEmailById,
  getUsageSummary,
  getUserEmailHistory,
  markEmailSent,
  unmarkEmailSent,
  updateEmail,
  updateEmailHistory,
  startBatchJob,
  getBatchJobStatus,
  getBatchJobs,
  deleteBatchJob,
  sendBatchEmails,
  sendGeneratedEmail,
  getLeadAIContext,
  generateContextualEmail,
  batchGenerateContextualEmails,
  getConversationDrafts,
} from "../controllers/email.controller.js";
import { uploadImage, handleMulterError } from "../middlewares/upload.middleware.js";

const router: Router = express.Router();

router.use(verifyJWT, workspaceMiddleware);

router.route("/generate-email").post(uploadImage, handleMulterError, generateEmail);

router.route("/ai-context/:leadId").get(getLeadAIContext);
router.route("/ai-drafts").get(getConversationDrafts);

router.route("/ai-contextual-generate").post(generateContextualEmail);

router.route("/ai-batch-contextual-generate").post(batchGenerateContextualEmails);

router.route("/generate-batch").post(generateBatchEmails);

router.route("/batch-jobs")
  .post(startBatchJob)
  .get(getBatchJobs);

router.route("/batch-jobs/:jobId")
  .get(getBatchJobStatus)
  .delete(deleteBatchJob);

router.route("/batch-jobs/:jobId/send").post(sendBatchEmails);

router.route("/update-email").post(uploadImage, handleMulterError, updateEmail);

router.route("/get-user-email-history").get(getUserEmailHistory);

router.route("/update-email-history").patch(uploadImage, handleMulterError, updateEmailHistory);

router.route("/delete-email").delete(deleteEmail);

router.route("/usage").get(getUsageSummary);

router.route("/:id/mark-sent").patch(markEmailSent);

router.route("/:id/unmark-sent").patch(unmarkEmailSent);

router.route("/:id/send").post(sendGeneratedEmail);

router.route("/:id").get(getEmailById);

export default router;
