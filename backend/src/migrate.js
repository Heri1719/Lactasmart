import { pool } from "./db.js";
import { runMigrations } from "./migrations.js";

try {
  await runMigrations(pool);
  console.log("Migrasi PostgreSQL selesai.");
} finally {
  await pool.end();
}
