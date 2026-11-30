import express from "express";

import {
  createDentistController,
  deleteDentistController,
  getDentist,
  getDentists,
  updateDentistController,
  updateDentistStatusController,
} from "../controllers/dentistController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get(
  "/",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST", "DENTIST"),
  getDentists
);

router.get(
  "/:id",
  verifyToken,
  requireRole("ADMIN", "RECEPTIONIST", "DENTIST"),
  getDentist
);

router.post(
  "/",
  verifyToken,
  requireRole("ADMIN"),
  createDentistController
);

router.put(
  "/:id",
  verifyToken,
  requireRole("ADMIN"),
  updateDentistController
);

router.delete(
  "/:id",
  verifyToken,
  requireRole("ADMIN"),
  deleteDentistController
);

router.patch(
  "/:id/status",
  verifyToken,
  requireRole("ADMIN"),
  updateDentistStatusController
);

export default router;
