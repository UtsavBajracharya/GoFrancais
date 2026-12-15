import type { Question } from "../types.js";

/** Lowercase, strip accents and punctuation, normalise apostrophes and whitespace. */
export function normalise(s: string, keepAccents = false): string {
  let out = s.toLowerCase().replace(/[’‘`]/g, "'");
  if (!keepAccents) out = out.normalize("NFD").replace(/[̀-ͯ]/g, "");
  return out
    .replace(/œ/g, "oe")
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface GradedQuestion {
  id: string;
  correct: boolean;
  given: number | string | null;
  answer: number | string[];
  explanation_en: string;
}

export function gradeQuestions(questions: Question[], answers: unknown[]): { score: number; correct: number; total: number; results: GradedQuestion[] } {
  const results = questions.map((q, i): GradedQuestion => {
    const given = answers[i] ?? null;
    let correct = false;
    if (q.type === "fill") {
      const accepted = (q.answer as string[]).map((a) => normalise(a));
      correct = typeof given === "string" && accepted.includes(normalise(given));
    } else {
      correct = Number(given) === q.answer && given !== null && given !== "";
    }
    return {
      id: q.id,
      correct,
      given: typeof given === "number" || typeof given === "string" ? given : null,
      answer: q.answer,
      explanation_en: q.explanation_en,
    };
  });
  const correct = results.filter((r) => r.correct).length;
  return { score: questions.length ? (correct / questions.length) * 100 : 0, correct, total: questions.length, results };
}

/** Strip answers/explanations before sending questions to the client. */
export function publicQuestions(questions: Question[]) {
  return questions.map(({ answer: _a, explanation_en: _e, ...rest }) => rest);
}

export type DiffOp = { type: "ok" | "missing" | "extra" | "wrong"; expected?: string; got?: string };

/** Word-level alignment (Levenshtein) between expected and actual text. */
export function wordDiff(expected: string, actual: string): { accuracy: number; ops: DiffOp[] } {
  // Drop standalone punctuation tokens (French puts a space before ? ! : ;).
  const exp = expected.split(/\s+/).filter((w) => normalise(w));
  const expN = exp.map((w) => normalise(w));
  const act = actual.split(/\s+/).filter((w) => normalise(w));
  const actN = act.map((w) => normalise(w));
  const n = expN.length;
  const m = actN.length;
  const dp: number[][] = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (expN[i - 1] === actN[j - 1] ? 0 : 1));

  const ops: DiffOp[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expN[i - 1] === actN[j - 1] && dp[i][j] === dp[i - 1][j - 1]) {
      ops.push({ type: "ok", expected: exp[i - 1], got: act[j - 1] });
      i--; j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      ops.push({ type: "wrong", expected: exp[i - 1], got: act[j - 1] });
      i--; j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      ops.push({ type: "missing", expected: exp[i - 1] });
      i--;
    } else {
      ops.push({ type: "extra", got: act[j - 1] });
      j--;
    }
  }
  ops.reverse();
  const accuracy = n === 0 ? 0 : Math.max(0, 1 - dp[n][m] / Math.max(n, m)) * 100;
  return { accuracy, ops };
}
