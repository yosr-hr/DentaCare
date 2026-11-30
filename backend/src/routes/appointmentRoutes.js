import express from "express";

import {
  createAppointmentController,
  deleteAppointmentController,
  getAppointment,
  getAppointmentOptions,
  getAppointments,
  updateAppointmentController,
  updateAppointmentStatusController,
} from "../controllers/appointmentController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get(
  "/",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST", "DENTIST"),
  getAppointments
);

router.get(
  "/options",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST", "DENTIST"),
  getAppointmentOptions
);

router.get(
  "/:id",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST", "DENTIST"),
  getAppointment
);

router.post(
  "/",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST"),
  createAppointmentController
);

router.put(
  "/:id",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST"),
  updateAppointmentController
);

router.patch(
  "/:id/status",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST", "DENTIST"),
  updateAppointmentStatusController
);

router.delete(
  "/:id",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST"),
  deleteAppointmentController
);

export default router;
