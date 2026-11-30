import {
  countDentistAppointments,
  createDentist,
  deleteDentistRecord,
  findDentistByEmail,
  getAllDentists,
  getDentistById,
  getDentistForDeletion,
  updateDentist,
  updateDentistStatus,
} from "../services/dentistService.js";
import {
  createKeycloakDentistUser,
  deleteKeycloakUser,
  sendDentistRequiredActionsEmail,
} from "../services/keycloakAdminService.js";
import { randomUUID } from "node:crypto";

const parseId = (value) => {
  const id = Number(value);

  if (!Number.isInteger(id) || id <= 0) {
    const error = new Error("Invalid dentist ID.");
    error.statusCode = 400;
    throw error;
  }

  return id;
};

const normalizeString = (value, field, required = false) => {
  if (value === undefined || value === null) {
    if (required) throw new Error(`${field} is required.`);
    return null;
  }

  if (typeof value !== "string") {
    throw new Error(`${field} must be text.`);
  }

  const normalized = value.trim();
  if (required && !normalized) throw new Error(`${field} is required.`);
  return normalized || null;
};

const validateEmail = (email) => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Invalid email address.");
  }
};

const validateCreatePayload = (body) => {
  const first_name = normalizeString(body.first_name, "First name", true);
  const last_name = normalizeString(body.last_name, "Last name", true);
  const email = normalizeString(body.email, "Email", true);
  const phone = normalizeString(body.phone, "Phone");
  const specialty = normalizeString(body.specialty, "Specialization");

  validateEmail(email);

  return { first_name, last_name, email, phone, specialty };
};

const validateUpdatePayload = (body) => {
  const first_name = normalizeString(body.first_name, "First name", true);
  const last_name = normalizeString(body.last_name, "Last name", true);
  const email = normalizeString(body.email, "Email", true);
  const phone = normalizeString(body.phone, "Phone");
  const specialty = normalizeString(body.specialty, "Specialization");

  validateEmail(email);

  return { first_name, last_name, email, phone, specialty };
};

const sendError = (res, error) => {
  console.error(error);

  if (error.code === "23505") {
    return res.status(409).json({
      message: "A dentist with this email or Keycloak user ID already exists.",
    });
  }

  const status = error.statusCode || (
    error.message.includes("required") ||
    error.message.includes("Invalid") ||
    error.message.includes("must be")
      ? 400
      : 500
  );

  return res.status(status).json({
    message: error.message || "Internal server error.",
  });
};

export const getDentists = async (req, res) => {
  try {
    const dentists = await getAllDentists(req.user);

    return res.status(200).json({
      message: "Dentists retrieved successfully.",
      count: dentists.length,
      dentists,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getDentist = async (req, res) => {
  try {
    const dentist = await getDentistById(parseId(req.params.id), req.user);

    if (!dentist) {
      return res.status(404).json({ message: "Dentist not found." });
    }

    return res.status(200).json({
      message: "Dentist retrieved successfully.",
      dentist,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createDentistController = async (req, res) => {
  let keycloakUserId = null;
  let correlationId = null;

  try {
    const dentistData = validateCreatePayload(req.body);
    const existingDentist = await findDentistByEmail(dentistData.email);

    if (existingDentist) {
      return res.status(409).json({ message: "A dentist with this email already exists." });
    }

    const keycloakUser = await createKeycloakDentistUser(dentistData);
    keycloakUserId = keycloakUser.userId;
    correlationId = keycloakUser.correlationId;

    let dentist;
    try {
      dentist = await createDentist({ ...dentistData, keycloak_id: keycloakUserId });
    } catch (databaseError) {
      try {
        await deleteKeycloakUser(keycloakUserId, correlationId);
      } catch (cleanupError) {
        const compensationError = new Error(
          `${databaseError.message} Keycloak cleanup failed; manual recovery is required.`
        );
        compensationError.code = "KEYCLOAK_COMPENSATION_FAILED";
        compensationError.statusCode = 502;
        compensationError.cause = cleanupError;
        compensationError.correlationId = correlationId;
        compensationError.keycloakUserId = keycloakUserId;
        throw compensationError;
      }

      databaseError.correlationId = correlationId;
      databaseError.keycloakUserId = keycloakUserId;
      throw databaseError;
    }

    const createdDentist = await getDentistById(dentist.id, {
      realm_access: { roles: ["ADMIN"] },
    });

    let invitationSent = true;
    try {
      await sendDentistRequiredActionsEmail(keycloakUserId);
    } catch (invitationError) {
      invitationSent = false;
      console.error("Dentist created, but the Keycloak invitation email failed.", {
        correlationId,
        keycloakUserId,
        error: invitationError.message,
      });
    }

    return res.status(201).json({
      message: invitationSent
        ? "Dentist created successfully. An email verification and password setup invitation was sent."
        : "Dentist created successfully, but the invitation email could not be sent.",
      dentist: createdDentist,
      invitationSent,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateDentistController = async (req, res) => {
  try {
    const dentistId = parseId(req.params.id);
    const dentist = await updateDentist(dentistId, validateUpdatePayload(req.body));

    if (!dentist) {
      return res.status(404).json({ message: "Dentist not found." });
    }

    const updatedDentist = await getDentistById(dentistId, {
      realm_access: { roles: ["ADMIN"] },
    });

    return res.status(200).json({
      message: "Dentist updated successfully.",
      dentist: updatedDentist,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateDentistStatusController = async (req, res) => {
  try {
    const dentistId = parseId(req.params.id);

    if (typeof req.body.is_active !== "boolean") {
      return res.status(400).json({ message: "is_active must be a boolean." });
    }

    const dentist = await updateDentistStatus(dentistId, req.body.is_active);

    if (!dentist) {
      return res.status(404).json({ message: "Dentist not found." });
    }

    const updatedDentist = await getDentistById(dentistId, {
      realm_access: { roles: ["ADMIN"] },
    });

    return res.status(200).json({
      message: `Dentist ${req.body.is_active ? "activated" : "deactivated"} successfully.`,
      dentist: updatedDentist,
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const deleteDentistController = async (req, res) => {
  const correlationId = randomUUID();
  let dentist = null;

  try {
    const dentistId = parseId(req.params.id);
    dentist = await getDentistForDeletion(dentistId);

    if (!dentist) {
      return res.status(404).json({ message: "Dentist not found." });
    }

    const appointmentCount = await countDentistAppointments(dentistId);
    if (appointmentCount > 0) {
      return res.status(409).json({
        message: `Dentist cannot be deleted because ${appointmentCount} appointment${appointmentCount === 1 ? " is" : "s are"} still associated with this record. Deactivate the dentist instead.`,
        appointmentCount,
      });
    }

    await deleteKeycloakUser(dentist.keycloak_id, correlationId);

    try {
      const deletedDentist = await deleteDentistRecord(dentistId);
      if (!deletedDentist) {
        const error = new Error("The dentist record disappeared before PostgreSQL deletion completed.");
        error.code = "DENTIST_RECORD_DELETE_NOT_CONFIRMED";
        throw error;
      }
    } catch (databaseError) {
      console.error("CRITICAL: PostgreSQL dentist deletion failed after Keycloak deletion.", {
        correlationId,
        dentistId,
        keycloakUserId: dentist.keycloak_id,
        error: databaseError.message,
      });

      const compensationError = new Error(
        "Keycloak account was deleted, but the PostgreSQL dentist record could not be deleted. Manual recovery is required."
      );
      compensationError.code = "DENTIST_DELETE_COMPENSATION_REQUIRED";
      compensationError.statusCode = 502;
      compensationError.correlationId = correlationId;
      throw compensationError;
    }

    return res.status(200).json({
      message: "Dentist and associated Keycloak account deleted successfully.",
    });
  } catch (error) {
    if (error.code === "DENTIST_DELETE_COMPENSATION_REQUIRED") {
      console.error("Dentist deletion requires manual recovery.", {
        correlationId,
        dentistId: dentist?.id,
        keycloakUserId: dentist?.keycloak_id,
      });
    }

    return sendError(res, error);
  }
};
