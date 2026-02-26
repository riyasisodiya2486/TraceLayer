import express from "express";
import {
  createAssessment,
  listAssessments,
  getAssessmentById,
  verifyAssessment
} from "../controllers/assessmentsController.js";
import { requireAuth } from "../middleware/auth.js";
import { createPostRateLimiter } from "../middleware/rateLimit.js";

const router = express.Router();
const postLimiter = createPostRateLimiter();

router.post("/", requireAuth, postLimiter, createAssessment);
router.get("/", requireAuth, listAssessments);
router.get("/:id", requireAuth, getAssessmentById);
router.patch("/:id/verify", requireAuth, verifyAssessment);

export default router;

