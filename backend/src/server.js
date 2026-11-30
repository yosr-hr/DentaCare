import "./config/env.js";

import express from "express";
import cors from "cors";

import { verifyToken } from "./middleware/authMiddleware.js";
import { requireRole } from "./middleware/roleMiddleware.js";
import patientRoutes from "./routes/patientRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import dentistRoutes from "./routes/dentistRoutes.js";
import clinicalRecordRoutes from "./routes/clinicalRecordRoutes.js";
import patientTreatmentRoutes from "./routes/patientTreatmentRoutes.js";
import treatmentRoutes from "./routes/treatmentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import receptionistRoutes from "./routes/receptionistRoutes.js";

const app = express();

// Middlewares
app.use(cors({
  origin: "http://localhost:5173",
}));

app.use(express.json());
// Patient API
app.use("/api/patients", patientRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/dentists", dentistRoutes);
app.use("/api/treatments", treatmentRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/receptionist", receptionistRoutes);
app.use("/api/dentist", patientTreatmentRoutes);
app.use("/api/dentist", clinicalRecordRoutes);

// Health check
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to DentaCare API!"
  });
});

// Authentication test
app.get("/api/protected", verifyToken, (req, res) => {
  res.json({
    message: "You have successfully accessed a protected route!",
    user: req.user.preferred_username
  });
});

// Authorization test
app.get(
  "/api/admin",
  verifyToken,
  requireRole("ADMIN"),
  (req, res) => {
    res.json({
      message: "Welcome to the DentaCare administrator area!",
      user: req.user.preferred_username,
      roles: req.user.realm_access?.roles || []
    });
  }
);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`DentaCare API running on http://localhost:${PORT}`);
});
