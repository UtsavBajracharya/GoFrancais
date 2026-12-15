import bcrypt from "bcryptjs";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { query, withTransaction } from "../db/pool.js";
import { HttpError, parse, requireAuth, signToken, uid } from "../middleware/http.js";

export const accountRouter = Router();

const USER_COLUMNS = `id, name, email, level, target_exam, target_level, exam_date, native_language,
  daily_goal_minutes, bio, show_translations, speech_rate, streak, last_active_date, created_at, updated_at`;

const levelEnum = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
const examEnum = z.enum(["TCF", "TEF", "none"]);
const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(200);
const password = z.string().min(8, "Password must be at least 8 characters").max(200);

const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many attempts. Please wait a few minutes and try again." },
});

async function getUser(id: number) {
  const { rows } = await query(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]);
  if (!rows[0]) throw new HttpError(404, "Account not found");
  return rows[0];
}

accountRouter.post("/auth/register", authLimiter, async (req, res) => {
  const body = parse(
    z.object({
      name: z.string().trim().min(1, "Name is required").max(100),
      email,
      password,
      level: levelEnum.default("A1"),
      target_exam: examEnum.default("TCF"),
    }),
    req.body,
  );
  const existing = await query("SELECT 1 FROM users WHERE email = $1", [body.email]);
  if (existing.rowCount) throw new HttpError(409, "An account with this email already exists.");

  const hash = await bcrypt.hash(body.password, 12);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, level, target_exam)
     VALUES ($1,$2,$3,$4,$5) RETURNING ${USER_COLUMNS}`,
    [body.name, body.email, hash, body.level, body.target_exam],
  );
  res.status(201).json({ token: signToken(rows[0].id), user: rows[0] });
});

accountRouter.post("/auth/login", authLimiter, async (req, res) => {
  const body = parse(z.object({ email, password: z.string().min(1, "Password is required") }), req.body);
  const { rows } = await query<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM users WHERE email = $1",
    [body.email],
  );
  const ok = rows[0] && (await bcrypt.compare(body.password, rows[0].password_hash));
  if (!ok) throw new HttpError(401, "Incorrect email or password.");
  res.json({ token: signToken(rows[0].id), user: await getUser(rows[0].id) });
});

accountRouter.get("/me", requireAuth, async (req, res) => {
  res.json({ user: await getUser(uid(req)) });
});

accountRouter.patch("/me", requireAuth, async (req, res) => {
  const body = parse(
    z
      .object({
        name: z.string().trim().min(1).max(100),
        email,
        level: levelEnum,
        target_exam: examEnum,
        target_level: levelEnum,
        exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").nullable(),
        native_language: z.string().trim().max(60),
        daily_goal_minutes: z.number().int().min(5).max(240),
        bio: z.string().max(500),
        show_translations: z.boolean(),
        speech_rate: z.number().min(0.5).max(1.5),
      })
      .partial()
      .strict(),
    req.body,
  );
  const entries = Object.entries(body);
  if (!entries.length) throw new HttpError(400, "Nothing to update");

  if (body.email) {
    const clash = await query("SELECT 1 FROM users WHERE email = $1 AND id <> $2", [body.email, uid(req)]);
    if (clash.rowCount) throw new HttpError(409, "That email is already used by another account.");
  }

  // Column names come from the strict zod schema above, never from raw user input.
  const sets = entries.map(([k], i) => `${k} = $${i + 2}`).join(", ");
  const { rows } = await query(
    `UPDATE users SET ${sets}, updated_at = NOW() WHERE id = $1 RETURNING ${USER_COLUMNS}`,
    [uid(req), ...entries.map(([, v]) => v)],
  );
  res.json({ user: rows[0] });
});

accountRouter.patch("/me/password", requireAuth, async (req, res) => {
  const body = parse(z.object({ current_password: z.string().min(1), new_password: password }), req.body);
  const { rows } = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [uid(req)]);
  if (!rows[0] || !(await bcrypt.compare(body.current_password, rows[0].password_hash))) {
    throw new HttpError(400, "Your current password is incorrect.");
  }
  await query("UPDATE users SET password_hash = $2, updated_at = NOW() WHERE id = $1", [uid(req), await bcrypt.hash(body.new_password, 12)]);
  res.json({ ok: true });
});

accountRouter.post("/me/reset-progress", requireAuth, async (req, res) => {
  const userId = uid(req);
  await withTransaction(async (db) => {
    await db.query("DELETE FROM progress WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM attempts WHERE user_id = $1", [userId]);
    await db.query("DELETE FROM study_days WHERE user_id = $1", [userId]);
    await db.query("UPDATE users SET streak = 0, last_active_date = NULL WHERE id = $1", [userId]);
  });
  res.json({ ok: true });
});

accountRouter.delete("/me", requireAuth, async (req, res) => {
  const body = parse(z.object({ password: z.string().min(1, "Password is required") }), req.body);
  const { rows } = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [uid(req)]);
  if (!rows[0] || !(await bcrypt.compare(body.password, rows[0].password_hash))) {
    throw new HttpError(400, "Password is incorrect.");
  }
  await query("DELETE FROM users WHERE id = $1", [uid(req)]);
  res.json({ ok: true });
});
