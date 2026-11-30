import {
  APPOINTMENT_STATUSES,
  createAppointment,
  deleteAppointment,
  getActiveDentists,
  getActiveTreatments,
  getAllAppointments,
  getAppointmentById,
  updateAppointment,
  updateAppointmentStatus,
} from "../services/appointmentService.js";

const parseId = (value, label) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new Error(`Invalid ${label}.`);
  return id;
};

const normalizeTreatmentIds = (body) => {
  const source = body.treatment_ids ?? body.treatments ?? [];
  if (!Array.isArray(source)) throw new Error("Treatment IDs must be an array.");

  const ids = source.map((value) => Number(typeof value === "object" ? value.id ?? value.treatment_id : value));
  if (ids.some((id) => !Number.isInteger(id) || id <= 0) || new Set(ids).size !== ids.length) {
    throw new Error("Treatment IDs must contain unique positive integers.");
  }
  return ids;
};

const validatePayload = (body, { isUpdate = false } = {}) => {
  const patient_id = parseId(body.patient_id, "patient ID");
  const dentist_id = parseId(body.dentist_id, "dentist ID");
  const start = new Date(body.start_time);
  const duration = Number(body.duration_minutes);

  if (!body.start_time || Number.isNaN(start.getTime())) throw new Error("A valid appointment start time is required.");
  if (!Number.isInteger(duration) || duration <= 0 || duration > 1440) throw new Error("Duration must be a positive number of minutes no greater than 1440.");
  if (!isUpdate && start <= new Date()) throw new Error("New appointments must be scheduled in the future.");

  const status = body.status || "SCHEDULED";
  if (!APPOINTMENT_STATUSES.includes(status)) throw new Error("Invalid appointment status.");

  const treatment_ids = normalizeTreatmentIds(body);
  const end = new Date(start.getTime() + duration * 60 * 1000);

  return {
    patient_id,
    dentist_id,
    start_time: start.toISOString(),
    end_time: end.toISOString(),
    status,
    reason: body.reason,
    notes: body.notes,
    treatment_ids,
  };
};

const sendError = (res, error, fallback = "Internal server error.") => {
  console.error(error);
  const status = error.statusCode || (error.message.startsWith("Invalid") || error.message.includes("required") || error.message.includes("must") ? 400 : 500);
  return res.status(status).json({ message: error.message || fallback });
};

export const getAppointments = async (req, res) => {
  try {
    const appointments = await getAllAppointments(req.user);
    return res.status(200).json({ message: "Appointments retrieved successfully.", count: appointments.length, appointments });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAppointment = async (req, res) => {
  try {
    const appointment = await getAppointmentById(parseId(req.params.id, "appointment ID"), req.user);
    if (!appointment) return res.status(404).json({ message: "Appointment not found." });
    return res.status(200).json({ message: "Appointment retrieved successfully.", appointment });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAppointmentOptions = async (_req, res) => {
  try {
    const [dentists, treatments] = await Promise.all([getActiveDentists(), getActiveTreatments()]);
    return res.status(200).json({ dentists, treatments });
  } catch (error) {
    return sendError(res, error);
  }
};

export const createAppointmentController = async (req, res) => {
  try {
    const appointment = await createAppointment(validatePayload(req.body));
    return res.status(201).json({ message: "Appointment created successfully.", appointment });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateAppointmentController = async (req, res) => {
  try {
    const appointment = await updateAppointment(parseId(req.params.id, "appointment ID"), validatePayload(req.body, { isUpdate: true }));
    if (!appointment) return res.status(404).json({ message: "Appointment not found." });
    return res.status(200).json({ message: "Appointment updated successfully.", appointment });
  } catch (error) {
    return sendError(res, error);
  }
};

export const updateAppointmentStatusController = async (req, res) => {
  try {
    const status = req.body.status;
    if (!APPOINTMENT_STATUSES.includes(status)) return res.status(400).json({ message: "Invalid appointment status." });

    const appointment = await updateAppointmentStatus(parseId(req.params.id, "appointment ID"), status, req.user);
    if (!appointment) return res.status(404).json({ message: "Appointment not found." });
    return res.status(200).json({ message: "Appointment status updated successfully.", appointment });
  } catch (error) {
    return sendError(res, error);
  }
};

export const deleteAppointmentController = async (req, res) => {
  try {
    const appointment = await deleteAppointment(parseId(req.params.id, "appointment ID"));
    if (!appointment) return res.status(404).json({ message: "Appointment not found." });
    return res.status(200).json({ message: "Appointment deleted successfully." });
  } catch (error) {
    return sendError(res, error);
  }
};
