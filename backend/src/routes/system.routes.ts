import express from "express";
import { getHealth, getMetrics } from "../controllers/system.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/health", getHealth);

router.get("/metrics", verifyJWT, getMetrics);

export default router;
