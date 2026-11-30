import {
  createTreatment,
  getAllTreatments,
  updateTreatment,
  updateTreatmentStatus,
} from "../services/treatmentService.js";

const createValidationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw createValidationError("Invalid treatment ID.");
  }
  return id;
};

const assertPlainObject = (value, label) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw createValidationError(`${label} must be an object.`);
  }
};

const assertAllowedFields = (body, allowedFields, label) => {
  const unsupported = Object.keys(body).filter((field) => !allowedFields.has(field));
  if (unsupported.length > 0) {
    throw createValidationError(`${label} contains unsupported fields.`);
  }
};

const normalizeTreatmentDetails = (body, { isCreate = false } = {}) => {
  assertPlainObject(body, "Treatment details");
  const allowedFields = new Set([
    "name",
    "description",
    "default_price",
    "duration_minutes",
    ...(isCreate ? ["is_active"] : []),
  ]);
  assertAllowedFields(body, allowedFields, "Treatment details");

  if (typeof body.name !== "string" || !body.name.trim()) {
    throw createValidationError("Treatment name is required.");
  }
  const name = body.name.trim();
  if (name.length > 150) {
    throw createValidationError("Treatment name must be 150 characters or fewer.");
  }

  if (
    body.description !== undefined &&
    body.description !== null &&
    typeof body.description !== "string"
  ) {
    throw createValidationError("Description must be text.");
  }
  const description =
    typeof body.description === "string" ? body.description.trim() || null : null;

  const rawPrice = body.default_price;
  if (
    (typeof rawPrice !== "number" && typeof rawPrice !== "string") ||
    !/^\d+(?:\.\d{1,2})?$/.test(String(rawPrice).trim())
  ) {
    throw createValidationError("Default price must be a non-negative amount with at most two decimal places.");
  }
  const numericPrice = Number(rawPrice);
  if (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice >= 100_000_000) {
    throw createValidationError("Default price must be between 0 and 99,999,999.99.");
  }
  const default_price = numericPrice.toFixed(2);

  let duration_minutes = null;
  if (body.duration_minutes !== undefined && body.duration_minutes !== null && body.duration_minutes !== "") {
    const rawDuration = body.duration_minutes;
    if (
      (typeof rawDuration !== "number" && typeof rawDuration !== "string") ||
      !/^\d+$/.test(String(rawDuration).trim())
    ) {
      throw createValidationError("Duration must be a positive whole number of minutes.");
    }
    duration_minutes = Number(rawDuration);
    if (
      !Number.isInteger(duration_minutes) ||
      duration_minutes <= 0 ||
      duration_minutes > 2_147_483_647
    ) {
      throw createValidationError("Duration must be a positive whole number of minutes.");
    }
  }

  const is_active = body.is_active === undefined ? true : body.is_active;
  if (typeof is_active !== "boolean") {
    throw createValidationError("Active status must be true or false.");
  }

  return { name, description, default_price, duration_minutes, is_active };
};

const sendError = (res, error) => {
  if (error.code === "23505") {
    return res.status(409).json({ message: "A treatment with this name already exists." });
  }
  if ([23502, 23514, 22003].includes(error.code)) {
    return res.status(400).json({ message: "Treatment details are invalid." });
  }

  const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  if (status === 500) console.error("Treatment catalog request failed:", error);
  return res.status(status).json({
    message: status === 500 ? "Internal server error." : error.message,
  });
};

export const getTreatmentsController = async (_req, res) => {
  try {
    const treatments = await getAllTreatments();
    return res.status(200).json({
      message: "Treatments retrieved successfully.",
      count: treatments.length,
      treatments,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createTreatmentController = async (req, res) => {
  try {
    const treatment = await createTreatment(
      normalizeTreatmentDetails(req.body, { isCreate: true }),
    );
    return res.status(201).json({
      message: "Treatment created successfully.",
      treatment,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateTreatmentController = async (req, res) => {
  try {
    const treatment = await updateTreatment(
      parseId(req.params.id),
      normalizeTreatmentDetails(req.body),
    );
    if (!treatment) return res.status(404).json({ message: "Treatment not found." });
    return res.status(200).json({
      message: "Treatment updated successfully.",
      treatment,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateTreatmentStatusController = async (req, res) => {
  try {
    assertPlainObject(req.body, "Treatment status");
    assertAllowedFields(req.body, new Set(["is_active"]), "Treatment status");
    if (typeof req.body.is_active !== "boolean") {
      throw createValidationError("Active status must be true or false.");
    }
    const treatment = await updateTreatmentStatus(
      parseId(req.params.id),
      req.body.is_active,
    );
    if (!treatment) return res.status(404).json({ message: "Treatment not found." });
    return res.status(200).json({
      message: `Treatment ${treatment.is_active ? "activated" : "deactivated"} successfully.`,
      treatment,
    });
  } catch (error) {
    return sendError(res, error);
  }
};
