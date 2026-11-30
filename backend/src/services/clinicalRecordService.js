import { randomUUID } from "node:crypto";

import { pool } from "../config/database.js";
import {
  assertMatchingRequestHash,
  hashRequest,
  validateIdempotencyKey,
} from "../utils/idempotency.js";

const CLINICAL_RECORD_STATUSES = ["DRAFT", "FINALIZED", "VOIDED"];
const CLINICAL_RECORD_TEXT_FIELDS = [
  "diagnosis",
  "observations",
  "clinical_notes",
];
const PATCH_FIELDS = new Set(CLINICAL_RECORD_TEXT_FIELDS);
const CREATE_FIELDS = new Set([
  "appointment_id",
  ...CLINICAL_RECORD_TEXT_FIELDS,
]);
const TREATMENT_FIELDS = new Set([
  "treatment_id",
  "performed_at",
  "quantity",
  "notes",
  "outcome",
]);
const CORRECTION_FIELDS = new Set([
  "amendment_reason",
  ...CLINICAL_RECORD_TEXT_FIELDS,
]);
const VOID_FIELDS = new Set(["void_reason"]);

const createServiceError = (message, statusCode, code) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
};

const KNOWN_CLINICAL_TRIGGER_ERRORS = new Map([
  ["Clinical-record identity fields cannot be changed", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Draft audit metadata is invalid", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Finalization metadata is invalid", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Finalized records cannot contain void metadata", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Voided records cannot contain finalization metadata", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Meaningful clinical content is required before finalization", "CLINICAL_RECORD_FINALIZATION_INVALID"],
  ["Invalid clinical-record status transition", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Finalized clinical records are immutable", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Voided clinical records are immutable", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["An amendment can only target a finalized clinical record", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Amendment parent ownership or chain does not match", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Performed treatments can only be added to draft clinical records", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["A treatment cannot be moved between clinical records", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Performed-treatment data is immutable", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Performed-treatment rows cannot be updated", "CLINICAL_RECORD_STATE_CONFLICT"],
  ["Performed-treatment rows cannot be deleted", "CLINICAL_RECORD_STATE_CONFLICT"],
]);
const VOID_TRIGGER_MESSAGES = new Set([
  "Void metadata is invalid",
  "Voided records cannot contain finalization metadata",
  "Voided clinical records are immutable",
]);

const mapKnownClinicalTriggerError = (error, operation) => {
  if (
    !["23001", "23503", "23514", "55000"].includes(error.code) ||
    error.routine !== "exec_stmt_raise"
  ) {
    return null;
  }

  if (operation === "void") {
    if (!VOID_TRIGGER_MESSAGES.has(error.message)) return null;

    return createServiceError(
      "This clinical record cannot be modified in its current state.",
      409,
      "CLINICAL_RECORD_STATE_CONFLICT",
    );
  }

  const errorType = KNOWN_CLINICAL_TRIGGER_ERRORS.get(error.message);
  if (!errorType) return null;

  if (
    errorType === "CLINICAL_RECORD_FINALIZATION_INVALID" &&
    operation === "finalize"
  ) {
    return createServiceError(
      "Clinical record content is not valid for finalization.",
      422,
      errorType,
    );
  }

  if (
    errorType === "CLINICAL_RECORD_STATE_CONFLICT" &&
    ["update", "finalize", "treatment", "correction", "void"].includes(operation)
  ) {
    return createServiceError(
      "This clinical record cannot be modified in its current state.",
      409,
      errorType,
    );
  }

  return null;
};

const mapClinicalDatabaseError = (error, operation) => {
  if (error.statusCode) return error;

  const knownTriggerError = mapKnownClinicalTriggerError(error, operation);
  if (knownTriggerError) return knownTriggerError;

  if (
    operation === "finalize" &&
    error.code === "23514" &&
    error.constraint === "meaningful_content_before_finalization"
  ) {
    return createServiceError(
      "Clinical record content is not valid for finalization.",
      422,
      "CLINICAL_RECORD_FINALIZATION_INVALID",
    );
  }

  if (
    operation === "treatment" &&
    error.code === "23514" &&
    error.constraint === "valid_treatment_quantity"
  ) {
    return createServiceError(
      "Treatment quantity must be a positive integer.",
      400,
      "INVALID_TREATMENT_QUANTITY",
    );
  }

  if (
    operation === "void" &&
    error.code === "23514" &&
    error.constraint === "void_metadata_consistency"
  ) {
    return createServiceError(
      "The clinical record cannot be voided in its current state.",
      409,
      "CLINICAL_RECORD_STATE_CONFLICT",
    );
  }

  if (
    operation === "correction" &&
    error.code === "23503" &&
    error.constraint === "clinical_record_amendment_fk"
  ) {
    return createServiceError(
      "The correction source is no longer valid.",
      409,
      "CLINICAL_RECORD_CORRECTION_CONFLICT",
    );
  }

  if (
    ["create", "treatment", "correction"].includes(operation) &&
    error.code === "23505" &&
    [
      "unique_idempotent_clinical_create",
      "unique_idempotent_treatment_create",
      "uq_active_chain_draft",
      "uq_active_amendment_parent",
    ].includes(error.constraint)
  ) {
    return createServiceError(
      "The clinical-record request conflicts with an existing resource.",
      409,
      "CLINICAL_RECORD_CREATE_CONFLICT",
    );
  }

  if (
    operation === "finalize" &&
    error.code === "23514" &&
    error.constraint === "finalized_metadata_consistency"
  ) {
    return createServiceError(
      "This clinical record cannot be modified in its current state.",
      409,
      "CLINICAL_RECORD_STATE_CONFLICT",
    );
  }

  return error;
};

const isConstraintError = (error, constraint) =>
  error?.code === "23505" && error?.constraint === constraint;

const hasMeaningfulClinicalContent = ({ diagnosis, observations, clinical_notes }) =>
  [diagnosis, observations, clinical_notes]
    .some((value) => typeof value === "string" && value.trim().length > 0);

const assertPlainObject = (value, label) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw createServiceError(`${label} must be an object.`, 400, "INVALID_INPUT");
  }
};

const assertAllowedFields = (value, allowedFields, label) => {
  const unexpectedFields = Object.keys(value).filter((field) => !allowedFields.has(field));

  if (unexpectedFields.length > 0) {
    throw createServiceError(`Unsupported ${label} field.`, 400, "INVALID_INPUT");
  }
};

const normalizePositiveInteger = (value, label) => {
  if (!Number.isInteger(value) || value <= 0) {
    throw createServiceError(`${label} must be a positive integer.`, 400, "INVALID_INPUT");
  }

  return value;
};

const normalizeOptionalPositiveInteger = (value, label) => {
  if (value === undefined || value === null) return null;
  return normalizePositiveInteger(value, label);
};

const normalizeOptionalText = (value, fieldName) => {
  if (value === undefined || value === null) return null;

  if (typeof value !== "string") {
    throw createServiceError(`${fieldName} must be text or null.`, 400, "INVALID_INPUT");
  }

  const trimmed = value.trim();
  return trimmed || null;
};

const normalizeRequiredText = (value, fieldName) => {
  if (typeof value !== "string" || !value.trim()) {
    throw createServiceError(`${fieldName} is required.`, 400, "INVALID_INPUT");
  }

  return value.trim();
};

const normalizeIsoTimestamp = (value, fieldName) => {
  if (typeof value !== "string" || !value.trim()) {
    throw createServiceError(`${fieldName} must be an explicit ISO 8601 timestamp.`, 400, "INVALID_INPUT");
  }

  const input = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/i.exec(input);
  const hasTimezone = Boolean(match);
  const parsed = new Date(input);

  const year = match ? Number(match[1]) : NaN;
  const month = match ? Number(match[2]) : NaN;
  const day = match ? Number(match[3]) : NaN;
  const hour = match ? Number(match[4]) : NaN;
  const minute = match ? Number(match[5]) : NaN;
  const second = match ? Number(match[6]) : NaN;
  const timezone = match?.[8] || "";
  const timezoneHours = timezone.toUpperCase() === "Z"
    ? 0
    : Number(timezone.slice(1, 3));
  const timezoneMinutes = timezone.toUpperCase() === "Z"
    ? 0
    : Number(timezone.slice(4, 6));
  const calendarDate = Number.isNaN(year)
    ? null
    : new Date(Date.UTC(year, month - 1, day));

  if (
    !hasTimezone ||
    Number.isNaN(parsed.getTime()) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    !calendarDate ||
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    timezoneHours > 23 ||
    timezoneMinutes > 59
  ) {
    throw createServiceError(`${fieldName} must be an explicit ISO 8601 timestamp with a timezone.`, 400, "INVALID_INPUT");
  }

  return parsed.toISOString();
};

const assertKnownStatus = (status) => {
  if (!CLINICAL_RECORD_STATUSES.includes(status)) {
    throw createServiceError("Invalid clinical-record status.", 400, "INVALID_INPUT");
  }
};

const getUserSubject = (user) => {
  if (typeof user?.sub !== "string" || !user.sub.trim()) {
    throw createServiceError("Authenticated user identity is missing.", 401, "AUTHENTICATED_SUB_MISSING");
  }

  return user.sub.trim();
};

/**
 * Resolve the database dentist from the verified Keycloak subject.
 * The caller must provide req.user (or the equivalent verified JWT payload).
 */
export const resolveAuthenticatedDentist = async (db, user) => {
  const subject = getUserSubject(user);
  const result = await db.query(
    `SELECT id, keycloak_id, first_name, last_name, email
     FROM dentists
     WHERE keycloak_id = $1
       AND is_active = TRUE
     LIMIT 1`,
    [subject],
  );

  if (result.rowCount === 0) {
    throw createServiceError("Authenticated dentist was not found.", 403, "DENTIST_NOT_FOUND");
  }

  return result.rows[0];
};

/**
 * Normalize initial clinical-record input. Optional appointment and clinical
 * text fields intentionally normalize both omission and explicit null to null,
 * because they represent the same domain value for a draft record.
 */
export const normalizeClinicalRecordInput = (input) => {
  assertPlainObject(input, "Clinical-record input");
  assertAllowedFields(input, CREATE_FIELDS, "clinical-record");

  const normalized = {
    appointment_id: normalizeOptionalPositiveInteger(input.appointment_id, "Appointment ID"),
    diagnosis: normalizeOptionalText(input.diagnosis, "Diagnosis"),
    observations: normalizeOptionalText(input.observations, "Observations"),
    clinical_notes: normalizeOptionalText(input.clinical_notes, "Clinical notes"),
    status: "DRAFT",
  };

  assertKnownStatus(normalized.status);
  return normalized;
};

/**
 * Normalize draft-editable fields while preserving omitted fields so a patch
 * can update only values explicitly supplied by the caller.
 */
export const normalizeClinicalRecordPatchInput = (input) => {
  assertPlainObject(input, "Clinical-record patch");
  assertAllowedFields(input, PATCH_FIELDS, "clinical-record patch");

  const normalized = {};
  for (const field of CLINICAL_RECORD_TEXT_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(input, field)) {
      normalized[field] = normalizeOptionalText(input[field], field);
    }
  }

  if (Object.keys(normalized).length === 0) {
    throw createServiceError("At least one clinical field is required.", 400, "INVALID_INPUT");
  }

  return normalized;
};

/**
 * Prepare the future performed-treatment DTO. Treatment creation is not
 * implemented in this phase, but this helper establishes the mandatory,
 * stable timestamp rule used by later hashing and persistence code.
 */
export const normalizePerformedTreatmentInput = (input) => {
  assertPlainObject(input, "Performed-treatment input");
  assertAllowedFields(input, TREATMENT_FIELDS, "performed-treatment");

  const quantity = input.quantity === undefined
    ? 1
    : normalizePositiveInteger(input.quantity, "Treatment quantity");

  return {
    treatment_id: normalizePositiveInteger(input.treatment_id, "Treatment ID"),
    performed_at: Object.prototype.hasOwnProperty.call(input, "performed_at")
      ? normalizeIsoTimestamp(input.performed_at, "Performed-at")
      : null,
    quantity,
    notes: normalizeOptionalText(input.notes, "Treatment notes"),
    outcome: normalizeOptionalText(input.outcome, "Treatment outcome"),
  };
};

const normalizeCorrectionInput = (input) => {
  assertPlainObject(input, "Clinical-record correction input");
  assertAllowedFields(input, CORRECTION_FIELDS, "clinical-record correction");

  return {
    amendment_reason: normalizeRequiredText(
      input.amendment_reason,
      "Amendment reason",
    ),
    diagnosis: normalizeOptionalText(input.diagnosis, "Diagnosis"),
    observations: normalizeOptionalText(input.observations, "Observations"),
    clinical_notes: normalizeOptionalText(input.clinical_notes, "Clinical notes"),
    status: "DRAFT",
  };
};

const normalizeVoidInput = (input) => {
  assertPlainObject(input, "Clinical-record void input");
  assertAllowedFields(input, VOID_FIELDS, "clinical-record void");

  return {
    void_reason: normalizeRequiredText(input.void_reason, "Void reason"),
  };
};

/**
 * Verify the existing dentist patient-access policy: any appointment
 * relationship qualifies, including cancelled and no-show appointments.
 */
export const assertPatientAccess = async (db, patientId, dentistId) => {
  const normalizedPatientId = normalizePositiveInteger(patientId, "Patient ID");
  const normalizedDentistId = normalizePositiveInteger(dentistId, "Dentist ID");
  const result = await db.query(
    `SELECT p.id
     FROM patients p
     WHERE p.id = $1
       AND EXISTS (
         SELECT 1
         FROM appointments a
         WHERE a.patient_id = p.id
           AND a.dentist_id = $2
       )`,
    [normalizedPatientId, normalizedDentistId],
  );

  if (result.rowCount === 0) {
    throw createServiceError("Patient was not found in the dentist's accessible scope.", 404, "PATIENT_NOT_ACCESSIBLE");
  }

  return result.rows[0];
};

/**
 * Verify that an optional appointment belongs to both the selected patient
 * and the authenticated dentist. Null means no appointment association.
 */
export const assertAppointmentAccess = async (db, appointmentId, patientId, dentistId) => {
  const normalizedAppointmentId = normalizeOptionalPositiveInteger(appointmentId, "Appointment ID");
  if (normalizedAppointmentId === null) return null;

  const normalizedPatientId = normalizePositiveInteger(patientId, "Patient ID");
  const normalizedDentistId = normalizePositiveInteger(dentistId, "Dentist ID");
  const result = await db.query(
    `SELECT
       a.id,
       a.patient_id,
       a.dentist_id,
       a.start_time,
       a.end_time,
       a.status
     FROM appointments a
     WHERE a.id = $1
       AND a.patient_id = $2
       AND a.dentist_id = $3
     FOR SHARE`,
    [normalizedAppointmentId, normalizedPatientId, normalizedDentistId],
  );

  if (result.rowCount === 0) {
    throw createServiceError("Appointment is not valid for this patient and dentist.", 404, "APPOINTMENT_NOT_ACCESSIBLE");
  }

  return result.rows[0];
};

const CLINICAL_RECORD_COLUMNS = `
  cr.id,
  cr.chain_id,
  cr.patient_id,
  cr.appointment_id,
  cr.supersedes_record_id,
  cr.status,
  cr.diagnosis,
  cr.observations,
  cr.clinical_notes,
  cr.amendment_reason,
  cr.finalized_at,
  cr.voided_at,
  cr.void_reason,
  cr.created_at,
  cr.updated_at,
  json_build_object(
    'id', p.id,
    'first_name', p.first_name,
    'last_name', p.last_name
  ) AS patient,
  json_build_object(
    'id', d.id,
    'first_name', d.first_name,
    'last_name', d.last_name,
    'specialty', d.specialty
  ) AS dentist,
  CASE
    WHEN a.id IS NULL THEN NULL
    ELSE json_build_object(
      'id', a.id,
      'start_time', a.start_time,
      'end_time', a.end_time,
      'status', a.status
    )
  END AS appointment
`;

const hydrateClinicalRecords = async (db, records, dentistId) => {
  if (records.length === 0) return [];

  const recordIds = records.map((record) => record.id);
  const treatmentsResult = await db.query(
    `SELECT
       crt.clinical_record_id,
       crt.id,
       crt.treatment_id,
       crt.treatment_name_snapshot,
       crt.treatment_description_snapshot,
       crt.performed_at,
       crt.quantity,
       crt.notes,
       crt.outcome,
       crt.created_at
     FROM clinical_record_treatments crt
     JOIN clinical_records cr
       ON cr.id = crt.clinical_record_id
      AND cr.dentist_id = $2
     WHERE crt.clinical_record_id = ANY($1::BIGINT[])
     ORDER BY crt.performed_at DESC, crt.id DESC`,
    [recordIds, dentistId],
  );

  const treatmentsByRecord = new Map();
  for (const treatment of treatmentsResult.rows) {
    const current = treatmentsByRecord.get(treatment.clinical_record_id) || [];
    current.push(treatment);
    treatmentsByRecord.set(treatment.clinical_record_id, current);
  }

  return records.map((record) => ({
    ...record,
    performed_treatments: treatmentsByRecord.get(record.id) || [],
  }));
};

/**
 * Load one record only when it belongs to the authenticated dentist. A
 * missing or cross-dentist record returns null, avoiding record disclosure.
 */
export const getClinicalRecordByIdScoped = async (db, recordId, dentistId) => {
  const normalizedRecordId = normalizePositiveInteger(recordId, "Clinical-record ID");
  const normalizedDentistId = normalizePositiveInteger(dentistId, "Dentist ID");
  const result = await db.query(
    `SELECT ${CLINICAL_RECORD_COLUMNS}
     FROM clinical_records cr
     JOIN patients p ON p.id = cr.patient_id
     JOIN dentists d ON d.id = cr.dentist_id
     LEFT JOIN appointments a ON a.id = cr.appointment_id
     WHERE cr.id = $1
       AND cr.dentist_id = $2`,
    [normalizedRecordId, normalizedDentistId],
  );

  return (await hydrateClinicalRecords(db, result.rows, normalizedDentistId))[0] || null;
};

/**
 * Load a patient's complete clinical history within the authenticated
 * dentist's scope, including standalone and appointment-linked records.
 */
export const getPatientClinicalRecordsScoped = async (db, patientId, dentistId) => {
  const normalizedPatientId = normalizePositiveInteger(patientId, "Patient ID");
  const normalizedDentistId = normalizePositiveInteger(dentistId, "Dentist ID");
  const result = await db.query(
    `SELECT ${CLINICAL_RECORD_COLUMNS}
     FROM clinical_records cr
     JOIN patients p ON p.id = cr.patient_id
     JOIN dentists d ON d.id = cr.dentist_id
     LEFT JOIN appointments a ON a.id = cr.appointment_id
     WHERE cr.patient_id = $1
       AND cr.dentist_id = $2
     ORDER BY cr.created_at ASC, cr.id ASC`,
    [normalizedPatientId, normalizedDentistId],
  );

  return hydrateClinicalRecords(db, result.rows, normalizedDentistId);
};

/**
 * Resolve and load a patient's clinical history for the authenticated dentist.
 * Patient access is checked before the clinical-record query so an inaccessible
 * patient cannot be represented as an empty history.
 */
export const getPatientClinicalRecords = async (user, patientId) => {
  const dentist = await resolveAuthenticatedDentist(pool, user);
  const normalizedPatientId = normalizePositiveInteger(patientId, "Patient ID");

  await assertPatientAccess(pool, normalizedPatientId, dentist.id);
  return getPatientClinicalRecordsScoped(pool, normalizedPatientId, dentist.id);
};

/**
 * Resolve and load one clinical record for the authenticated dentist. The
 * scoped query treats missing and cross-dentist records identically.
 */
export const getClinicalRecordById = async (user, recordId) => {
  const dentist = await resolveAuthenticatedDentist(pool, user);
  const normalizedRecordId = normalizePositiveInteger(recordId, "Clinical-record ID");

  return getClinicalRecordByIdScoped(pool, normalizedRecordId, dentist.id);
};

const findClinicalRecordByIdempotencyKey = async (client, dentistId, idempotencyKey) => {
  const result = await client.query(
    `SELECT id, request_hash
     FROM clinical_records
     WHERE dentist_id = $1
       AND idempotency_key = $2
     FOR SHARE`,
    [dentistId, idempotencyKey],
  );

  return result.rows[0] || null;
};

const getIdempotentClinicalRecord = async ({
  client,
  dentistId,
  patientId,
  idempotencyKey,
  requestHash,
}) => {
  const existing = await findClinicalRecordByIdempotencyKey(
    client,
    dentistId,
    idempotencyKey,
  );

  if (!existing) return null;

  assertMatchingRequestHash(existing.request_hash, requestHash);

  const record = await getClinicalRecordByIdScoped(client, existing.id, dentistId);
  if (!record || record.patient_id !== patientId) {
    throw createServiceError(
      "The idempotency key does not match the requested resource scope.",
      409,
      "IDEMPOTENCY_RESOURCE_SCOPE_CONFLICT",
    );
  }

  return record;
};

const getPerformedTreatmentByIdScoped = async (db, treatmentId, dentistId) => {
  const result = await db.query(
    `SELECT
       crt.id,
       crt.clinical_record_id,
       crt.treatment_id,
       crt.treatment_name_snapshot,
       crt.treatment_description_snapshot,
       crt.performed_at,
       crt.quantity,
       crt.notes,
       crt.outcome,
       crt.created_at
     FROM clinical_record_treatments crt
     JOIN clinical_records cr
       ON cr.id = crt.clinical_record_id
      AND cr.dentist_id = $2
     WHERE crt.id = $1`,
    [treatmentId, dentistId],
  );

  return result.rows[0] || null;
};

const findIdempotentPerformedTreatment = async (
  client,
  clinicalRecordId,
  dentistId,
  idempotencyKey,
) => {
  const existing = await client.query(
    `SELECT
       crt.id,
       crt.request_hash,
       crt.treatment_id,
       crt.treatment_name_snapshot,
       crt.treatment_description_snapshot
     FROM clinical_record_treatments crt
     JOIN clinical_records cr
       ON cr.id = crt.clinical_record_id
      AND cr.dentist_id = $2
     WHERE crt.clinical_record_id = $1
       AND crt.idempotency_key = $3
     FOR SHARE`,
    [clinicalRecordId, dentistId, idempotencyKey],
  );

  if (existing.rowCount === 0) return null;

  return existing.rows[0];
};

const getTreatmentCatalogEntry = async (client, treatmentId) => {
  const result = await client.query(
    `SELECT id, name, description
     FROM treatments
     WHERE id = $1
       AND is_active = TRUE`,
    [treatmentId],
  );

  if (result.rowCount === 0) {
    throw createServiceError(
      "Treatment was not found or is inactive.",
      400,
      "TREATMENT_NOT_AVAILABLE",
    );
  }

  return result.rows[0];
};

/**
 * Add one immutable performed treatment to an owned DRAFT clinical record.
 */
export const addPerformedTreatment = async (
  user,
  clinicalRecordId,
  input,
  rawIdempotencyKey,
) => {
  const normalizedRecordId = normalizePositiveInteger(
    clinicalRecordId,
    "Clinical-record ID",
  );
  let idempotencyKey;

  try {
    idempotencyKey = validateIdempotencyKey(rawIdempotencyKey);
  } catch (error) {
    error.statusCode = 400;
    error.code = "INVALID_IDEMPOTENCY_KEY";
    throw error;
  }

  const normalizedTreatment = normalizePerformedTreatmentInput(input);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await withClinicalTransaction(async (client) => {
        const dentist = await resolveAuthenticatedDentist(client, user);
        const parent = await client.query(
          `SELECT id, patient_id, dentist_id, status
           FROM clinical_records
           WHERE id = $1
             AND dentist_id = $2
           FOR UPDATE`,
          [normalizedRecordId, dentist.id],
        );

        if (parent.rowCount === 0) {
          throw createServiceError(
            "Clinical record not found.",
            404,
            "CLINICAL_RECORD_NOT_FOUND",
          );
        }

        const normalizedRequest = {
          clinical_record_id: normalizedRecordId,
          ...normalizedTreatment,
        };

        const existingTreatment = await findIdempotentPerformedTreatment(
          client,
          normalizedRecordId,
          dentist.id,
          idempotencyKey,
        );

        if (existingTreatment) {
          const existingRequest = {
            ...normalizedRequest,
            treatment_name_snapshot: existingTreatment.treatment_name_snapshot,
            treatment_description_snapshot: existingTreatment.treatment_description_snapshot,
          };
          const existingRequestHash = hashRequest({
            operation: "clinical-record-treatment.create",
            context: {
              dentistId: dentist.id,
              clinicalRecordId: normalizedRecordId,
            },
            payload: existingRequest,
          });

          assertMatchingRequestHash(
            existingTreatment.request_hash,
            existingRequestHash,
          );

          const treatment = await getPerformedTreatmentByIdScoped(
            client,
            existingTreatment.id,
            dentist.id,
          );

          return { treatment, replayed: true };
        }

        if (parent.rows[0].status !== "DRAFT") {
          throw createServiceError(
            "Performed treatments can only be added to draft clinical records.",
            409,
            "CLINICAL_RECORD_STATE_CONFLICT",
          );
        }

        const catalogTreatment = await getTreatmentCatalogEntry(
          client,
          normalizedTreatment.treatment_id,
        );

        normalizedRequest.treatment_name_snapshot = catalogTreatment.name;
        normalizedRequest.treatment_description_snapshot = catalogTreatment.description;
        const requestHash = hashRequest({
          operation: "clinical-record-treatment.create",
          context: {
            dentistId: dentist.id,
            clinicalRecordId: normalizedRecordId,
          },
          payload: normalizedRequest,
        });

        const columns = [
          "clinical_record_id",
          "treatment_id",
          "treatment_name_snapshot",
          "treatment_description_snapshot",
          "quantity",
          "notes",
          "outcome",
          "idempotency_key",
          "request_hash",
        ];
        const values = [
          normalizedRecordId,
          normalizedTreatment.treatment_id,
          normalizedRequest.treatment_name_snapshot,
          normalizedRequest.treatment_description_snapshot,
          normalizedTreatment.quantity,
          normalizedTreatment.notes,
          normalizedTreatment.outcome,
          idempotencyKey,
          requestHash,
        ];

        if (normalizedTreatment.performed_at !== null) {
          columns.splice(4, 0, "performed_at");
          values.splice(4, 0, normalizedTreatment.performed_at);
        }

        const placeholders = values.map((_, index) => `$${index + 1}`).join(", ");
        const inserted = await client.query(
          `INSERT INTO clinical_record_treatments (${columns.join(", ")})
           VALUES (${placeholders})
           RETURNING id`,
          values,
        );

        const treatment = await getPerformedTreatmentByIdScoped(
          client,
          inserted.rows[0].id,
          dentist.id,
        );

        return { treatment, replayed: false };
      });
    } catch (error) {
      if (
        attempt === 0 &&
        isConstraintError(error, "unique_idempotent_treatment_create")
      ) {
        continue;
      }

      throw mapClinicalDatabaseError(error, "treatment");
    }
  }

  throw createServiceError(
    "The performed-treatment request could not be completed safely.",
    409,
    "PERFORMED_TREATMENT_CREATE_CONFLICT",
  );
};

const findCorrectionSource = async (client, recordId, dentistId) => {
  const result = await client.query(
    `SELECT
       id,
       patient_id,
       dentist_id,
       appointment_id,
       chain_id,
       status
     FROM clinical_records
     WHERE id = $1
       AND dentist_id = $2`,
    [recordId, dentistId],
  );

  return result.rows[0] || null;
};

const lockCorrectionSource = async (client, recordId, dentistId) => {
  const result = await client.query(
    `SELECT
       id,
       patient_id,
       dentist_id,
       appointment_id,
       chain_id,
       status
     FROM clinical_records
     WHERE id = $1
       AND dentist_id = $2
     FOR UPDATE`,
    [recordId, dentistId],
  );

  return result.rows[0] || null;
};

const lockCorrectionChainRoot = async (client, chainId, dentistId) => {
  const result = await client.query(
    `SELECT id
     FROM clinical_records
     WHERE chain_id = $1
       AND dentist_id = $2
       AND supersedes_record_id IS NULL
     FOR UPDATE`,
    [chainId, dentistId],
  );

  if (result.rowCount === 0) {
    throw createServiceError(
      "Clinical-record amendment chain was not found.",
      409,
      "CLINICAL_RECORD_CHAIN_CONFLICT",
    );
  }
};

const getLatestFinalizedDescendant = async (client, source, dentistId) => {
  const result = await client.query(
    `WITH RECURSIVE descendants AS (
       SELECT
         cr.id,
         cr.status,
         cr.supersedes_record_id,
         0 AS depth
       FROM clinical_records cr
       WHERE cr.id = $1
         AND cr.dentist_id = $2

       UNION ALL

       SELECT
         child.id,
         child.status,
         child.supersedes_record_id,
         descendants.depth + 1
       FROM clinical_records child
       JOIN descendants
         ON child.supersedes_record_id = descendants.id
       WHERE child.dentist_id = $2
         AND child.chain_id = $3
     )
     SELECT id, status, depth
     FROM descendants
     WHERE status = 'FINALIZED'
     ORDER BY depth DESC
     LIMIT 1`,
    [source.id, dentistId, source.chain_id],
  );

  return result.rows[0] || null;
};

const findActiveCorrectionDraft = async (client, chainId, dentistId) => {
  const result = await client.query(
    `SELECT id
     FROM clinical_records
     WHERE chain_id = $1
       AND dentist_id = $2
       AND status = 'DRAFT'
     LIMIT 1
     FOR UPDATE`,
    [chainId, dentistId],
  );

  return result.rows[0] || null;
};

/**
 * Create a linear correction draft from the latest finalized record.
 */
export const createClinicalRecordCorrection = async (
  user,
  sourceRecordId,
  input,
  rawIdempotencyKey,
) => {
  const normalizedSourceRecordId = normalizePositiveInteger(
    sourceRecordId,
    "Clinical-record ID",
  );
  let idempotencyKey;

  try {
    idempotencyKey = validateIdempotencyKey(rawIdempotencyKey);
  } catch (error) {
    error.statusCode = 400;
    error.code = "INVALID_IDEMPOTENCY_KEY";
    throw error;
  }

  const normalizedCorrectionInput = normalizeCorrectionInput(input);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await withClinicalTransaction(
        async (client) => {
          const dentist = await resolveAuthenticatedDentist(client, user);
          let source = await findCorrectionSource(
            client,
            normalizedSourceRecordId,
            dentist.id,
          );

          if (!source) {
            throw createServiceError(
              "Clinical record not found.",
              404,
              "CLINICAL_RECORD_NOT_FOUND",
            );
          }

          await lockCorrectionChainRoot(client, source.chain_id, dentist.id);
          source = await lockCorrectionSource(
            client,
            normalizedSourceRecordId,
            dentist.id,
          );

          if (!source) {
            throw createServiceError(
              "Clinical record not found.",
              404,
              "CLINICAL_RECORD_NOT_FOUND",
            );
          }

          const normalizedRequest = {
            source_record_id: normalizedSourceRecordId,
            patient_id: source.patient_id,
            appointment_id: source.appointment_id,
            chain_id: source.chain_id,
            ...normalizedCorrectionInput,
          };
          const requestHash = hashRequest({
            operation: "clinical-record-correction.create",
            context: {
              dentistId: dentist.id,
              sourceRecordId: normalizedSourceRecordId,
              chainId: source.chain_id,
            },
            payload: normalizedRequest,
          });

          const existingCorrection = await getIdempotentClinicalRecord({
            client,
            dentistId: dentist.id,
            patientId: source.patient_id,
            idempotencyKey,
            requestHash,
          });

          if (existingCorrection) {
            return { record: existingCorrection, replayed: true };
          }

          if (source.status !== "FINALIZED") {
            throw createServiceError(
              "Corrections can only target finalized clinical records.",
              409,
              "CLINICAL_RECORD_STATE_CONFLICT",
            );
          }

          const latestFinalized = await getLatestFinalizedDescendant(
            client,
            source,
            dentist.id,
          );

          if (!latestFinalized || latestFinalized.id !== source.id) {
            throw createServiceError(
              "The selected clinical record is not the latest finalized record in its chain.",
              409,
              "CLINICAL_RECORD_OUTDATED",
            );
          }

          const activeDraft = await findActiveCorrectionDraft(
            client,
            source.chain_id,
            dentist.id,
          );

          if (activeDraft) {
            throw createServiceError(
              "An active correction draft already exists for this chain.",
              409,
              "CLINICAL_RECORD_ACTIVE_DRAFT_EXISTS",
            );
          }

          const inserted = await client.query(
            `INSERT INTO clinical_records (
               chain_id,
               patient_id,
               dentist_id,
               appointment_id,
               supersedes_record_id,
               status,
               diagnosis,
               observations,
               clinical_notes,
               amendment_reason,
               idempotency_key,
               request_hash
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
             RETURNING id`,
            [
              source.chain_id,
              source.patient_id,
              dentist.id,
              source.appointment_id,
              source.id,
              normalizedCorrectionInput.status,
              normalizedCorrectionInput.diagnosis,
              normalizedCorrectionInput.observations,
              normalizedCorrectionInput.clinical_notes,
              normalizedCorrectionInput.amendment_reason,
              idempotencyKey,
              requestHash,
            ],
          );

          const record = await getClinicalRecordByIdScoped(
            client,
            inserted.rows[0].id,
            dentist.id,
          );

          return { record, replayed: false };
        },
        { serializable: true },
      );
    } catch (error) {
      if (["40001", "40P01"].includes(error.code) && attempt < 2) continue;

      if (["40001", "40P01"].includes(error.code)) {
        throw createServiceError(
          "The correction could not be completed safely. Please retry.",
          503,
          "CLINICAL_RECORD_SERIALIZATION_RETRY_EXHAUSTED",
        );
      }

      if (
        attempt < 2 &&
        isConstraintError(error, "unique_idempotent_clinical_create")
      ) {
        continue;
      }

      throw mapClinicalDatabaseError(error, "correction");
    }
  }

  throw createServiceError(
    "The correction could not be completed safely. Please retry.",
    503,
    "CLINICAL_RECORD_CORRECTION_RETRY_EXHAUSTED",
  );
};

/**
 * Create a DRAFT clinical record. The normalized DTO is created once and the
 * same values are used for hashing and insertion.
 */
export const createClinicalRecordDraft = async (
  user,
  patientId,
  input,
  rawIdempotencyKey,
) => {
  const normalizedPatientId = normalizePositiveInteger(patientId, "Patient ID");
  let idempotencyKey;

  try {
    idempotencyKey = validateIdempotencyKey(rawIdempotencyKey);
  } catch (error) {
    error.statusCode = 400;
    error.code = "INVALID_IDEMPOTENCY_KEY";
    throw error;
  }

  const normalizedInput = normalizeClinicalRecordInput(input);
  const normalizedRequest = {
    patient_id: normalizedPatientId,
    ...normalizedInput,
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await withClinicalTransaction(async (client) => {
        const dentist = await resolveAuthenticatedDentist(client, user);

        await assertPatientAccess(client, normalizedPatientId, dentist.id);
        await assertAppointmentAccess(
          client,
          normalizedRequest.appointment_id,
          normalizedPatientId,
          dentist.id,
        );

        const requestHash = hashRequest({
          operation: "clinical-record.create",
          context: {
            dentistId: dentist.id,
            patientId: normalizedPatientId,
            appointmentId: normalizedRequest.appointment_id,
          },
          payload: normalizedRequest,
        });

        const existingRecord = await getIdempotentClinicalRecord({
          client,
          dentistId: dentist.id,
          patientId: normalizedPatientId,
          idempotencyKey,
          requestHash,
        });

        if (existingRecord) {
          return { record: existingRecord, replayed: true };
        }

        const insertResult = await client.query(
          `INSERT INTO clinical_records (
             chain_id,
             patient_id,
             dentist_id,
             appointment_id,
             status,
             diagnosis,
             observations,
             clinical_notes,
             idempotency_key,
             request_hash
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           RETURNING id`,
          [
            randomUUID(),
            normalizedRequest.patient_id,
            dentist.id,
            normalizedRequest.appointment_id,
            normalizedRequest.status,
            normalizedRequest.diagnosis,
            normalizedRequest.observations,
            normalizedRequest.clinical_notes,
            idempotencyKey,
            requestHash,
          ],
        );

        const record = await getClinicalRecordByIdScoped(
          client,
          insertResult.rows[0].id,
          dentist.id,
        );

        return { record, replayed: false };
      });
    } catch (error) {
      if (
        attempt === 0 &&
        isConstraintError(error, "unique_idempotent_clinical_create")
      ) {
        continue;
      }

      throw mapClinicalDatabaseError(error, "create");
    }
  }

  throw createServiceError(
    "The clinical-record request could not be completed safely.",
    409,
    "CLINICAL_RECORD_CREATE_CONFLICT",
  );
};

/**
 * Update only the clinical content of an owned DRAFT record.
 */
export const updateDraftClinicalRecord = async (user, recordId, input) => {
  const normalizedRecordId = normalizePositiveInteger(recordId, "Clinical-record ID");
  const normalizedInput = normalizeClinicalRecordPatchInput(input);

  try {
    return await withClinicalTransaction(async (client) => {
      const dentist = await resolveAuthenticatedDentist(client, user);
      const existing = await client.query(
        `SELECT id, status
         FROM clinical_records
         WHERE id = $1
           AND dentist_id = $2
         FOR UPDATE`,
        [normalizedRecordId, dentist.id],
      );

      if (existing.rowCount === 0) {
        throw createServiceError("Clinical record not found.", 404, "CLINICAL_RECORD_NOT_FOUND");
      }

      if (existing.rows[0].status !== "DRAFT") {
        throw createServiceError(
          "Only draft clinical records can be updated.",
          409,
          "CLINICAL_RECORD_STATE_CONFLICT",
        );
      }

      const fields = Object.entries(normalizedInput);
      const values = fields.map(([, value]) => value);
      const setClause = fields
        .map(([field], index) => `${field} = $${index + 1}`)
        .join(", ");
      const recordIdParameter = values.length + 1;
      const dentistIdParameter = values.length + 2;

      await client.query(
        `UPDATE clinical_records
         SET ${setClause}
         WHERE id = $${recordIdParameter}
           AND dentist_id = $${dentistIdParameter}`,
        [...values, normalizedRecordId, dentist.id],
      );

      return getClinicalRecordByIdScoped(client, normalizedRecordId, dentist.id);
    });
  } catch (error) {
    throw mapClinicalDatabaseError(error, "update");
  }
};

/**
 * Finalize an owned DRAFT record. Repeated finalization of an already
 * finalized record is an idempotent read-like success.
 */
export const finalizeClinicalRecord = async (user, recordId) => {
  const normalizedRecordId = normalizePositiveInteger(recordId, "Clinical-record ID");

  try {
    return await withClinicalTransaction(async (client) => {
      const dentist = await resolveAuthenticatedDentist(client, user);
      const existing = await client.query(
        `SELECT id, status, diagnosis, observations, clinical_notes
         FROM clinical_records
         WHERE id = $1
           AND dentist_id = $2
         FOR UPDATE`,
        [normalizedRecordId, dentist.id],
      );

      if (existing.rowCount === 0) {
        throw createServiceError("Clinical record not found.", 404, "CLINICAL_RECORD_NOT_FOUND");
      }

      const record = existing.rows[0];
      if (record.status === "FINALIZED") {
        return getClinicalRecordByIdScoped(client, normalizedRecordId, dentist.id);
      }

      if (record.status === "VOIDED") {
        throw createServiceError(
          "Voided clinical records cannot be finalized.",
          409,
          "CLINICAL_RECORD_STATE_CONFLICT",
        );
      }

      if (!hasMeaningfulClinicalContent(record)) {
        throw createServiceError(
          "Meaningful clinical content is required before finalization.",
          422,
          "CLINICAL_RECORD_FINALIZATION_INVALID",
        );
      }

      await client.query(
        `UPDATE clinical_records
         SET status = 'FINALIZED',
             finalized_at = CURRENT_TIMESTAMP,
             finalized_by_dentist_id = $1
         WHERE id = $2
           AND dentist_id = $1
           AND status = 'DRAFT'`,
        [dentist.id, normalizedRecordId],
      );

      return getClinicalRecordByIdScoped(client, normalizedRecordId, dentist.id);
    });
  } catch (error) {
    throw mapClinicalDatabaseError(error, "finalize");
  }
};

/**
 * Void an owned DRAFT clinical record while preserving its immutable history.
 */
export const voidClinicalRecord = async (user, recordId, input) => {
  const normalizedRecordId = normalizePositiveInteger(recordId, "Clinical-record ID");
  const normalizedInput = normalizeVoidInput(input);

  try {
    return await withClinicalTransaction(async (client) => {
      const dentist = await resolveAuthenticatedDentist(client, user);
      const existing = await client.query(
        `SELECT id, status
         FROM clinical_records
         WHERE id = $1
           AND dentist_id = $2
         FOR UPDATE`,
        [normalizedRecordId, dentist.id],
      );

      if (existing.rowCount === 0) {
        throw createServiceError(
          "Clinical record not found.",
          404,
          "CLINICAL_RECORD_NOT_FOUND",
        );
      }

      if (existing.rows[0].status === "FINALIZED") {
        throw createServiceError(
          "Finalized clinical records cannot be voided.",
          409,
          "CLINICAL_RECORD_STATE_CONFLICT",
        );
      }

      if (existing.rows[0].status === "VOIDED") {
        throw createServiceError(
          "Voided clinical records cannot be voided again.",
          409,
          "CLINICAL_RECORD_STATE_CONFLICT",
        );
      }

      await client.query(
        `UPDATE clinical_records
         SET status = 'VOIDED',
             voided_at = CURRENT_TIMESTAMP,
             voided_by_dentist_id = $1,
             void_reason = $2
         WHERE id = $3
           AND dentist_id = $1
           AND status = 'DRAFT'`,
        [dentist.id, normalizedInput.void_reason, normalizedRecordId],
      );

      return getClinicalRecordByIdScoped(client, normalizedRecordId, dentist.id);
    });
  } catch (error) {
    throw mapClinicalDatabaseError(error, "void");
  }
};

/**
 * Execute a future clinical operation inside a dedicated transaction. This
 * helper does not retry serialization failures; correction-specific retry
 * logic belongs to the later correction operation.
 */
export const withClinicalTransaction = async (callback, { serializable = false } = {}) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    if (serializable) {
      await client.query("SET TRANSACTION ISOLATION LEVEL SERIALIZABLE");
    }

    const result = await callback(client);
    await client.query("COMMIT");
    transactionStarted = false;
    return result;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Clinical-record transaction rollback failed:", rollbackError);
      }
    }

    throw error;
  } finally {
    client.release();
  }
};
