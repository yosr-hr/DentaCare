import { getReceptionistOverview } from "../services/receptionistService.js";

const createValidationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const parseLocalDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw createValidationError("Date must use the YYYY-MM-DD format.");
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw createValidationError("Date must be a valid calendar date.");
  }
  return value;
};

const parseTimeZone = (value) => {
  if (typeof value !== "string" || !value.trim() || value.length > 100) {
    throw createValidationError("A valid time zone is required.");
  }
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format(new Date());
  } catch {
    throw createValidationError("A valid time zone is required.");
  }
  return value;
};

export const getReceptionistOverviewController = async (req, res) => {
  try {
    const unsupportedFields = Object.keys(req.query).filter(
      (field) => !["date", "timeZone"].includes(field),
    );
    if (unsupportedFields.length > 0) {
      throw createValidationError("Unsupported overview query parameters.");
    }

    const date = parseLocalDate(req.query.date);
    const timeZone = parseTimeZone(req.query.timeZone);
    const overview = await getReceptionistOverview(date, timeZone);
    return res.status(200).json({
      message: "Receptionist overview retrieved successfully.",
      overview,
    });
  } catch (error) {
    const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
    if (status === 500) console.error("Receptionist overview request failed:", error);
    return res.status(status).json({
      message: status === 500 ? "Unable to retrieve the Receptionist overview." : error.message,
    });
  }
};
