import { pool } from "../config/database.js";

const STAFF_ROLES = ["ADMIN", "RECEPTIONIST", "DENTIST"];

const dentistSelect = `
  SELECT
    d.id,
    d.first_name,
    d.last_name,
    d.email,
    d.phone,
    d.specialty,
    d.is_active,
    d.created_at,
    d.updated_at,
    (
      SELECT COUNT(*)::INTEGER
      FROM appointments a
      WHERE a.dentist_id = d.id
    ) AS appointment_count,
    (
      SELECT COUNT(*)::INTEGER
      FROM appointments a
      WHERE a.dentist_id = d.id
        AND a.start_time >= CURRENT_TIMESTAMP
        AND a.status NOT IN ('CANCELLED', 'NO_SHOW')
    ) AS upcoming_appointment_count,
    (
      SELECT COUNT(*)::INTEGER
      FROM appointments a
      WHERE a.dentist_id = d.id
        AND a.status = 'COMPLETED'
    ) AS completed_appointment_count,
    COALESCE((
      SELECT json_agg(
        json_build_object(
          'id', appointment_summary.id,
          'patient_id', appointment_summary.patient_id,
          'patient_name', appointment_summary.patient_name,
          'start_time', appointment_summary.start_time,
          'end_time', appointment_summary.end_time,
          'status', appointment_summary.status
        ) ORDER BY appointment_summary.start_time DESC
      )
      FROM (
        SELECT
          a.id,
          a.patient_id,
          CONCAT(p.first_name, ' ', p.last_name) AS patient_name,
          a.start_time,
          a.end_time,
          a.status
        FROM appointments a
        JOIN patients p ON p.id = a.patient_id
        WHERE a.dentist_id = d.id
        ORDER BY a.start_time DESC
        LIMIT 20
      ) AS appointment_summary
    ), '[]'::JSON) AS appointments
  FROM dentists d
`;

const getRoles = (user) => user?.realm_access?.roles || [];
const isDentistUser = (user) => getRoles(user).includes("DENTIST") &&
  !getRoles(user).some((role) => ["ADMIN", "RECEPTIONIST"].includes(role));

const ensureDentistAccess = (user) => {
  if (!getRoles(user).some((role) => STAFF_ROLES.includes(role))) {
    const error = new Error("User does not have permission to access dentists.");
    error.statusCode = 403;
    throw error;
  }
};

const getAccessFilter = (user, values = []) => {
  if (!isDentistUser(user)) return { clause: "", values };

  return {
    clause: ` WHERE d.keycloak_id = $${values.length + 1}`,
    values: [...values, user.sub],
  };
};

export const getAllDentists = async (user) => {
  ensureDentistAccess(user);

  const filter = getAccessFilter(user);
  const result = await pool.query(
    `${dentistSelect}${filter.clause} ORDER BY d.last_name, d.first_name`,
    filter.values
  );

  return result.rows;
};

export const getDentistById = async (id, user) => {
  ensureDentistAccess(user);

  const filter = getAccessFilter(user, [id]);
  const whereClause = filter.clause
    ? `${filter.clause} AND d.id = $1`
    : " WHERE d.id = $1";

  const result = await pool.query(
    `${dentistSelect}${whereClause}`,
    filter.values
  );

  return result.rows[0] || null;
};

export const createDentist = async ({
  keycloak_id,
  first_name,
  last_name,
  email,
  phone,
  specialty,
}) => {
  const result = await pool.query(
    `INSERT INTO dentists
      (keycloak_id, first_name, last_name, email, phone, specialty)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [keycloak_id, first_name, last_name, email, phone || null, specialty || null]
  );

  return result.rows[0];
};

export const findDentistByEmail = async (email) => {
  const result = await pool.query(
    "SELECT id FROM dentists WHERE LOWER(email) = LOWER($1) LIMIT 1",
    [email]
  );

  return result.rows[0] || null;
};

export const updateDentist = async (id, {
  first_name,
  last_name,
  email,
  phone,
  specialty,
}) => {
  const result = await pool.query(
    `UPDATE dentists
     SET first_name = $1,
         last_name = $2,
         email = $3,
         phone = $4,
         specialty = $5,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $6
     RETURNING id`,
    [first_name, last_name, email, phone || null, specialty || null, id]
  );

  return result.rows[0] || null;
};

export const updateDentistStatus = async (id, isActive) => {
  const result = await pool.query(
    `UPDATE dentists
     SET is_active = $1,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $2
     RETURNING id`,
    [isActive, id]
  );

  return result.rows[0] || null;
};

export const getDentistForDeletion = async (id) => {
  const result = await pool.query(
    `SELECT id, keycloak_id, first_name, last_name
     FROM dentists
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] || null;
};

export const countDentistAppointments = async (id) => {
  const result = await pool.query(
    "SELECT COUNT(*)::INTEGER AS count FROM appointments WHERE dentist_id = $1",
    [id]
  );

  return result.rows[0].count;
};

export const deleteDentistRecord = async (id) => {
  const result = await pool.query(
    "DELETE FROM dentists WHERE id = $1 RETURNING id",
    [id]
  );

  return result.rows[0] || null;
};
