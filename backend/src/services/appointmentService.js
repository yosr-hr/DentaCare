import { pool } from "../config/database.js";

export const APPOINTMENT_STATUSES = [
  "SCHEDULED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

const APPOINTMENT_SELECT = `
  SELECT
    a.id,
    a.patient_id,
    a.dentist_id,
    a.start_time,
    a.end_time,
    EXTRACT(EPOCH FROM (a.end_time - a.start_time))::INTEGER / 60 AS duration_minutes,
    a.status,
    a.reason,
    a.notes,
    a.created_at,
    a.updated_at,
    json_build_object(
      'id', p.id,
      'first_name', p.first_name,
      'last_name', p.last_name,
      'date_of_birth', p.date_of_birth,
      'phone', p.phone,
      'email', p.email,
      'address', p.address
    ) AS patient,
    json_build_object(
      'id', d.id,
      'keycloak_id', d.keycloak_id,
      'first_name', d.first_name,
      'last_name', d.last_name,
      'email', d.email,
      'phone', d.phone,
      'specialty', d.specialty
    ) AS dentist,
    COALESCE(
      json_agg(
        json_build_object(
          'id', at.id,
          'treatment_id', t.id,
          'name', t.name,
          'description', t.description,
          'quantity', at.quantity,
          'unit_price', at.unit_price
        ) ORDER BY t.name
      ) FILTER (WHERE t.id IS NOT NULL),
      '[]'::json
    ) AS treatments
  FROM appointments a
  JOIN patients p ON p.id = a.patient_id
  JOIN dentists d ON d.id = a.dentist_id
  LEFT JOIN appointment_treatments at ON at.appointment_id = a.id
  LEFT JOIN treatments t ON t.id = at.treatment_id
`;

const userRoles = (user) => user?.realm_access?.roles || [];
const isDentist = (user) => userRoles(user).includes("DENTIST") &&
  !userRoles(user).some((role) => ["ADMIN", "RECEPTIONIST"].includes(role));

const ensureAppointmentAccess = (user) => {
  if (!userRoles(user).some((role) => ["ADMIN", "RECEPTIONIST", "DENTIST"].includes(role))) {
    throw new Error("User does not have permission to access appointments.");
  }
};

const dentistFilter = (user, values, alias = "d") => {
  if (!isDentist(user)) return { clause: "", values };
  return { clause: ` AND ${alias}.keycloak_id = $${values.length + 1}`, values: [...values, user.sub] };
};

export const getAllAppointments = async (user) => {
  ensureAppointmentAccess(user);

  const filter = dentistFilter(user, []);
  const result = await pool.query(
    `${APPOINTMENT_SELECT}
     WHERE TRUE${filter.clause}
     GROUP BY a.id, p.id, d.id
     ORDER BY a.start_time ASC`,
    filter.values
  );

  return result.rows;
};

export const getAppointmentById = async (id, user) => {
  ensureAppointmentAccess(user);

  const filter = dentistFilter(user, [id]);
  const result = await pool.query(
    `${APPOINTMENT_SELECT}
     WHERE a.id = $1${filter.clause}
     GROUP BY a.id, p.id, d.id`,
    filter.values
  );

  return result.rows[0] || null;
};

export const getActiveDentists = async () => {
  const result = await pool.query(`
    SELECT id, first_name, last_name, email, phone, specialty
    FROM dentists
    WHERE is_active = TRUE
    ORDER BY last_name, first_name
  `);

  return result.rows;
};

export const getActiveTreatments = async () => {
  const result = await pool.query(`
    SELECT id, name, description, default_price, duration_minutes
    FROM treatments
    WHERE is_active = TRUE
    ORDER BY name
  `);

  return result.rows;
};

const lockAndCheckConflict = async (
  client,
  { dentist_id, start_time, end_time },
  excludeId = null,
  allowInactive = false,
) => {
  const dentist = await client.query(
    "SELECT id, is_active FROM dentists WHERE id = $1 FOR UPDATE",
    [dentist_id]
  );

  if (dentist.rowCount === 0) {
    const error = new Error("Dentist not found.");
    error.statusCode = 400;
    throw error;
  }
  if (!dentist.rows[0].is_active && !allowInactive) {
    const error = new Error("The selected dentist is inactive and cannot be scheduled.");
    error.statusCode = 400;
    throw error;
  }

  const values = [dentist_id, start_time, end_time];
  let excludeClause = "";

  if (excludeId !== null) {
    values.push(excludeId);
    excludeClause = " AND a.id <> $4";
  }

  const conflict = await client.query(
    `SELECT a.id
     FROM appointments a
     WHERE a.dentist_id = $1
       AND a.status NOT IN ('CANCELLED', 'NO_SHOW')
       AND a.start_time < $3::timestamptz
       AND a.end_time > $2::timestamptz${excludeClause}
     LIMIT 1`,
    values
  );

  if (conflict.rowCount > 0) {
    const error = new Error("The dentist already has an appointment during this time.");
    error.statusCode = 409;
    throw error;
  }
};

const validateReferences = async (client, patientId, treatmentIds) => {
  const patient = await client.query("SELECT id FROM patients WHERE id = $1", [patientId]);
  if (patient.rowCount === 0) {
    const error = new Error("Patient not found.");
    error.statusCode = 400;
    throw error;
  }

  if (treatmentIds.length === 0) return;

  const treatments = await client.query(
    "SELECT id, default_price FROM treatments WHERE id = ANY($1::INTEGER[]) AND is_active = TRUE",
    [treatmentIds]
  );

  if (treatments.rowCount !== treatmentIds.length) {
    const error = new Error("One or more treatments were not found or are inactive.");
    error.statusCode = 400;
    throw error;
  }
};

const insertTreatments = async (client, appointmentId, treatmentIds) => {
  if (treatmentIds.length === 0) return;

  const treatments = await client.query(
    "SELECT id, default_price FROM treatments WHERE id = ANY($1::INTEGER[])",
    [treatmentIds]
  );

  for (const treatment of treatments.rows) {
    await client.query(
      `INSERT INTO appointment_treatments (appointment_id, treatment_id, quantity, unit_price)
       VALUES ($1, $2, 1, $3)`,
      [appointmentId, treatment.id, treatment.default_price]
    );
  }
};

export const createAppointment = async ({
  patient_id,
  dentist_id,
  start_time,
  end_time,
  status,
  reason,
  notes,
  treatment_ids = [],
}) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await validateReferences(client, patient_id, treatment_ids);
    await lockAndCheckConflict(client, { dentist_id, start_time, end_time });

    const appointment = await client.query(
      `INSERT INTO appointments
        (patient_id, dentist_id, start_time, end_time, status, reason, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [patient_id, dentist_id, start_time, end_time, status, reason || null, notes || null]
    );

    await insertTreatments(client, appointment.rows[0].id, treatment_ids);
    await client.query("COMMIT");

    return getAppointmentById(appointment.rows[0].id, {
      realm_access: { roles: ["ADMIN"] },
    });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const updateAppointment = async (id, {
  patient_id,
  dentist_id,
  start_time,
  end_time,
  status,
  reason,
  notes,
  treatment_ids = [],
}) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const existing = await client.query(
      "SELECT id, dentist_id, start_time FROM appointments WHERE id = $1 FOR UPDATE",
      [id]
    );

    if (existing.rowCount === 0) {
      const error = new Error("Appointment not found.");
      error.statusCode = 404;
      throw error;
    }

    const requestedStart = new Date(start_time);
    const existingStart = new Date(existing.rows[0].start_time);
    const sameAppointmentSlot =
      Number(existing.rows[0].dentist_id) === dentist_id &&
      Math.floor(existingStart.getTime() / 60000) ===
        Math.floor(requestedStart.getTime() / 60000);
    if (
      !sameAppointmentSlot &&
      requestedStart <= new Date()
    ) {
      const error = new Error("Rescheduled appointments must be in the future.");
      error.statusCode = 400;
      throw error;
    }

    await validateReferences(client, patient_id, treatment_ids);
    await lockAndCheckConflict(
      client,
      { dentist_id, start_time, end_time },
      id,
      sameAppointmentSlot,
    );

    await client.query(
      `UPDATE appointments
       SET patient_id = $1,
           dentist_id = $2,
           start_time = $3,
           end_time = $4,
           status = $5,
           reason = $6,
           notes = $7,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8`,
      [patient_id, dentist_id, start_time, end_time, status, reason || null, notes || null, id]
    );

    await client.query("DELETE FROM appointment_treatments WHERE appointment_id = $1", [id]);
    await insertTreatments(client, id, treatment_ids);
    await client.query("COMMIT");

    return getAppointmentById(id, { realm_access: { roles: ["ADMIN"] } });
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const updateAppointmentStatus = async (id, status, user) => {
  ensureAppointmentAccess(user);

  const values = [status, id];
  let accessClause = "";

  if (isDentist(user)) {
    values.push(user.sub);
    accessClause = " AND EXISTS (SELECT 1 FROM dentists d WHERE d.id = a.dentist_id AND d.keycloak_id = $3)";
  }

  const result = await pool.query(
    `UPDATE appointments a
     SET status = $1, updated_at = CURRENT_TIMESTAMP
     WHERE a.id = $2${accessClause}
     RETURNING a.id`,
    values
  );

  return result.rows[0] ? getAppointmentById(id, user) : null;
};

export const deleteAppointment = async (id) => {
  const payments = await pool.query(
    "SELECT 1 FROM payments WHERE appointment_id = $1 LIMIT 1",
    [id]
  );

  if (payments.rowCount > 0) {
    const error = new Error("This appointment has payments and cannot be deleted. Cancel it instead.");
    error.statusCode = 409;
    throw error;
  }

  const result = await pool.query("DELETE FROM appointments WHERE id = $1 RETURNING id", [id]);
  return result.rows[0] || null;
};
