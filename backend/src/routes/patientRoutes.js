import express from "express";

import {
  getPatients,
  createPatientController,
  updatePatientController,
} from "../controllers/patientController.js";

import { verifyToken } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

// GET /api/patients
router.get(
  "/",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST", "DENTIST"),
  getPatients
);
// POST /api/patients
// Only ADMIN and RECEPTIONIST can create patients
router.post(
  "/",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST"),
  createPatientController
);
// PUT /api/patients/:id
// Only ADMIN and RECEPTIONIST can update patients
router.put(
  "/:id",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST"),
  updatePatientController
);

export default router;
