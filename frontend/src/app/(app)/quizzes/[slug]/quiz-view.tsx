"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, HelpCircle, Play, Send, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { QuestionCard } from "@/components/QuestionCard";
import { Button, Card, cn, ErrorBox, ExamBadge, LevelBadge, PageLoader, ProgressBar } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { GradedQuestion, PublicQuestion, QuizSummary } from "@/lib/types";
import { ResultBanner } from "@/components/practice";

interface Quiz extends Omit<QuizSummary, "question_count" | "completed" | "best_score" | "attempts"> {
  questions: PublicQuestion[];
}

interface QuizResult {
  score: number;
  correct: number;
  total: number;
  results: GradedQuestion[];
  xp: number;
}

function fmt(sec: number) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

export function QuizView() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useApi<{ quiz: Quiz }>(`/quizzes/${slug}`);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [remaining, setRemaining] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const startedAt = useRef(0);

  const quiz = data?.quiz;

  const submit = useCallback(async () => {
    if (!quiz) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await api<QuizResult>(`/quizzes/${quiz.slug}/submit`, {
        body: { answers: quiz.questions.map((q) => answers[q.id] ?? null), durationSec: Math.round((Date.now() - startedAt.current) / 1000) },
      });
      setResult(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }, [quiz, answers]);

  // Timer: ticks while the quiz is running.
  useEffect(() => {
    if (!started || result || !quiz) return;
    const id = setInterval(() => {
      const secs = Math.floor((Date.now() - startedAt.current) / 1000);
      setElapsed(secs);
      if (quiz.time_limit_sec) setRemaining(Math.max(0, quiz.time_limit_sec - secs));
    }, 500);
    return () => clearInterval(id);
  }, [started, result, quiz]);

  // Auto-submit when time runs out.
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  }, [submit]);
  useEffect(() => {
    if (remaining === 0 && !result && !submitting) void submitRef.current();
  }, [remaining, result, submitting]);

  if (loading && !data) return <PageLoader />;
  if (error || !quiz) return <ErrorBox message={error ?? "Quiz not found"} onRetry={reload} />;

  const begin = () => {
    startedAt.current = Date.now();
    setAnswers({});
    setResult(null);
    setElapsed(0);
    setRemaining(quiz.time_limit_sec ?? null);
    setStarted(true);
  };

  const answered = quiz.questions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== "").length;
  const resultFor = (id: string) => {
    const r = result?.results.find((x) => x.id === id);
    return r ? { correct: r.correct, answer: r.answer, explanation_en: r.explanation_en } : null;
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <Link href="/quizzes" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Quizzes
      </Link>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={quiz.level} />
          <ExamBadge exam={quiz.exam} />
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{quiz.title}</h1>
        <p className="text-lg text-brand-600" lang="fr">
          {quiz.title_fr}
        </p>
        <p className="mt-1 text-slate-600">{quiz.description}</p>
      </div>

      {!started ? (
        <Card className="flex flex-col items-center gap-4 p-8 text-center">
          <div className="flex gap-6 text-sm text-slate-600">
            <span className="flex items-center gap-1.5">
              <HelpCircle className="size-4 text-brand-600" /> {quiz.questions.length} questions
            </span>
            <span className="flex items-center gap-1.5">
              <Timer className="size-4 text-brand-600" /> {quiz.time_limit_sec ? `${Math.round(quiz.time_limit_sec / 60)} minutes` : "No time limit"}
            </span>
          </div>
          <p className="max-w-md text-sm text-slate-500">
            Questions are in French. Tap the translate icon on any question to see it in English. Answers and explanations appear after you submit.
            {quiz.time_limit_sec ? " The quiz submits itself when time runs out." : ""}
          </p>
          <Button size="lg" onClick={begin}>
            <Play className="size-4" /> Start the quiz
          </Button>
        </Card>
      ) : (
        <>
          {result ? (
            <ResultBanner score={result.score} xp={result.xp} detail={`${result.correct} of ${result.total} correct · ${fmt(elapsed)}`} onRetry={begin} next={{ href: "/quizzes", label: "All quizzes" }} />
          ) : (
            <div className="sticky top-16 z-10 -mx-2 rounded-2xl bg-surface/90 px-4 py-3 shadow-sm ring-1 ring-slate-200 backdrop-blur">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-600">
                  {answered}/{quiz.questions.length} answered
                </span>
                <span
                  className={cn(
                    "flex items-center gap-1 font-semibold tabular-nums",
                    remaining !== null && remaining <= 60 ? "text-rose-600" : "text-slate-700",
                  )}
                >
                  <Timer className="size-4" /> {remaining !== null ? `${fmt(remaining)} left` : fmt(elapsed)}
                </span>
              </div>
              <ProgressBar value={(answered / quiz.questions.length) * 100} className="mt-2 h-1.5" />
            </div>
          )}

          <div className="space-y-3">
            {quiz.questions.map((q, i) => (
              <QuestionCard
                key={`${q.id}-${result ? "r" : "a"}`}
                q={q}
                index={i}
                value={answers[q.id] ?? null}
                onChange={result ? undefined : (v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
                result={resultFor(q.id)}
              />
            ))}
          </div>

          {submitError && <ErrorBox message={submitError} />}
          {!result && (
            <div className="flex items-center gap-3">
              <Button size="lg" onClick={submit} loading={submitting}>
                <Send className="size-4" /> Submit quiz
              </Button>
              {answered < quiz.questions.length && <span className="text-sm text-slate-500">Unanswered questions count as wrong.</span>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
