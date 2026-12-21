"use client";

import Link from "next/link";
import { BookOpen, CheckCircle2, Clock, GraduationCap } from "lucide-react";
import { useState } from "react";
import { Badge, Card, cn, ErrorBox, PageHeader, PageLoader, ProgressBar } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { CourseSummary } from "@/lib/types";

const COLORS: Record<string, string> = {
  blue: "from-brand-500 to-brand-700",
  emerald: "from-emerald-500 to-emerald-700",
  violet: "from-violet-500 to-violet-700",
  rose: "from-rose-500 to-rose-700",
  amber: "from-amber-500 to-orange-600",
  slate: "from-slate-600 to-slate-800",
};

const FILTERS = [
  { key: "all", label: "All courses" },
  { key: "general", label: "General French" },
  { key: "tcf", label: "TCF Canada" },
  { key: "tef", label: "TEF Canada" },
] as const;

export default function CoursesPage() {
  const { data, error, loading, reload } = useApi<{ courses: CourseSummary[] }>("/courses");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBox message={error ?? "Could not load courses"} onRetry={reload} />;

  const courses = data.courses.filter((c) => filter === "all" || c.category === filter);

  return (
    <>
      <PageHeader
        icon={<GraduationCap className="size-5" />}
        fr="Les cours"
        title="Courses"
        subtitle="Structured lessons from absolute beginner to advanced, plus dedicated TCF and TEF Canada preparation. Every explanation is in English and every French example is translated."
      />
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium ring-1 transition-colors",
              filter === f.key ? "bg-brand-600 text-white ring-brand-600" : "bg-surface text-slate-600 ring-slate-200 hover:bg-slate-50",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((c) => {
          const pct = (c.completed_count / Math.max(1, c.lesson_count)) * 100;
          const done = c.completed_count === c.lesson_count && c.lesson_count > 0;
          return (
            <Link key={c.slug} href={`/courses/${c.slug}`} className="group">
              <Card className="flex h-full flex-col overflow-hidden transition-shadow group-hover:shadow-lg">
                <div className={cn("relative bg-gradient-to-br p-5 text-white", COLORS[c.color] ?? COLORS.blue)}>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">{c.level}</span>
                    {c.category !== "general" && <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold uppercase">{c.category}</span>}
                  </div>
                  <h2 className="mt-6 text-xl font-bold">{c.title}</h2>
                  <p className="text-sm text-white/80" lang="fr">{c.title_fr}</p>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="flex-1 text-sm leading-relaxed text-slate-600">{c.description}</p>
                  <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <BookOpen className="size-3.5" /> {c.lesson_count} lessons
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="size-3.5" /> {c.total_minutes} min
                    </span>
                    {done && (
                      <Badge color="green">
                        <CheckCircle2 className="size-3" /> Completed
                      </Badge>
                    )}
                  </div>
                  <ProgressBar value={pct} className="mt-3" color={done ? "bg-emerald-500" : "bg-brand-500"} />
                  <p className="mt-1.5 text-xs text-slate-500">
                    {c.completed_count}/{c.lesson_count} lessons completed
                  </p>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </>
  );
}
