import express from "express";

import {
  getAdminOverviewController,
  getAdminPaymentController,
  getAdminPaymentsController,
  getAdminReportsController,
} from "../controllers/adminController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(verifyToken, requireRole("ADMIN"));
router.get("/overview", getAdminOverviewController);
router.get("/payments", getAdminPaymentsController);
router.get("/payments/:id", getAdminPaymentController);
router.get("/reports", getAdminReportsController);

export default router;
