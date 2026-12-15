import type { PoolClient } from "pg";
import { withTransaction } from "../db/pool.js";

export interface ActivityInput {
  itemType: "lesson" | "exercise" | "quiz";
  itemId: number;
  module?: string | null;
  title: string;
  score?: number | null; // percent 0-100
  durationSec?: number | null;
  response?: unknown;
  feedback?: unknown;
}

function xpFor(input: ActivityInput): number {
  const base = input.itemType === "lesson" ? 20 : 10;
  return base + Math.round((input.score ?? 50) / 10);
}

async function touchStreak(db: PoolClient, userId: number) {
  await db.query(
    `UPDATE users SET
       streak = CASE
         WHEN last_active_date = CURRENT_DATE THEN streak
         WHEN last_active_date = CURRENT_DATE - 1 THEN streak + 1
         ELSE 1 END,
       last_active_date = CURRENT_DATE
     WHERE id = $1`,
    [userId],
  );
}

/** Records an attempt, updates best score/progress, daily study stats and the streak. */
export async function recordActivity(userId: number, input: ActivityInput) {
  return withTransaction(async (db) => {
    const score = input.score === undefined || input.score === null ? null : Math.max(0, Math.min(100, Math.round(input.score)));
    const { rows } = await db.query(
      `INSERT INTO attempts (user_id, item_type, item_id, module, title, score, duration_sec, response, feedback)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING id, created_at`,
      [
        userId,
        input.itemType,
        input.itemId,
        input.module ?? null,
        input.title,
        score,
        input.durationSec ?? null,
        JSON.stringify(input.response ?? {}),
        JSON.stringify(input.feedback ?? {}),
      ],
    );

    await db.query(
      `INSERT INTO progress (user_id, item_type, item_id, status, best_score, last_score, attempts, updated_at)
       VALUES ($1,$2,$3,'completed',$4,$4,1,NOW())
       ON CONFLICT (user_id, item_type, item_id) DO UPDATE SET
         best_score = CASE WHEN progress.best_score IS NULL THEN EXCLUDED.best_score
                           WHEN EXCLUDED.best_score IS NULL THEN progress.best_score
                           ELSE GREATEST(progress.best_score, EXCLUDED.best_score) END,
         last_score = EXCLUDED.last_score,
         attempts = progress.attempts + 1,
         status = 'completed',
         updated_at = NOW()`,
      [userId, input.itemType, input.itemId, score],
    );

    const xp = xpFor({ ...input, score });
    const minutes = Math.max(1, Math.round((input.durationSec ?? 120) / 60));
    await db.query(
      `INSERT INTO study_days (user_id, day, minutes, xp) VALUES ($1, CURRENT_DATE, $2, $3)
       ON CONFLICT (user_id, day) DO UPDATE SET minutes = study_days.minutes + $2, xp = study_days.xp + $3`,
      [userId, minutes, xp],
    );

    await touchStreak(db, userId);
    return { attemptId: rows[0].id as number, createdAt: rows[0].created_at as string, xp };
  });
}
