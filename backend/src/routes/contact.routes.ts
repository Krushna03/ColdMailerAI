import express from "express";
import rateLimit from "express-rate-limit";
import { contact } from "../controllers/contact.controller.js";

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    success: false,
    message: "Too many contact submissions from this IP, please try again later.",
  },
});

router.route("/new-contact").post(contactLimiter, contact);

export default router;
