import {
  getAdminOverview,
  getAdminPaymentById,
  getAdminPayments,
  getAdminReports,
} from "../services/adminService.js";

const createValidationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const parsePositiveInteger = (value, label, defaultValue = null) => {
  if (value === undefined && defaultValue !== null) return defaultValue;
  if (typeof value !== "string" || !/^\d+$/.test(value.trim())) {
    throw createValidationError(`${label} must be a positive whole number.`);
  }
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number <= 0) {
    throw createValidationError(`${label} must be a positive whole number.`);
  }
  return number;
};

const assertAllowedQueryFields = (query, allowedFields) => {
  if (Object.keys(query).some((field) => !allowedFields.has(field))) {
    throw createValidationError("Query contains unsupported fields.");
  }
};

const parseDate = (value, label, defaultValue = null) => {
  if ((value === undefined || value === "") && defaultValue !== null) return defaultValue;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw createValidationError(`${label} must be a valid YYYY-MM-DD date.`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw createValidationError(`${label} must be a valid YYYY-MM-DD date.`);
  }
  return value;
};

const getReportRange = (query) => {
  assertAllowedQueryFields(query, new Set(["from", "to"]));
  const today = new Date().toISOString().slice(0, 10);
  const defaultFromDate = new Date(`${today}T00:00:00.000Z`);
  defaultFromDate.setUTCDate(defaultFromDate.getUTCDate() - 29);
  const from = parseDate(query.from, "Start date", defaultFromDate.toISOString().slice(0, 10));
  const to = parseDate(query.to, "End date", today);
  const dayCount = (Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)) / 86_400_000 + 1;
  if (dayCount <= 0) throw createValidationError("Start date must be on or before end date.");
  if (dayCount > 366) throw createValidationError("Report date ranges cannot exceed 366 days.");
  return { from, to };
};

const validatePaymentFilters = (query) => {
  assertAllowedQueryFields(query, new Set(["from", "to", "status", "method", "search", "page", "pageSize"]));
  const from = query.from ? parseDate(query.from, "Start date") : null;
  const to = query.to ? parseDate(query.to, "End date") : null;
  if (from && to && from > to) {
    throw createValidationError("Start date must be on or before end date.");
  }

  const status = query.status || null;
  if (status && !["COMPLETED", "PENDING", "FAILED", "REFUNDED"].includes(status)) {
    throw createValidationError("Invalid payment status.");
  }
  const method = query.method || null;
  if (method && !["CASH", "CARD", "BANK_TRANSFER", "OTHER"].includes(method)) {
    throw createValidationError("Invalid payment method.");
  }

  if (typeof query.search !== "undefined" && typeof query.search !== "string") {
    throw createValidationError("Search must be text.");
  }
  const search = query.search === undefined ? "" : query.search.trim();
  if (search.length > 100) throw createValidationError("Search must be 100 characters or fewer.");
  const page = parsePositiveInteger(query.page, "Page", 1);
  const pageSize = parsePositiveInteger(query.pageSize, "Page size", 10);
  if (page > 1_000_000) throw createValidationError("Page cannot exceed 1,000,000.");
  if (pageSize > 100) throw createValidationError("Page size cannot exceed 100.");

  return { from, to, status, method, search, page, pageSize };
};

const sendError = (res, error) => {
  const status = Number.isInteger(error.statusCode) ? error.statusCode : 500;
  if (status === 500) console.error("Admin data request failed:", error);
  return res.status(status).json({
    message: status === 500 ? "Unable to retrieve admin data." : error.message,
  });
};

export const getAdminOverviewController = async (_req, res) => {
  try {
    return res.status(200).json({
      message: "Admin overview retrieved successfully.",
      overview: await getAdminOverview(),
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAdminPaymentsController = async (req, res) => {
  try {
    return res.status(200).json({
      message: "Payments retrieved successfully.",
      ...await getAdminPayments(validatePaymentFilters(req.query)),
    });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAdminPaymentController = async (req, res) => {
  try {
    const id = parsePositiveInteger(req.params.id, "Payment ID");
    const payment = await getAdminPaymentById(id);
    if (!payment) return res.status(404).json({ message: "Payment not found." });
    return res.status(200).json({ message: "Payment retrieved successfully.", payment });
  } catch (error) {
    return sendError(res, error);
  }
};

export const getAdminReportsController = async (req, res) => {
  try {
    return res.status(200).json({
      message: "Admin reports retrieved successfully.",
      reports: await getAdminReports(getReportRange(req.query)),
    });
  } catch (error) {
    return sendError(res, error);
  }
};
