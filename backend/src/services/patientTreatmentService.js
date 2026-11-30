import { pool } from "../config/database.js";
import {
  assertMatchingRequestHash,
  hashRequest,
  validateIdempotencyKey,
} from "../utils/idempotency.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const parsePositiveId = (value, label) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw createError(`Invalid ${label}.`, 400);
  }
  return id;
};

const parsePerformedOn = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw createError("Performed date must be a valid YYYY-MM-DD date.", 400);
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw createError("Performed date must be a valid YYYY-MM-DD date.", 400);
  }
  return value;
};

const normalizeInput = (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw createError("Treatment details are required.", 400);
  }
  const allowedFields = new Set(["treatment_id", "performed_on", "quantity", "notes"]);
  if (Object.keys(input).some((field) => !allowedFields.has(field))) {
    throw createError("Treatment details contain unsupported fields.", 400);
  }

  const treatmentId = parsePositiveId(input.treatment_id, "treatment ID");
  const performedOn = parsePerformedOn(input.performed_on);
  const quantity = input.quantity === undefined ? 1 : input.quantity;
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw createError("Quantity must be a positive integer.", 400);
  }
  if (input.notes !== undefined && input.notes !== null && typeof input.notes !== "string") {
    throw createError("Notes must be text.", 400);
  }
  const notes = typeof input.notes === "string" ? input.notes.trim() || null : null;
  if (notes && notes.length > 2000) throw createError("Notes must be 2000 characters or fewer.", 400);

  return { treatment_id: treatmentId, performed_on: performedOn, quantity, notes };
};

const resolveDentist = async (client, user) => {
  if (typeof user?.sub !== "string" || !user.sub.trim()) {
    throw createError("Authenticated dentist identity is missing.", 401);
  }

  const result = await client.query(
    `SELECT id
     FROM dentists
     WHERE keycloak_id = $1 AND is_active = TRUE
     LIMIT 1`,
    [user.sub.trim()],
  );
  if (result.rowCount === 0) throw createError("Authenticated dentist was not found.", 403);
  return result.rows[0].id;
};

const assertPatientAccess = async (client, patientId, dentistId) => {
  const result = await client.query(
    `SELECT 1
     FROM appointments
     WHERE patient_id = $1 AND dentist_id = $2
     LIMIT 1`,
    [patientId, dentistId],
  );
  if (result.rowCount === 0) throw createError("Patient not found.", 404);
};

const selectTreatment = async (client, treatmentId) => {
  const result = await client.query(
    `SELECT id, treatment_name_snapshot, performed_on, quantity, notes, created_at
     FROM patient_treatments
     WHERE id = $1`,
    [treatmentId],
  );
  return result.rows[0] || null;
};

export const getPatientTreatments = async (user, patientId) => {
  const normalizedPatientId = parsePositiveId(patientId, "patient ID");
  const client = await pool.connect();
  try {
    const dentistId = await resolveDentist(client, user);
    await assertPatientAccess(client, normalizedPatientId, dentistId);
    const result = await client.query(
      `SELECT id, treatment_name_snapshot, performed_on, quantity, notes, created_at
       FROM patient_treatments
       WHERE patient_id = $1 AND dentist_id = $2
       ORDER BY performed_on DESC, id DESC`,
      [normalizedPatientId, dentistId],
    );
    return result.rows;
  } finally {
    client.release();
  }
};

export const addPatientTreatment = async (user, patientId, input, rawIdempotencyKey) => {
  const normalizedPatientId = parsePositiveId(patientId, "patient ID");
  const normalizedInput = normalizeInput(input);
  let idempotencyKey;
  try {
    idempotencyKey = validateIdempotencyKey(rawIdempotencyKey);
  } catch {
    throw createError("Idempotency-Key must be a valid UUID.", 400);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const dentistId = await resolveDentist(client, user);
    await assertPatientAccess(client, normalizedPatientId, dentistId);

    const requestHash = hashRequest({
      operation: "patient-treatment.create",
      context: { dentistId, patientId: normalizedPatientId },
      payload: normalizedInput,
    });

    const existing = await client.query(
      `SELECT id, request_hash
       FROM patient_treatments
       WHERE dentist_id = $1 AND idempotency_key = $2
       FOR UPDATE`,
      [dentistId, idempotencyKey],
    );

    if (existing.rowCount > 0) {
      assertMatchingRequestHash(requestHash, existing.rows[0].request_hash);
      const treatment = await selectTreatment(client, existing.rows[0].id);
      await client.query("COMMIT");
      return { treatment, replayed: true };
    }

    const catalogEntry = await client.query(
      "SELECT id, name FROM treatments WHERE id = $1 AND is_active = TRUE",
      [normalizedInput.treatment_id],
    );
    if (catalogEntry.rowCount === 0) {
      throw createError("Treatment was not found or is inactive.", 400);
    }

    const inserted = await client.query(
      `INSERT INTO patient_treatments (
         patient_id, dentist_id, treatment_id, treatment_name_snapshot,
         performed_on, quantity, notes, idempotency_key, request_hash
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (dentist_id, idempotency_key) DO NOTHING
       RETURNING id`,
      [
        normalizedPatientId,
        dentistId,
        normalizedInput.treatment_id,
        catalogEntry.rows[0].name,
        normalizedInput.performed_on,
        normalizedInput.quantity,
        normalizedInput.notes,
        idempotencyKey,
        requestHash,
      ],
    );

    let treatmentId = inserted.rows[0]?.id;
    let replayed = false;
    if (!treatmentId) {
      const replay = await client.query(
        `SELECT id, request_hash
         FROM patient_treatments
         WHERE dentist_id = $1 AND idempotency_key = $2`,
        [dentistId, idempotencyKey],
      );
      if (replay.rowCount === 0) throw createError("Unable to save the treatment.", 500);
      assertMatchingRequestHash(requestHash, replay.rows[0].request_hash);
      treatmentId = replay.rows[0].id;
      replayed = true;
    }

    const treatment = await selectTreatment(client, treatmentId);
    await client.query("COMMIT");
    return { treatment, replayed };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
