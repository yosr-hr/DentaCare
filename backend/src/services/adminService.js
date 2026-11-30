import { pool } from "../config/database.js";

const APPOINTMENT_STATUSES = [
  "SCHEDULED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

const PAYMENT_STATUSES = ["COMPLETED", "PENDING", "FAILED", "REFUNDED"];

const getStatusCounts = async (table, dateColumn = null, from = null, to = null) => {
  const statuses = table === "appointments" ? APPOINTMENT_STATUSES : PAYMENT_STATUSES;
  const values = [statuses];

  if (dateColumn) {
    values.push(from, to);
  }

  const result = await pool.query(
    `WITH expected_statuses(status) AS (
       SELECT unnest($1::text[])
     ),
     actual_counts AS (
       SELECT status, COUNT(*)::int AS count
       FROM ${table}
       ${dateColumn ? `WHERE ${dateColumn} >= $2::date
                        AND ${dateColumn} < ($3::date + INTERVAL '1 day')` : ""}
       GROUP BY status
     )
     SELECT expected_statuses.status,
            COALESCE(actual_counts.count, 0)::int AS count
     FROM expected_statuses
     LEFT JOIN actual_counts USING (status)
     ORDER BY expected_statuses.status`,
    values,
  );
  return result.rows;
};

export const getAdminOverview = async () => {
  const [summary, appointmentStatuses, revenueTrend, recentAppointments, recentPatients] =
    await Promise.all([
      pool.query(
        `SELECT
           (SELECT COUNT(*)::int FROM patients) AS total_patients,
           (SELECT COUNT(*)::int FROM dentists) AS total_dentists,
           (SELECT COUNT(*)::int FROM appointments) AS total_appointments,
           (SELECT COUNT(*)::int FROM appointments WHERE status = 'COMPLETED') AS completed_appointments,
           (SELECT COUNT(*)::int FROM appointments WHERE status IN ('SCHEDULED', 'CONFIRMED')) AS pending_appointments,
           (SELECT COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'), 0)
              FROM payments) AS total_collected`,
      ),
      getStatusCounts("appointments"),
      pool.query(
        `WITH months AS (
           SELECT generate_series(
             date_trunc('month', CURRENT_DATE) - INTERVAL '5 months',
             date_trunc('month', CURRENT_DATE),
             INTERVAL '1 month'
           ) AS month
         )
         SELECT to_char(months.month, 'YYYY-MM-DD') AS month,
                COALESCE(SUM(payments.amount), 0) AS amount
         FROM months
         LEFT JOIN payments
           ON payments.status = 'COMPLETED'
          AND payments.payment_date >= months.month
          AND payments.payment_date < months.month + INTERVAL '1 month'
         GROUP BY months.month
         ORDER BY months.month`,
      ),
      pool.query(
        `SELECT a.id,
                p.first_name || ' ' || p.last_name AS patient_name,
                d.first_name || ' ' || d.last_name AS dentist_name,
                a.start_time,
                a.status
         FROM appointments a
         JOIN patients p ON p.id = a.patient_id
         JOIN dentists d ON d.id = a.dentist_id
         ORDER BY a.created_at DESC, a.id DESC
         LIMIT 6`,
      ),
      pool.query(
        `SELECT id, first_name, last_name, created_at
         FROM patients
         ORDER BY created_at DESC, id DESC
         LIMIT 6`,
      ),
    ]);

  return {
    summary: summary.rows[0],
    appointment_statuses: appointmentStatuses,
    revenue_trend: revenueTrend.rows,
    recent_appointments: recentAppointments.rows,
    recent_patients: recentPatients.rows,
  };
};

export const getAdminPayments = async ({
  from,
  to,
  status,
  method,
  search,
  page,
  pageSize,
}) => {
  const values = [];
  const filters = [];

  if (from) {
    values.push(from);
    filters.push(`p.payment_date >= $${values.length}::date`);
  }
  if (to) {
    values.push(to);
    filters.push(`p.payment_date < ($${values.length}::date + INTERVAL '1 day')`);
  }
  if (status) {
    values.push(status);
    filters.push(`p.status = $${values.length}`);
  }
  if (method) {
    values.push(method);
    filters.push(`p.payment_method = $${values.length}`);
  }
  if (search) {
    values.push(`%${search}%`);
    const searchParameter = `$${values.length}`;
    filters.push(`(
      p.reference ILIKE ${searchParameter}
      OR p.appointment_id::text ILIKE ${searchParameter}
      OR (patient.first_name || ' ' || patient.last_name) ILIKE ${searchParameter}
      OR patient.email ILIKE ${searchParameter}
    )`);
  }

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
  const count = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM payments p
     JOIN appointments a ON a.id = p.appointment_id
     JOIN patients patient ON patient.id = a.patient_id
     ${whereClause}`,
    values,
  );

  const offset = (page - 1) * pageSize;
  const paginationValues = [...values, pageSize, offset];
  const rows = await pool.query(
    `SELECT p.id,
            p.appointment_id,
            p.amount,
            p.payment_method,
            p.status,
            p.payment_date,
            p.reference,
            patient.id AS patient_id,
            patient.first_name || ' ' || patient.last_name AS patient_name,
            a.start_time AS appointment_start_time
     FROM payments p
     JOIN appointments a ON a.id = p.appointment_id
     JOIN patients patient ON patient.id = a.patient_id
     ${whereClause}
     ORDER BY p.payment_date DESC, p.id DESC
     LIMIT $${paginationValues.length - 1}
     OFFSET $${paginationValues.length}`,
    paginationValues,
  );

  const summary = await pool.query(
    `SELECT
       COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'), 0) AS total_collected,
       COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS completed_count,
       COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending_count,
       COUNT(*)::int AS total_count
     FROM payments`,
  );

  return {
    summary: summary.rows[0],
    pagination: {
      page,
      page_size: pageSize,
      total: count.rows[0].total,
      page_count: Math.ceil(count.rows[0].total / pageSize),
    },
    payments: rows.rows,
  };
};

export const getAdminPaymentById = async (id) => {
  const result = await pool.query(
    `SELECT p.id,
            p.appointment_id,
            p.amount,
            p.payment_method,
            p.status,
            p.payment_date,
            p.reference,
            p.created_at,
            patient.id AS patient_id,
            patient.first_name || ' ' || patient.last_name AS patient_name,
            patient.email AS patient_email,
            a.start_time AS appointment_start_time,
            a.status AS appointment_status,
            d.first_name || ' ' || d.last_name AS dentist_name
     FROM payments p
     JOIN appointments a ON a.id = p.appointment_id
     JOIN patients patient ON patient.id = a.patient_id
     JOIN dentists d ON d.id = a.dentist_id
     WHERE p.id = $1`,
    [id],
  );
  return result.rows[0] || null;
};

const getDailySeries = async (table, dateColumn, from, to, { sumColumn = null, status = null } = {}) => {
  const parameters = [from, to];
  const extraFilter = status ? `AND records.status = $3` : "";
  if (status) parameters.push(status);

  const valueExpression = sumColumn
    ? `COALESCE(SUM(records.${sumColumn}), 0)`
    : "COUNT(records.id)::int";
  const result = await pool.query(
    `WITH days AS (
       SELECT generate_series($1::date, $2::date, INTERVAL '1 day')::date AS day
     ),
     daily_values AS (
       SELECT records.${dateColumn}::date AS day,
              ${valueExpression} AS value
       FROM ${table} records
       WHERE records.${dateColumn} >= $1::date
         AND records.${dateColumn} < ($2::date + INTERVAL '1 day')
         ${extraFilter}
       GROUP BY records.${dateColumn}::date
     )
     SELECT to_char(days.day, 'YYYY-MM-DD') AS date,
            COALESCE(daily_values.value, 0) AS value
     FROM days
     LEFT JOIN daily_values USING (day)
     ORDER BY days.day`,
    parameters,
  );
  return result.rows;
};

export const getAdminReports = async ({ from, to }) => {
  const [
    patientRegistrations,
    appointmentsOverTime,
    appointmentStatuses,
    revenueOverTime,
    paymentStatuses,
  ] = await Promise.all([
    getDailySeries("patients", "created_at", from, to),
    getDailySeries("appointments", "start_time", from, to),
    getStatusCounts("appointments", "start_time", from, to),
    getDailySeries("payments", "payment_date", from, to, {
      sumColumn: "amount",
      status: "COMPLETED",
    }),
    getStatusCounts("payments", "payment_date", from, to),
  ]);

  let performedTreatments;
  try {
    const result = await pool.query(
      `SELECT treatment_name_snapshot AS treatment_name,
              COUNT(*)::int AS records,
              COALESCE(SUM(quantity), 0)::int AS quantity
       FROM patient_treatments
       WHERE performed_on >= $1::date
         AND performed_on <= $2::date
       GROUP BY treatment_name_snapshot
       ORDER BY quantity DESC, treatment_name_snapshot
       LIMIT 10`,
      [from, to],
    );
    performedTreatments = { available: true, treatments: result.rows };
  } catch (error) {
    if (error.code === "42501") {
      performedTreatments = {
        available: false,
        message: "Performed-treatment reports are unavailable because the application database role cannot read patient_treatments.",
        treatments: [],
      };
    } else if (error.code === "42P01") {
      performedTreatments = {
        available: false,
        message: "Performed-treatment reports are unavailable because patient_treatments is not installed.",
        treatments: [],
      };
    } else {
      throw error;
    }
  }

  return {
    date_range: { from, to },
    patient_registrations: patientRegistrations,
    appointments_over_time: appointmentsOverTime,
    appointment_statuses: appointmentStatuses,
    revenue_over_time: revenueOverTime,
    payment_statuses: paymentStatuses,
    performed_treatments: performedTreatments,
  };
};
