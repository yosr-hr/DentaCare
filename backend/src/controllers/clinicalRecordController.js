import {
  addPerformedTreatment,
  createClinicalRecordDraft,
  createClinicalRecordCorrection,
  finalizeClinicalRecord,
  getClinicalRecordById,
  getPatientClinicalRecords,
  updateDraftClinicalRecord,
  voidClinicalRecord,
} from "../services/clinicalRecordService.js";

const parsePositiveId = (value, label) => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error(`Invalid ${label}.`);
    error.statusCode = 400;
    error.code = "INVALID_RESOURCE_ID";
    throw error;
  }

  return id;
};

const sendError = (res, error) => {
  console.error("Clinical-record read error:", error);

  if ([400, 401, 403, 404, 409, 422, 503].includes(error.statusCode)) {
    return res.status(error.statusCode).json({
      message: error.message,
    });
  }

  return res.status(500).json({
    message: "Internal server error.",
  });
};

export const addPerformedTreatmentController = async (req, res) => {
  try {
    const recordId = parsePositiveId(req.params.id, "clinical-record ID");
    const result = await addPerformedTreatment(
      req.user,
      recordId,
      req.body,
      req.get("Idempotency-Key"),
    );

    return res.status(result.replayed ? 200 : 201).json({
      message: result.replayed
        ? "Performed-treatment creation replayed successfully."
        : "Performed treatment created successfully.",
      treatment: result.treatment,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createClinicalRecordCorrectionController = async (req, res) => {
  try {
    const recordId = parsePositiveId(req.params.id, "clinical-record ID");
    const result = await createClinicalRecordCorrection(
      req.user,
      recordId,
      req.body,
      req.get("Idempotency-Key"),
    );

    return res.status(result.replayed ? 200 : 201).json({
      message: result.replayed
        ? "Clinical-record correction replayed successfully."
        : "Clinical-record correction draft created successfully.",
      clinical_record: result.record,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createClinicalRecordController = async (req, res) => {
  try {
    const patientId = parsePositiveId(req.params.patientId, "patient ID");
    const result = await createClinicalRecordDraft(
      req.user,
      patientId,
      req.body,
      req.get("Idempotency-Key"),
    );

    return res.status(result.replayed ? 200 : 201).json({
      message: result.replayed
        ? "Clinical record creation replayed successfully."
        : "Clinical record draft created successfully.",
      clinical_record: result.record,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateDraftClinicalRecordController = async (req, res) => {
  try {
    const recordId = parsePositiveId(req.params.id, "clinical-record ID");
    const clinicalRecord = await updateDraftClinicalRecord(
      req.user,
      recordId,
      req.body,
    );

    return res.status(200).json({
      message: "Clinical record draft updated successfully.",
      clinical_record: clinicalRecord,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const finalizeClinicalRecordController = async (req, res) => {
  try {
    const recordId = parsePositiveId(req.params.id, "clinical-record ID");
    const clinicalRecord = await finalizeClinicalRecord(req.user, recordId);

    return res.status(200).json({
      message: "Clinical record finalized successfully.",
      clinical_record: clinicalRecord,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const voidClinicalRecordController = async (req, res) => {
  try {
    const recordId = parsePositiveId(req.params.id, "clinical-record ID");
    const clinicalRecord = await voidClinicalRecord(
      req.user,
      recordId,
      req.body,
    );

    return res.status(200).json({
      message: "Clinical record voided successfully.",
      clinical_record: clinicalRecord,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getPatientClinicalRecordsController = async (req, res) => {
  try {
    const patientId = parsePositiveId(req.params.patientId, "patient ID");
    const clinicalRecords = await getPatientClinicalRecords(req.user, patientId);

    return res.status(200).json({
      message: "Clinical records retrieved successfully.",
      count: clinicalRecords.length,
      clinical_records: clinicalRecords,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getClinicalRecordController = async (req, res) => {
  try {
    const recordId = parsePositiveId(req.params.id, "clinical-record ID");
    const clinicalRecord = await getClinicalRecordById(req.user, recordId);

    if (!clinicalRecord) {
      return res.status(404).json({
        message: "Clinical record not found.",
      });
    }

    return res.status(200).json({
      message: "Clinical record retrieved successfully.",
      clinical_record: clinicalRecord,
    });
  } catch (error) {
    return sendError(res, error);
  }
};
