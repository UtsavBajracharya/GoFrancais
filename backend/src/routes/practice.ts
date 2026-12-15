import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { query } from "../db/pool.js";
import { HttpError, parse, requireAuth, uid } from "../middleware/http.js";
import { recordActivity } from "../services/activity.js";
import { evaluateSpeaking, evaluateWriting, speakingReply, type ChatTurn } from "../services/ai.js";
import { countWords, heuristicSpeakingEvaluation, heuristicWritingEvaluation, scriptedSpeakingReply } from "../services/fallback.js";
import { gradeQuestions, publicQuestions, wordDiff } from "../services/grading.js";
import type {
  ListeningComprehensionContent,
  ListeningDictationContent,
  Question,
  ReadingContent,
  SpeakingConversationContent,
  SpeakingPronunciationContent,
  WritingContent,
} from "../types.js";

export const practiceRouter = Router();
practiceRouter.use(requireAuth);

const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 40,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `u${req.userId ?? "anon"}`,
  message: { error: "You're going a bit fast — please wait a moment." },
});

const duration = z.number().int().min(0).max(86_400).optional();

async function loadExercise(slug: string, module?: string) {
  const { rows } = await query("SELECT * FROM exercises WHERE slug = $1", [slug]);
  const ex = rows[0];
  if (!ex || (module && ex.module !== module)) throw new HttpError(404, "Exercise not found");
  return ex;
}

// ───────────────────────── Exercises ─────────────────────────

practiceRouter.get("/exercises", async (req, res) => {
  const filters = parse(
    z.object({
      module: z.enum(["reading", "writing", "listening", "speaking"]).optional(),
      level: z.string().max(4).optional(),
      exam: z.enum(["general", "TCF", "TEF"]).optional(),
    }),
    req.query,
  );
  const { rows } = await query(
    `SELECT e.id, e.slug, e.module, e.kind, e.title, e.title_fr, e.description, e.level, e.exam, e.duration_min,
            (p.item_id IS NOT NULL) AS completed, p.best_score, p.attempts
       FROM exercises e
       LEFT JOIN progress p ON p.item_type = 'exercise' AND p.item_id = e.id AND p.user_id = $1
      WHERE ($2::text IS NULL OR e.module = $2)
        AND ($3::text IS NULL OR e.level = $3)
        AND ($4::text IS NULL OR e.exam = $4)
      ORDER BY e.sort_order`,
    [uid(req), filters.module ?? null, filters.level ?? null, filters.exam ?? null],
  );
  res.json({ exercises: rows });
});

practiceRouter.get("/exercises/:slug", async (req, res) => {
  const ex = await loadExercise(req.params.slug);
  const content = { ...ex.content };
  if (ex.kind === "comprehension") content.questions = publicQuestions(content.questions as Question[]);
  const progress = await query(
    "SELECT best_score, attempts, updated_at FROM progress WHERE user_id = $1 AND item_type = 'exercise' AND item_id = $2",
    [uid(req), ex.id],
  );
  res.json({ exercise: { ...ex, content }, progress: progress.rows[0] ?? null });
});

/** Grade reading/listening comprehension, dictation and pronunciation drills. */
practiceRouter.post("/exercises/:slug/submit", async (req, res) => {
  const ex = await loadExercise(req.params.slug);
  const body = parse(
    z.object({
      answers: z.array(z.union([z.number(), z.string().max(2000), z.null()])).max(50).optional(),
      transcripts: z.array(z.string().max(2000)).max(50).optional(),
      durationSec: duration,
    }),
    req.body,
  );

  let score: number;
  let feedback: Record<string, unknown>;

  if (ex.kind === "comprehension") {
    const content = ex.content as ReadingContent | ListeningComprehensionContent;
    const graded = gradeQuestions(content.questions, body.answers ?? []);
    score = graded.score;
    feedback = graded;
  } else if (ex.kind === "dictation") {
    const content = ex.content as ListeningDictationContent;
    const results = content.sentences.map((s, i) => {
      const given = String(body.answers?.[i] ?? "");
      return { expected: s.fr, translation: s.en, given, ...wordDiff(s.fr, given) };
    });
    score = results.reduce((n, r) => n + r.accuracy, 0) / Math.max(1, results.length);
    feedback = { results };
  } else if (ex.kind === "pronunciation") {
    const content = ex.content as SpeakingPronunciationContent;
    const results = content.sentences.map((s, i) => {
      const given = String(body.transcripts?.[i] ?? "");
      return { expected: s.fr, translation: s.en, given, ...wordDiff(s.fr, given) };
    });
    score = results.reduce((n, r) => n + r.accuracy, 0) / Math.max(1, results.length);
    feedback = { results };
  } else {
    throw new HttpError(400, "Use the writing or speaking endpoints for this exercise.");
  }

  const activity = await recordActivity(uid(req), {
    itemType: "exercise",
    itemId: ex.id,
    module: ex.module,
    title: ex.title,
    score,
    durationSec: body.durationSec,
    response: { answers: body.answers, transcripts: body.transcripts },
    feedback,
  });
  res.json({ score: Math.round(score), feedback, ...activity });
});

// ───────────────────────── Writing ─────────────────────────

practiceRouter.post("/writing/:slug/evaluate", aiLimiter, async (req, res) => {
  const ex = await loadExercise(req.params.slug, "writing");
  const body = parse(
    z.object({ text: z.string().trim().min(1, "Write your answer first").max(6000), durationSec: duration }),
    req.body,
  );
  const c = ex.content as WritingContent;
  const params = {
    taskFr: c.task_fr,
    taskEn: c.task_en,
    format: c.format_en,
    minWords: c.min_words,
    maxWords: c.max_words,
    criteria: c.criteria_en,
    level: ex.level,
    text: body.text,
  };
  const ai = await evaluateWriting(params);
  const evaluation = ai ?? (await heuristicWritingEvaluation(params));
  const feedback = { ...evaluation, word_count: countWords(body.text), source: ai ? "ai" : "heuristic" };

  const activity = await recordActivity(uid(req), {
    itemType: "exercise",
    itemId: ex.id,
    module: "writing",
    title: ex.title,
    score: evaluation.score,
    durationSec: body.durationSec,
    response: { text: body.text },
    feedback,
  });
  res.json({ feedback, ...activity });
});

// ───────────────────────── Speaking ─────────────────────────

const turnsSchema = z
  .array(z.object({ role: z.enum(["bot", "user"]), fr: z.string().max(2000) }))
  .min(1)
  .max(60);

practiceRouter.post("/speaking/:slug/reply", aiLimiter, async (req, res) => {
  const ex = await loadExercise(req.params.slug, "speaking");
  if (ex.kind !== "conversation") throw new HttpError(400, "Not a conversation exercise");
  const { history } = parse(z.object({ history: turnsSchema }), req.body);
  if (history[history.length - 1].role !== "user") throw new HttpError(400, "The last turn must be the learner's.");
  const c = ex.content as SpeakingConversationContent;

  const ai = await speakingReply({
    persona: c.bot_persona,
    scenarioEn: c.scenario_en,
    goalEn: c.goal_en,
    examTaskEn: c.exam_task_en,
    level: ex.level,
    history: history as ChatTurn[],
    maxTurns: c.max_turns,
  });
  const reply = ai ?? (await scriptedSpeakingReply({ history: history as ChatTurn[], script: c.script }));
  res.json({ reply, source: ai ? "ai" : "scripted" });
});

practiceRouter.post("/speaking/:slug/finish", aiLimiter, async (req, res) => {
  const ex = await loadExercise(req.params.slug, "speaking");
  if (ex.kind !== "conversation") throw new HttpError(400, "Not a conversation exercise");
  const body = parse(z.object({ transcript: turnsSchema, durationSec: duration }), req.body);
  if (!body.transcript.some((t) => t.role === "user" && t.fr.trim())) {
    throw new HttpError(400, "Say at least one thing before finishing the session.");
  }
  const c = ex.content as SpeakingConversationContent;
  const ai = await evaluateSpeaking({
    scenarioEn: c.scenario_en,
    goalEn: c.goal_en,
    examTaskEn: c.exam_task_en,
    level: ex.level,
    transcript: body.transcript as ChatTurn[],
  });
  const evaluation = ai ?? heuristicSpeakingEvaluation({ transcript: body.transcript as ChatTurn[], keyPhrases: c.key_phrases, level: ex.level });
  const feedback = { ...evaluation, source: ai ? "ai" : "heuristic" };
  const activity = await recordActivity(uid(req), {
    itemType: "exercise",
    itemId: ex.id,
    module: "speaking",
    title: ex.title,
    score: evaluation.score,
    durationSec: body.durationSec,
    response: { transcript: body.transcript },
    feedback,
  });
  res.json({ feedback, ...activity });
});

// ───────────────────────── Quizzes ─────────────────────────

practiceRouter.get("/quizzes", async (req, res) => {
  const { rows } = await query(
    `SELECT q.id, q.slug, q.title, q.title_fr, q.description, q.level, q.category, q.exam, q.time_limit_sec,
            jsonb_array_length(q.questions) AS question_count,
            (p.item_id IS NOT NULL) AS completed, p.best_score, p.attempts
       FROM quizzes q
       LEFT JOIN progress p ON p.item_type = 'quiz' AND p.item_id = q.id AND p.user_id = $1
      ORDER BY q.sort_order`,
    [uid(req)],
  );
  res.json({ quizzes: rows });
});

practiceRouter.get("/quizzes/:slug", async (req, res) => {
  const { rows } = await query("SELECT * FROM quizzes WHERE slug = $1", [req.params.slug]);
  if (!rows[0]) throw new HttpError(404, "Quiz not found");
  res.json({ quiz: { ...rows[0], questions: publicQuestions(rows[0].questions) } });
});

practiceRouter.post("/quizzes/:slug/submit", async (req, res) => {
  const { rows } = await query("SELECT * FROM quizzes WHERE slug = $1", [req.params.slug]);
  const quiz = rows[0];
  if (!quiz) throw new HttpError(404, "Quiz not found");
  const body = parse(
    z.object({ answers: z.array(z.union([z.number(), z.string().max(500), z.null()])).max(100), durationSec: duration }),
    req.body,
  );
  const graded = gradeQuestions(quiz.questions as Question[], body.answers);
  const activity = await recordActivity(uid(req), {
    itemType: "quiz",
    itemId: quiz.id,
    module: null,
    title: quiz.title,
    score: graded.score,
    durationSec: body.durationSec,
    response: { answers: body.answers },
    feedback: graded,
  });
  res.json({ ...graded, score: Math.round(graded.score), ...activity });
});
