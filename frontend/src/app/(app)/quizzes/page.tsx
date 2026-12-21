"use client";

import Link from "next/link";
import { CheckCircle2, HelpCircle, ListChecks, Timer } from "lucide-react";
import { useState } from "react";
import { Badge, Card, cn, ErrorBox, ExamBadge, LevelBadge, PageHeader, PageLoader } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { QuizSummary } from "@/lib/types";

const CATEGORIES = [
  { id: "all", label: "All quizzes" },
  { id: "grammar", label: "Grammar" },
  { id: "vocabulary", label: "Vocabulary" },
  { id: "exam", label: "Exam mocks" },
] as const;

export default function QuizzesPage() {
  const { data, error, loading, reload } = useApi<{ quizzes: QuizSummary[] }>("/quizzes");
  const [cat, setCat] = useState<string>("all");
  const list = (data?.quizzes ?? []).filter((q) => cat === "all" || q.category === cat);

  return (
    <div>
      <PageHeader
        title="Quizzes"
        fr="Les quiz"
        subtitle="Test your grammar and vocabulary, or sit a timed mock exam. Every question can be translated, and you'll get an explanation for each answer."
        icon={<ListChecks className="size-5" />}
      />
      <div className="mb-5 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCat(c.id)}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium",
              cat === c.id ? "bg-brand-600 text-white" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((q) => (
            <Link key={q.slug} href={`/quizzes/${q.slug}`} className="group">
              <Card className="flex h-full flex-col p-5 transition-shadow group-hover:shadow-md group-hover:ring-brand-200">
                <div className="flex flex-wrap items-center gap-1.5">
                  <LevelBadge level={q.level} />
                  <ExamBadge exam={q.exam} />
                  {q.category === "exam" && <Badge color="violet">Mock exam</Badge>}
                  {q.completed && (
                    <Badge color="green" className="ml-auto">
                      <CheckCircle2 className="size-3" /> Best {Math.round(q.best_score ?? 0)}%
                    </Badge>
                  )}
                </div>
                <h3 className="mt-3 font-semibold text-slate-900 group-hover:text-brand-700">{q.title}</h3>
                <p className="text-sm text-brand-600" lang="fr">
                  {q.title_fr}
                </p>
                <p className="mt-2 flex-1 text-sm text-slate-600">{q.description}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <HelpCircle className="size-3.5" /> {q.question_count} questions
                  </span>
                  {q.time_limit_sec && (
                    <span className="flex items-center gap-1">
                      <Timer className="size-3.5" /> {Math.round(q.time_limit_sec / 60)} min limit
                    </span>
                  )}
                  {q.attempts ? <span>· {q.attempts} attempts</span> : null}
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
