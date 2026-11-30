import { pool } from "./src/config/database.js";

try {
  const result = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
    ORDER BY table_name;
  `);

  console.log("Existing tables:");
  console.table(result.rows);
} catch (error) {
  console.error("Database query failed:", error.message);
} finally {
  await pool.end();
}
