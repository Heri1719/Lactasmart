import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const sql = await fs.readFile(path.join(here, "../sql/001_init.sql"), "utf8");

try {
  await pool.query(sql);
  console.log("Migrasi PostgreSQL selesai.");
} finally {
  await pool.end();
}
