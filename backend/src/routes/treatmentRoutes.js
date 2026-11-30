import express from "express";

import {
  createTreatmentController,
  getTreatmentsController,
  updateTreatmentController,
  updateTreatmentStatusController,
} from "../controllers/treatmentController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = express.Router();
const requireAdmin = [verifyToken, requireRole("ADMIN")];

router.get("/", ...requireAdmin, getTreatmentsController);
router.post("/", ...requireAdmin, createTreatmentController);
router.put("/:id", ...requireAdmin, updateTreatmentController);
router.patch("/:id/status", ...requireAdmin, updateTreatmentStatusController);

export default router;
