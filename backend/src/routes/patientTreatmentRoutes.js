import express from "express";

import {
  addPatientTreatmentController,
  getPatientTreatmentsController,
} from "../controllers/patientTreatmentController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

const requireDentistOnly = (req, res, next) => {
  const roles = Array.isArray(req.user?.realm_access?.roles)
    ? req.user.realm_access.roles
    : [];
  if (
    !roles.includes("DENTIST") ||
    roles.includes("ADMIN") ||
    roles.includes("RECEPTIONIST")
  ) {
    return res.status(403).json({
      message: "Access forbidden. You don't have the required role.",
    });
  }
  return next();
};

router.get(
  "/patients/:patientId/treatments",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  getPatientTreatmentsController,
);

router.post(
  "/patients/:patientId/treatments",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  addPatientTreatmentController,
);

export default router;
