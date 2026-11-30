import express from "express";

import {
  addPerformedTreatmentController,
  createClinicalRecordController,
  createClinicalRecordCorrectionController,
  finalizeClinicalRecordController,
  getClinicalRecordController,
  getPatientClinicalRecordsController,
  updateDraftClinicalRecordController,
  voidClinicalRecordController,
} from "../controllers/clinicalRecordController.js";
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
  "/patients/:patientId/clinical-records",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  getPatientClinicalRecordsController,
);

router.get(
  "/clinical-records/:id",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  getClinicalRecordController,
);

router.post(
  "/patients/:patientId/clinical-records",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  createClinicalRecordController,
);

router.patch(
  "/clinical-records/:id",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  updateDraftClinicalRecordController,
);

router.post(
  "/clinical-records/:id/finalize",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  finalizeClinicalRecordController,
);

router.post(
  "/clinical-records/:id/treatments",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  addPerformedTreatmentController,
);

router.post(
  "/clinical-records/:id/corrections",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  createClinicalRecordCorrectionController,
);

router.post(
  "/clinical-records/:id/void",
  verifyToken,
  requireRole("DENTIST"),
  requireDentistOnly,
  voidClinicalRecordController,
);

export default router;
