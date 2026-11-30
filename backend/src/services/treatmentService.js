import { pool } from "../config/database.js";

const TREATMENT_COLUMNS = `
  id,
  name,
  description,
  default_price,
  duration_minutes,
  is_active,
  created_at
`;

export const getAllTreatments = async () => {
  const result = await pool.query(
    `SELECT ${TREATMENT_COLUMNS}
     FROM treatments
     ORDER BY LOWER(name), id`,
  );
  return result.rows;
};

export const createTreatment = async ({
  name,
  description,
  default_price,
  duration_minutes,
  is_active,
}) => {
  const result = await pool.query(
    `INSERT INTO treatments (
       name, description, default_price, duration_minutes, is_active
     )
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${TREATMENT_COLUMNS}`,
    [name, description, default_price, duration_minutes, is_active],
  );
  return result.rows[0];
};

export const updateTreatment = async (
  id,
  { name, description, default_price, duration_minutes },
) => {
  const result = await pool.query(
    `UPDATE treatments
     SET name = $1,
         description = $2,
         default_price = $3,
         duration_minutes = $4
     WHERE id = $5
     RETURNING ${TREATMENT_COLUMNS}`,
    [name, description, default_price, duration_minutes, id],
  );
  return result.rows[0] || null;
};

export const updateTreatmentStatus = async (id, isActive) => {
  const result = await pool.query(
    `UPDATE treatments
     SET is_active = $1
     WHERE id = $2
     RETURNING ${TREATMENT_COLUMNS}`,
    [isActive, id],
  );
  return result.rows[0] || null;
};
