import "./env.js";
import pg from "pg";

const { Pool } = pg;

const password = process.env.DENTACARE_DB_PASSWORD;

if (!password) {
  throw new Error("DENTACARE_DB_PASSWORD is missing.");
}

export const pool = new Pool({
  host: "localhost",
  port: 5433,
  database: "dentacare",
  user: "dentacare_app",
  password,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error);
});