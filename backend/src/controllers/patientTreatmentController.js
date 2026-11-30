import {
  addPatientTreatment,
  getPatientTreatments,
} from "../services/patientTreatmentService.js";

const sendError = (res, error) => {
  console.error("Patient-treatment request failed:", error);
  const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  return res.status(status).json({
    message: status === 500 ? "Internal server error." : error.message,
  });
};

const patientIdFromRequest = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("Invalid patient ID.");
    error.statusCode = 400;
    throw error;
  }
  return id;
};

export const getPatientTreatmentsController = async (req, res) => {
  try {
    const treatments = await getPatientTreatments(
      req.user,
      patientIdFromRequest(req.params.patientId),
    );
    return res.status(200).json({
      message: "Patient treatments retrieved successfully.",
      count: treatments.length,
      treatments,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const addPatientTreatmentController = async (req, res) => {
  try {
    const result = await addPatientTreatment(
      req.user,
      patientIdFromRequest(req.params.patientId),
      req.body,
      req.get("Idempotency-Key"),
    );
    return res.status(result.replayed ? 200 : 201).json({
      message: result.replayed
        ? "Treatment creation replayed successfully."
        : "Patient treatment recorded successfully.",
      treatment: result.treatment,
    });
  } catch (error) {
    return sendError(res, error);
  }
};
