import { Router, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { config } from "../config.js";
import { query } from "../db/pool.js";
import { HttpError, intParam, parse, requireAuth, uid } from "../middleware/http.js";
import { aiAvailable } from "../services/ai.js";
import { activeProvider, detectLang, lookupWord, MAX_TRANSLATE_CHARS, translate } from "../services/translator.js";

export const learnerRouter = Router();

/** Public: lets the UI show which features are live. Mounted before the auth-protected routers. */
export function metaHandler(_req: Request, res: Response) {
  res.json({
    ai: aiAvailable(),
    translationProvider: activeProvider(),
    discordInviteUrl: config.discordInviteUrl || null,
  });
}

learnerRouter.use(requireAuth);

const translateLimiter = rateLimit({
  windowMs: 60_000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `t${req.userId ?? "anon"}`,
  message: { error: "Too many translation requests — please slow down." },
});

// ───────────────────────── Translation ─────────────────────────

learnerRouter.get("/translate/word", translateLimiter, async (req, res) => {
  const { w } = parse(z.object({ w: z.string().trim().min(1).max(80) }), req.query);
  res.json(await lookupWord(w));
});

learnerRouter.post("/translate", translateLimiter, async (req, res) => {
  const body = parse(
    z.object({
      text: z.string().trim().min(1, "Enter some text to translate").max(MAX_TRANSLATE_CHARS),
      source: z.enum(["fr", "en", "auto"]).default("auto"),
      target: z.enum(["fr", "en"]).optional(),
      save: z.boolean().default(false),
    }),
    req.body,
  );
  const source = body.source === "auto" ? detectLang(body.text) : body.source;
  const target = body.target ?? (source === "fr" ? "en" : "fr");
  const result = await translate(body.text, source, target);
  if (body.save) {
    await query(
      "INSERT INTO translation_history (user_id, source_text, translated, source_lang, target_lang) VALUES ($1,$2,$3,$4,$5)",
      [uid(req), body.text, result.text, source, target],
    );
  }
  res.json({ translation: result.text, source, target, provider: result.provider });
});

learnerRouter.get("/translate/history", async (req, res) => {
  const { rows } = await query(
    "SELECT id, source_text, translated, source_lang, target_lang, created_at FROM translation_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
    [uid(req)],
  );
  res.json({ history: rows });
});

learnerRouter.delete("/translate/history/:id", async (req, res) => {
  await query("DELETE FROM translation_history WHERE id = $1 AND user_id = $2", [intParam(req.params.id), uid(req)]);
  res.json({ ok: true });
});

learnerRouter.delete("/translate/history", async (req, res) => {
  await query("DELETE FROM translation_history WHERE user_id = $1", [uid(req)]);
  res.json({ ok: true });
});

// ───────────────────────── Vocabulary ─────────────────────────

const REVIEW_INTERVAL_DAYS = [0, 1, 2, 4, 7, 14, 30];

learnerRouter.get("/vocabulary", async (req, res) => {
  const { rows } = await query(
    `SELECT id, word_fr, word_en, context_fr, notes, mastery, review_count, next_review, created_at,
            (next_review <= NOW()) AS due
       FROM saved_words WHERE user_id = $1 ORDER BY created_at DESC`,
    [uid(req)],
  );
  res.json({ words: rows });
});

learnerRouter.post("/vocabulary", async (req, res) => {
  const body = parse(
    z.object({
      word_fr: z.string().trim().min(1).max(200),
      word_en: z.string().trim().min(1).max(300),
      context_fr: z.string().trim().max(1000).default(""),
      notes: z.string().trim().max(1000).default(""),
    }),
    req.body,
  );
  const { rows } = await query(
    `INSERT INTO saved_words (user_id, word_fr, word_en, context_fr, notes)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (user_id, word_fr) DO UPDATE SET word_en = EXCLUDED.word_en,
       context_fr = CASE WHEN EXCLUDED.context_fr <> '' THEN EXCLUDED.context_fr ELSE saved_words.context_fr END
     RETURNING *`,
    [uid(req), body.word_fr, body.word_en, body.context_fr, body.notes],
  );
  res.status(201).json({ word: rows[0] });
});

learnerRouter.patch("/vocabulary/:id", async (req, res) => {
  const body = parse(
    z.object({ word_en: z.string().trim().min(1).max(300), notes: z.string().trim().max(1000) }).partial(),
    req.body,
  );
  const { rows } = await query(
    `UPDATE saved_words SET word_en = COALESCE($3, word_en), notes = COALESCE($4, notes)
      WHERE id = $1 AND user_id = $2 RETURNING *`,
    [intParam(req.params.id), uid(req), body.word_en ?? null, body.notes ?? null],
  );
  if (!rows[0]) throw new HttpError(404, "Word not found");
  res.json({ word: rows[0] });
});

learnerRouter.post("/vocabulary/:id/review", async (req, res) => {
  const { knew } = parse(z.object({ knew: z.boolean() }), req.body);
  const current = await query<{ mastery: number }>("SELECT mastery FROM saved_words WHERE id = $1 AND user_id = $2", [
    intParam(req.params.id),
    uid(req),
  ]);
  if (!current.rows[0]) throw new HttpError(404, "Word not found");
  const mastery = knew ? Math.min(6, current.rows[0].mastery + 1) : Math.max(0, current.rows[0].mastery - 1);
  const interval = knew ? `${REVIEW_INTERVAL_DAYS[mastery]} days` : "10 minutes";
  const { rows } = await query(
    `UPDATE saved_words SET mastery = $3, review_count = review_count + 1, next_review = NOW() + $4::interval
      WHERE id = $1 AND user_id = $2 RETURNING *`,
    [intParam(req.params.id), uid(req), mastery, interval],
  );
  res.json({ word: rows[0] });
});

learnerRouter.delete("/vocabulary/:id", async (req, res) => {
  await query("DELETE FROM saved_words WHERE id = $1 AND user_id = $2", [intParam(req.params.id), uid(req)]);
  res.json({ ok: true });
});

// ───────────────────────── Dashboard ─────────────────────────

learnerRouter.get("/dashboard", async (req, res) => {
  const userId = uid(req);
  const [user, today, totals, modules, courses, week, recent, nextLesson, words] = await Promise.all([
    query(
      `SELECT name, level, target_exam, target_level, exam_date, daily_goal_minutes,
              CASE WHEN last_active_date >= CURRENT_DATE - 1 THEN streak ELSE 0 END AS streak
         FROM users WHERE id = $1`,
      [userId],
    ),
    query("SELECT minutes, xp FROM study_days WHERE user_id = $1 AND day = CURRENT_DATE", [userId]),
    query(
      `SELECT
         (SELECT COALESCE(SUM(xp),0) FROM study_days WHERE user_id = $1)::int AS xp,
         (SELECT COALESCE(SUM(minutes),0) FROM study_days WHERE user_id = $1)::int AS minutes,
         (SELECT COUNT(*) FROM progress WHERE user_id = $1 AND item_type = 'lesson')::int AS lessons_completed,
         (SELECT COUNT(*) FROM lessons)::int AS lessons_total,
         (SELECT COUNT(*) FROM progress WHERE user_id = $1 AND item_type = 'quiz')::int AS quizzes_completed,
         (SELECT COUNT(*) FROM quizzes)::int AS quizzes_total,
         (SELECT COUNT(*) FROM attempts WHERE user_id = $1)::int AS attempts`,
      [userId],
    ),
    query(
      `SELECT e.module, COUNT(e.id)::int AS total, COUNT(p.item_id)::int AS completed,
              ROUND(AVG(p.best_score))::int AS avg_score
         FROM exercises e
         LEFT JOIN progress p ON p.item_type = 'exercise' AND p.item_id = e.id AND p.user_id = $1
        GROUP BY e.module`,
      [userId],
    ),
    query(
      `SELECT c.slug, c.title, c.title_fr, c.level, c.color, COUNT(l.id)::int AS total, COUNT(p.item_id)::int AS completed
         FROM courses c
         JOIN lessons l ON l.course_id = c.id
         LEFT JOIN progress p ON p.item_type = 'lesson' AND p.item_id = l.id AND p.user_id = $1
        GROUP BY c.id ORDER BY c.sort_order`,
      [userId],
    ),
    query(
      `SELECT d::date AS day, COALESCE(s.minutes, 0)::int AS minutes, COALESCE(s.xp, 0)::int AS xp
         FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, '1 day') d
         LEFT JOIN study_days s ON s.user_id = $1 AND s.day = d::date
        ORDER BY d`,
      [userId],
    ),
    query(
      "SELECT id, item_type, module, title, score, created_at FROM attempts WHERE user_id = $1 ORDER BY created_at DESC LIMIT 6",
      [userId],
    ),
    query(
      `SELECT l.slug, l.title, l.title_fr, l.duration_min, c.title AS course_title, c.slug AS course_slug
         FROM lessons l JOIN courses c ON c.id = l.course_id
        WHERE NOT EXISTS (SELECT 1 FROM progress p WHERE p.user_id = $1 AND p.item_type = 'lesson' AND p.item_id = l.id)
        ORDER BY c.sort_order, l.sort_order LIMIT 1`,
      [userId],
    ),
    query(
      "SELECT COUNT(*)::int AS saved, COUNT(*) FILTER (WHERE next_review <= NOW())::int AS due FROM saved_words WHERE user_id = $1",
      [userId],
    ),
  ]);

  const moduleOrder = ["reading", "listening", "writing", "speaking"];
  res.json({
    user: user.rows[0],
    today: today.rows[0] ?? { minutes: 0, xp: 0 },
    totals: totals.rows[0],
    modules: moduleOrder.map(
      (m) => modules.rows.find((r) => r.module === m) ?? { module: m, total: 0, completed: 0, avg_score: null },
    ),
    courses: courses.rows,
    week: week.rows,
    recent: recent.rows,
    nextLesson: nextLesson.rows[0] ?? null,
    words: words.rows[0],
  });
});

// ───────────────────────── History ─────────────────────────

learnerRouter.get("/history", async (req, res) => {
  const q = parse(
    z.object({
      type: z.enum(["lesson", "exercise", "quiz"]).optional(),
      module: z.enum(["reading", "writing", "listening", "speaking"]).optional(),
      page: z.coerce.number().int().min(1).default(1),
    }),
    req.query,
  );
  const pageSize = 20;
  const params = [uid(req), q.type ?? null, q.module ?? null];
  const where = "user_id = $1 AND ($2::text IS NULL OR item_type = $2) AND ($3::text IS NULL OR module = $3)";
  const [items, count] = await Promise.all([
    query(
      `SELECT id, item_type, item_id, module, title, score, duration_sec, created_at
         FROM attempts WHERE ${where} ORDER BY created_at DESC LIMIT ${pageSize} OFFSET ${(q.page - 1) * pageSize}`,
      params,
    ),
    query(`SELECT COUNT(*)::int AS n FROM attempts WHERE ${where}`, params),
  ]);
  res.json({ items: items.rows, total: count.rows[0].n, page: q.page, pageSize });
});

learnerRouter.get("/history/:id", async (req, res) => {
  const { rows } = await query("SELECT * FROM attempts WHERE id = $1 AND user_id = $2", [intParam(req.params.id), uid(req)]);
  if (!rows[0]) throw new HttpError(404, "Attempt not found");
  const a = rows[0];
  const table = a.item_type === "lesson" ? "lessons" : a.item_type === "quiz" ? "quizzes" : "exercises";
  const item = await query(`SELECT slug FROM ${table} WHERE id = $1`, [a.item_id]);
  res.json({ attempt: { ...a, item_slug: item.rows[0]?.slug ?? null } });
});

learnerRouter.delete("/history/:id", async (req, res) => {
  await query("DELETE FROM attempts WHERE id = $1 AND user_id = $2", [intParam(req.params.id), uid(req)]);
  res.json({ ok: true });
});
