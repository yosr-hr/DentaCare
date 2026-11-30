import { pool } from "../config/database.js";


export const getAllPatients = async (user) => {
  const userRoles = user.realm_access?.roles || [];

  // ADMIN and RECEPTIONIST can access all patients
  if (
    userRoles.includes("ADMIN") ||
    userRoles.includes("RECEPTIONIST")
  ) {
    const result = await pool.query(`
      SELECT *
      FROM patients
      ORDER BY created_at DESC
    `);

    return result.rows;
  }

  // DENTIST can only access patients who have appointments with them
  if (userRoles.includes("DENTIST")) {
    const result = await pool.query(
      `
      SELECT p.*
      FROM patients p
      WHERE EXISTS (
        SELECT 1
        FROM appointments a
        JOIN dentists d ON d.id = a.dentist_id
        WHERE a.patient_id = p.id
          AND d.keycloak_id = $1
          AND d.is_active = TRUE
      )
      ORDER BY p.created_at DESC
      `,
      [user.sub]
    );

    return result.rows;
  }

  throw new Error("User does not have permission to access patients.");
};

export const createPatient = async (patientData) => {
  const {
    first_name,
    last_name,
    date_of_birth,
    phone,
    email,
    address,
    medical_notes
  } = patientData;

  const query = `
    INSERT INTO patients (
      first_name,
      last_name,
      date_of_birth,
      phone,
      email,
      address,
      medical_notes
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *;
  `;

  const values = [
    first_name,
    last_name,
    date_of_birth || null,
    phone,
    email || null,
    address || null,
    medical_notes || null
  ];

  const result = await pool.query(query, values);

  return result.rows[0];
};

export const updatePatient = async (id, patientData) => {
  const {
    first_name,
    last_name,
    date_of_birth,
    phone,
    email,
    address,
    medical_notes,
  } = patientData;

  const query = `
    UPDATE patients
    SET
      first_name = $1,
      last_name = $2,
      date_of_birth = $3,
      phone = $4,
      email = $5,
      address = $6,
      medical_notes = $7,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = $8
    RETURNING *;
  `;

  const values = [
    first_name,
    last_name,
    date_of_birth || null,
    phone,
    email || null,
    address || null,
    medical_notes || null,
    id,
  ];

  const result = await pool.query(query, values);

  return result.rows[0] || null;
};


