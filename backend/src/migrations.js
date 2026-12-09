import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

// Skema memakai CREATE ... IF NOT EXISTS, jadi aman dijalankan berulang kali.
export async function runMigrations(pool) {
  const sql = await fs.readFile(path.join(here, "../sql/001_init.sql"), "utf8");
  await pool.query(sql);
}
