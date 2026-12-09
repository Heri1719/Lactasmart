import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";
import { runMigrations } from "./migrations.js";

const app = express();
const port = Number(process.env.PORT || 3000);
const jwtSecret = process.env.JWT_SECRET;
const googleWebClientId = process.env.GOOGLE_WEB_CLIENT_ID || "";
// "Hari ini" dihitung menurut jam ibu, bukan jam server database (biasanya UTC).
const appTimezone = process.env.APP_TIMEZONE || "Asia/Jakarta";
const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "../../public");
const hasWebApp = fs.existsSync(path.join(publicDir, "index.html"));
const apiInfo = {
  app: "LactaSmart API",
  status: "online",
  health: "/api/health",
};

// Tengah malam hari ini menurut zona waktu $2.
const startOfTodaySql = "(date_trunc('day', NOW() AT TIME ZONE $2) AT TIME ZONE $2)";

function missingConfig() {
  const missing = [];
  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL");
  if (!jwtSecret || jwtSecret.length < 32) missing.push("JWT_SECRET minimal 32 karakter");
  return missing;
}

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "script-src": ["'self'", "https://accounts.google.com/gsi/client"],
        "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://accounts.google.com/gsi/style"],
        "font-src": ["'self'", "data:", "https://fonts.gstatic.com"],
        "frame-src": ["'self'", "https://accounts.google.com/gsi/"],
        "connect-src": ["'self'", "https://accounts.google.com/gsi/"],
        "img-src": ["'self'", "data:", "https://*.googleusercontent.com"],
      },
    },
    // Popup login Google butuh izin ini.
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  }),
);
app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/api", (_req, res) => {
  res.json(apiInfo);
});

// Nilai publik untuk aplikasi web; Client ID Google memang tampil di halaman login.
app.get("/api/config", (_req, res) => {
  res.json({ googleWebClientId: googleWebClientId || null, timezone: appTimezone });
});

if (hasWebApp) {
  app.use(
    express.static(publicDir, {
      maxAge: "1h",
      setHeaders(res, filePath) {
        if (filePath.endsWith(".html")) res.setHeader("Cache-Control", "no-cache");
      },
    }),
  );
} else {
  app.get("/", (_req, res) => {
    res.json(apiInfo);
  });
}

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    motherName: row.mother_name,
    babyName: row.baby_name,
    babyMonths: row.baby_months,
    targetSessions: row.target_sessions,
    workStatus: row.work_status,
    confidence: row.confidence,
  };
}

function issueToken(userId) {
  return jwt.sign({ sub: userId }, jwtSecret, {
    expiresIn: process.env.JWT_EXPIRES_IN || "30d",
  });
}

function hasProfileInput(body) {
  return Boolean(String(body.motherName || "").trim() && String(body.babyName || "").trim());
}

async function verifyGoogleIdToken(idToken) {
  if (!googleWebClientId) {
    const error = new Error("GOOGLE_WEB_CLIENT_ID belum diatur di backend.");
    error.status = 503;
    throw error;
  }

  const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
  if (!response.ok) {
    const error = new Error("Login Google tidak valid atau sudah kedaluwarsa.");
    error.status = 401;
    throw error;
  }

  const payload = await response.json();
  if (payload.aud !== googleWebClientId || payload.email_verified !== "true") {
    const error = new Error("Akun Google tidak dapat diverifikasi untuk aplikasi ini.");
    error.status = 401;
    throw error;
  }
  return {
    sub: payload.sub,
    email: normalizeEmail(payload.email),
    name: String(payload.name || payload.given_name || "").trim(),
  };
}

async function auth(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ message: "Token diperlukan." });
  try {
    req.userId = jwt.verify(token, jwtSecret).sub;
    next();
  } catch {
    res.status(401).json({ message: "Sesi tidak valid atau sudah berakhir." });
  }
}

app.get("/api/health", async (_req, res) => {
  const missing = missingConfig();
  if (missing.length > 0) {
    return res.status(500).json({
      status: "error",
      message: "Konfigurasi environment server belum lengkap.",
      missing,
    });
  }

  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "postgresql", googleLogin: Boolean(googleWebClientId) });
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Tidak bisa terhubung ke PostgreSQL.",
      detail: error.message,
    });
  }
});

app.post("/api/auth/register", async (req, res, next) => {
  const email = normalizeEmail(req.body.email);
  const password = String(req.body.password || "");
  const motherName = String(req.body.motherName || "").trim();
  const babyName = String(req.body.babyName || "").trim();
  const babyMonths = Number(req.body.babyMonths);
  const targetSessions = Number(req.body.targetSessions || 8);
  const workStatus = String(req.body.workStatus || "Belum bekerja").trim();

  if (!validEmail(email) || password.length < 6 || !motherName || !babyName || babyMonths < 0 || targetSessions < 1) {
    return res.status(400).json({ message: "Data pendaftaran belum lengkap atau tidak valid." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const passwordHash = await bcrypt.hash(password, 12);
    const userResult = await client.query(
      "INSERT INTO users(email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [email, passwordHash],
    );
    const user = userResult.rows[0];
    const profileResult = await client.query(
      `INSERT INTO profiles(user_id, mother_name, baby_name, baby_months, target_sessions, work_status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING mother_name, baby_name, baby_months, target_sessions, work_status, confidence`,
      [user.id, motherName, babyName, babyMonths, targetSessions, workStatus],
    );
    await client.query("COMMIT");
    res.status(201).json({ token: issueToken(user.id), user: publicUser({ ...user, ...profileResult.rows[0] }) });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") return res.status(409).json({ message: "Email sudah terdaftar." });
    next(error);
  } finally {
    client.release();
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || "");
    const result = await pool.query(
      `SELECT u.id, u.email, u.password_hash, p.mother_name, p.baby_name, p.baby_months,
              p.target_sessions, p.work_status, p.confidence
       FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.email = $1`,
      [email],
    );
    const user = result.rows[0];
    if (user && !user.password_hash) {
      return res.status(401).json({ message: "Akun ini terdaftar dengan Google. Silakan masuk dengan Google." });
    }
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ message: "Email atau password salah." });
    }
    res.json({ token: issueToken(user.id), user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/google", async (req, res, next) => {
  try {
    const idToken = String(req.body.idToken || "");
    if (!idToken) return res.status(400).json({ message: "Token Google diperlukan." });

    const googleUser = await verifyGoogleIdToken(idToken);
    const motherName = String(req.body.motherName || googleUser.name || "").trim();
    const babyName = String(req.body.babyName || "").trim();
    const babyMonths = Number(req.body.babyMonths || 0);
    const targetSessions = Number(req.body.targetSessions || 8);
    const workStatus = String(req.body.workStatus || "Belum bekerja").trim();

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      let result = await client.query(
        `SELECT u.id, u.email, u.google_sub, p.mother_name, p.baby_name, p.baby_months,
                p.target_sessions, p.work_status, p.confidence
         FROM users u LEFT JOIN profiles p ON p.user_id = u.id
         WHERE u.google_sub = $1 OR u.email = $2
         ORDER BY CASE WHEN u.google_sub = $1 THEN 0 ELSE 1 END
         LIMIT 1`,
        [googleUser.sub, googleUser.email],
      );
      let user = result.rows[0];

      if (!user && !hasProfileInput(req.body)) {
        await client.query("ROLLBACK");
        return res.status(428).json({
          message: "Lengkapi data ibu dan bayi untuk membuat akun Google baru.",
          needsProfileSetup: true,
          email: googleUser.email,
          motherName: googleUser.name,
        });
      }

      if (!user) {
        const userResult = await client.query(
          `INSERT INTO users(email, password_hash, auth_provider, google_sub)
           VALUES ($1, NULL, 'google', $2)
           RETURNING id, email`,
          [googleUser.email, googleUser.sub],
        );
        const profileResult = await client.query(
          `INSERT INTO profiles(user_id, mother_name, baby_name, baby_months, target_sessions, work_status)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING mother_name, baby_name, baby_months, target_sessions, work_status, confidence`,
          [userResult.rows[0].id, motherName, babyName, babyMonths, targetSessions, workStatus],
        );
        user = { ...userResult.rows[0], ...profileResult.rows[0] };
      } else {
        if (!user.google_sub) {
          await client.query(
            "UPDATE users SET google_sub = $1, auth_provider = 'google', updated_at = NOW() WHERE id = $2",
            [googleUser.sub, user.id],
          );
        }

        if (!user.mother_name) {
          if (!hasProfileInput(req.body)) {
            await client.query("ROLLBACK");
            return res.status(428).json({
              message: "Lengkapi data ibu dan bayi untuk mengaktifkan akun Google.",
              needsProfileSetup: true,
              email: googleUser.email,
              motherName: googleUser.name,
            });
          }
          const profileResult = await client.query(
            `INSERT INTO profiles(user_id, mother_name, baby_name, baby_months, target_sessions, work_status)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING mother_name, baby_name, baby_months, target_sessions, work_status, confidence`,
            [user.id, motherName, babyName, babyMonths, targetSessions, workStatus],
          );
          user = { ...user, ...profileResult.rows[0] };
        }
      }

      await client.query("COMMIT");
      res.json({ token: issueToken(user.id), user: publicUser(user) });
    } catch (error) {
      await client.query("ROLLBACK");
      next(error);
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
});

app.get("/api/me", auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, p.mother_name, p.baby_name, p.baby_months,
              p.target_sessions, p.work_status, p.confidence
       FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.id = $1`,
      [req.userId],
    );
    if (!result.rows[0]) return res.status(404).json({ message: "Pengguna tidak ditemukan." });
    res.json({ user: publicUser(result.rows[0]) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/activities", auth, async (req, res, next) => {
  try {
    const { activityType, durationMinutes, volumeMl, barrier, confidence } = req.body;
    const result = await pool.query(
      `INSERT INTO activities(user_id, activity_type, duration_minutes, volume_ml, barrier, confidence)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.userId, activityType, Number(durationMinutes || 0), volumeMl === "" || volumeMl == null ? null : Number(volumeMl), barrier || "Tidak Ada", Number(confidence)],
    );
    await pool.query("UPDATE profiles SET confidence = $1, updated_at = NOW() WHERE user_id = $2", [Number(confidence), req.userId]);
    res.status(201).json({ activity: result.rows[0] });
  } catch (error) {
    if (error.code === "23514") return res.status(400).json({ message: "Data aktivitas tidak valid." });
    next(error);
  }
});

app.get("/api/activities/today", auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM activities
       WHERE user_id = $1 AND occurred_at >= ${startOfTodaySql}
       ORDER BY occurred_at DESC`,
      [req.userId, appTimezone],
    );
    res.json({ activities: result.rows });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/activities/today", auth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `DELETE FROM activities WHERE user_id = $1 AND occurred_at >= ${startOfTodaySql}`,
      [req.userId, appTimezone],
    );
    res.json({ deleted: result.rowCount });
  } catch (error) {
    next(error);
  }
});

app.use("/api", (_req, res) => {
  res.status(404).json({ message: "Endpoint tidak ditemukan." });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(error.status || 500).json({ message: error.status ? error.message : "Terjadi kesalahan pada server." });
});

async function start() {
  // Hosting seperti Hostinger tidak selalu menyediakan terminal, jadi tabel dibuat saat server menyala.
  if (process.env.AUTO_MIGRATE !== "false" && process.env.DATABASE_URL) {
    try {
      await runMigrations(pool);
      console.log("Migrasi PostgreSQL selesai.");
    } catch (error) {
      console.error("Migrasi PostgreSQL gagal:", error.message);
    }
  }
  app.listen(port, "0.0.0.0", () => {
    console.log(`LactaSmart berjalan di http://0.0.0.0:${port}`);
  });
}

if (process.env.VERCEL !== "1") {
  start();
}

export default app;
