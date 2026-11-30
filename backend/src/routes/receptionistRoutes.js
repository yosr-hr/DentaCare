import express from "express";

import { getReceptionistOverviewController } from "../controllers/receptionistController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get(
  "/overview",
  verifyToken,
  requireRole("RECEPTIONIST"),
  getReceptionistOverviewController,
);

export default router;
