import express from "express";
import {
  trackEmailOpen,
  trackEmailClick,
  handleUnsubscribe,
} from "../controllers/tracking.controller.js";

const router = express.Router();

router.get("/open", trackEmailOpen);
router.get("/click", trackEmailClick);
router.get("/unsubscribe", handleUnsubscribe);
router.post("/unsubscribe", handleUnsubscribe);

export default router;
