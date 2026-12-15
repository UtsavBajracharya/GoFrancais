// Seeds (upserts) all learning content. Safe to re-run: rows are matched by slug,
// so IDs — and therefore learner progress — are preserved.
import { pool, withTransaction } from "./pool.js";
import { generalCourses } from "./seed/courses-general.js";
import { examCourses } from "./seed/courses-exam.js";
import { readingExercises, listeningExercises } from "./seed/exercises-reading-listening.js";
import { writingExercises, speakingExercises } from "./seed/exercises-writing-speaking.js";
import { quizzes } from "./seed/quizzes.js";
import { resources } from "./seed/resources.js";
import { glossary } from "./seed/glossary.js";

/** Turn "le pain", "l'eau", "fatigué(e)" into a glossary headword. */
function headword(fr: string): string | null {
  let w = fr.toLowerCase().trim();
  w = w.replace(/\(.*?\)/g, "").trim();
  w = w.replace(/^(le|la|les|un|une|des)\s+/, "").replace(/^l['’]/, "");
  if (!w || /\s|\/|…|\?|!/.test(w)) return null; // single words only
  return w;
}

async function main() {
  const courses = [...generalCourses, ...examCourses];
  const exercises = [...readingExercises, ...listeningExercises, ...writingExercises, ...speakingExercises];

  await withTransaction(async (db) => {
    for (const [ci, c] of courses.entries()) {
      const { rows } = await db.query(
        `INSERT INTO courses (slug, title, title_fr, description, level, category, color, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (slug) DO UPDATE SET title=$2, title_fr=$3, description=$4, level=$5,
           category=$6, color=$7, sort_order=$8
         RETURNING id`,
        [c.slug, c.title, c.title_fr, c.description, c.level, c.category, c.color, ci],
      );
      const courseId = rows[0].id as number;
      for (const [li, l] of c.lessons.entries()) {
        await db.query(
          `INSERT INTO lessons (course_id, slug, title, title_fr, summary, duration_min, sort_order, content)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
           ON CONFLICT (slug) DO UPDATE SET course_id=$1, title=$3, title_fr=$4, summary=$5,
             duration_min=$6, sort_order=$7, content=$8`,
          [courseId, l.slug, l.title, l.title_fr, l.summary, l.duration_min, li, JSON.stringify(l.content)],
        );
      }
    }

    for (const [i, e] of exercises.entries()) {
      await db.query(
        `INSERT INTO exercises (slug, module, kind, title, title_fr, description, level, exam, duration_min, sort_order, content)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (slug) DO UPDATE SET module=$2, kind=$3, title=$4, title_fr=$5, description=$6,
           level=$7, exam=$8, duration_min=$9, sort_order=$10, content=$11`,
        [e.slug, e.module, e.kind, e.title, e.title_fr, e.description, e.level, e.exam, e.duration_min, i, JSON.stringify(e.content)],
      );
    }

    for (const [i, q] of quizzes.entries()) {
      await db.query(
        `INSERT INTO quizzes (slug, title, title_fr, description, level, category, exam, time_limit_sec, sort_order, questions)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         ON CONFLICT (slug) DO UPDATE SET title=$2, title_fr=$3, description=$4, level=$5, category=$6,
           exam=$7, time_limit_sec=$8, sort_order=$9, questions=$10`,
        [q.slug, q.title, q.title_fr, q.description, q.level, q.category, q.exam, q.time_limit_sec, i, JSON.stringify(q.questions)],
      );
    }

    for (const [i, r] of resources.entries()) {
      await db.query(
        `INSERT INTO resources (slug, title, title_fr, description, category, level, read_min, sort_order, body)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (slug) DO UPDATE SET title=$2, title_fr=$3, description=$4, category=$5, level=$6,
           read_min=$7, sort_order=$8, body=$9`,
        [r.slug, r.title, r.title_fr, r.description, r.category, r.level, r.read_min, i, r.body],
      );
    }

    // Glossary: curated common words + every single-word lesson vocabulary item.
    const entries = new Map<string, { translation: string; pos: string }>();
    for (const c of courses)
      for (const l of c.lessons)
        for (const v of l.content.vocabulary) {
          const w = headword(v.fr);
          if (w) entries.set(w, { translation: v.en, pos: v.pos ?? "" });
        }
    for (const g of glossary) entries.set(g.word, { translation: g.translation, pos: g.pos });

    for (const [word, { translation, pos }] of entries) {
      await db.query(
        `INSERT INTO glossary (word, translation, pos) VALUES ($1,$2,$3)
         ON CONFLICT (word) DO UPDATE SET translation=$2, pos=$3`,
        [word, translation, pos],
      );
    }

    console.log(
      `[seed] ${courses.length} courses, ${courses.reduce((n, c) => n + c.lessons.length, 0)} lessons, ` +
        `${exercises.length} exercises, ${quizzes.length} quizzes, ${resources.length} resources, ${entries.size} glossary words`,
    );
  });
}

main()
  .catch((err) => {
    console.error("[seed] failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
