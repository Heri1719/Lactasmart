import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL || "";
// Neon dan Supabase mewajibkan SSL. Penyedia lain bisa memaksanya dengan DATABASE_SSL=true.
const useSsl =
  process.env.DATABASE_SSL === "true" ||
  databaseUrl.includes("neon.tech") ||
  databaseUrl.includes("supabase.co") ||
  databaseUrl.includes("supabase.com");

export const pool = new Pool({
  connectionString: databaseUrl,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
});

pool.on("error", (error) => {
  console.error("PostgreSQL pool error", error);
});
