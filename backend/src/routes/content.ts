import { Router } from "express";
import { z } from "zod";
import { query } from "../db/pool.js";
import { HttpError, parse, requireAuth, uid } from "../middleware/http.js";
import { recordActivity } from "../services/activity.js";

export const contentRouter = Router();
contentRouter.use(requireAuth);

// ───────────────────────── Courses ─────────────────────────

contentRouter.get("/courses", async (req, res) => {
  const { rows } = await query(
    `SELECT c.id, c.slug, c.title, c.title_fr, c.description, c.level, c.category, c.color,
            COUNT(l.id)::int AS lesson_count,
            COALESCE(SUM(l.duration_min), 0)::int AS total_minutes,
            COUNT(p.item_id)::int AS completed_count
       FROM courses c
       LEFT JOIN lessons l ON l.course_id = c.id
       LEFT JOIN progress p ON p.item_type = 'lesson' AND p.item_id = l.id AND p.user_id = $1
      GROUP BY c.id
      ORDER BY c.sort_order`,
    [uid(req)],
  );
  res.json({ courses: rows });
});

contentRouter.get("/courses/:slug", async (req, res) => {
  const course = await query("SELECT id, slug, title, title_fr, description, level, category, color FROM courses WHERE slug = $1", [req.params.slug]);
  if (!course.rows[0]) throw new HttpError(404, "Course not found");
  const lessons = await query(
    `SELECT l.id, l.slug, l.title, l.title_fr, l.summary, l.duration_min,
            (p.item_id IS NOT NULL) AS completed, p.best_score
       FROM lessons l
       LEFT JOIN progress p ON p.item_type = 'lesson' AND p.item_id = l.id AND p.user_id = $2
      WHERE l.course_id = $1
      ORDER BY l.sort_order`,
    [course.rows[0].id, uid(req)],
  );
  res.json({ course: course.rows[0], lessons: lessons.rows });
});

// ───────────────────────── Lessons ─────────────────────────

contentRouter.get("/lessons/:slug", async (req, res) => {
  const { rows } = await query(
    `SELECT l.id, l.slug, l.title, l.title_fr, l.summary, l.duration_min, l.sort_order, l.content, l.course_id,
            c.slug AS course_slug, c.title AS course_title, c.level AS course_level,
            (p.item_id IS NOT NULL) AS completed, p.best_score
       FROM lessons l
       JOIN courses c ON c.id = l.course_id
       LEFT JOIN progress p ON p.item_type = 'lesson' AND p.item_id = l.id AND p.user_id = $2
      WHERE l.slug = $1`,
    [req.params.slug, uid(req)],
  );
  const lesson = rows[0];
  if (!lesson) throw new HttpError(404, "Lesson not found");
  const siblings = await query("SELECT slug, title, sort_order FROM lessons WHERE course_id = $1 ORDER BY sort_order", [lesson.course_id]);
  const idx = siblings.rows.findIndex((s) => s.slug === lesson.slug);
  res.json({
    lesson,
    prev: idx > 0 ? siblings.rows[idx - 1] : null,
    next: idx < siblings.rows.length - 1 ? siblings.rows[idx + 1] : null,
    position: idx + 1,
    total: siblings.rows.length,
  });
});

contentRouter.post("/lessons/:slug/complete", async (req, res) => {
  const body = parse(
    z.object({ score: z.number().min(0).max(100).nullable().optional(), durationSec: z.number().int().min(0).max(86_400).optional() }),
    req.body ?? {},
  );
  const { rows } = await query("SELECT id, title FROM lessons WHERE slug = $1", [req.params.slug]);
  if (!rows[0]) throw new HttpError(404, "Lesson not found");
  const result = await recordActivity(uid(req), {
    itemType: "lesson",
    itemId: rows[0].id,
    title: rows[0].title,
    score: body.score ?? null,
    durationSec: body.durationSec ?? null,
  });
  res.json({ ok: true, ...result });
});

// ───────────────────────── Resources ─────────────────────────

contentRouter.get("/resources", async (_req, res) => {
  const { rows } = await query(
    "SELECT id, slug, title, title_fr, description, category, level, read_min FROM resources ORDER BY sort_order",
  );
  res.json({ resources: rows });
});

contentRouter.get("/resources/:slug", async (req, res) => {
  const { rows } = await query("SELECT * FROM resources WHERE slug = $1", [req.params.slug]);
  if (!rows[0]) throw new HttpError(404, "Document not found");
  res.json({ resource: rows[0] });
});
