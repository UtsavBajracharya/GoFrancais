"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle, Clock, PlayCircle } from "lucide-react";
import { Badge, Card, ErrorBox, LinkButton, PageLoader, ProgressBar } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { LessonSummary } from "@/lib/types";

interface CourseResponse {
  course: { slug: string; title: string; title_fr: string; description: string; level: string; category: string };
  lessons: LessonSummary[];
}

export function CourseDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useApi<CourseResponse>(`/courses/${slug}`);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBox message={error ?? "Course not found"} onRetry={reload} />;

  const { course, lessons } = data;
  const completed = lessons.filter((l) => l.completed).length;
  const next = lessons.find((l) => !l.completed) ?? lessons[0];

  return (
    <div className="space-y-6">
      <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> All courses
      </Link>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-2xl">
            <div className="flex gap-2">
              <Badge color="blue">{course.level}</Badge>
              {course.category !== "general" && <Badge color={course.category === "tcf" ? "rose" : "amber"}>{course.category.toUpperCase()} Canada</Badge>}
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{course.title}</h1>
            <p className="text-brand-600" lang="fr">{course.title_fr}</p>
            <p className="mt-3 leading-relaxed text-slate-600">{course.description}</p>
          </div>
          <div className="w-full shrink-0 md:w-64">
            <p className="text-sm text-slate-500">
              {completed} of {lessons.length} lessons completed
            </p>
            <ProgressBar value={(completed / Math.max(1, lessons.length)) * 100} className="mt-2" />
            {next && (
              <LinkButton href={`/lessons/${next.slug}`} className="mt-4 w-full">
                <PlayCircle className="size-4" />
                {completed === 0 ? "Start course" : completed === lessons.length ? "Review course" : "Continue"}
              </LinkButton>
            )}
          </div>
        </div>
      </Card>

      <ol className="space-y-3">
        {lessons.map((l, i) => (
          <li key={l.slug}>
            <Link href={`/lessons/${l.slug}`} className="flex items-center gap-4 rounded-2xl bg-surface p-4 ring-1 ring-slate-200 transition-shadow hover:shadow-md sm:p-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-bold text-slate-600">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{l.title}</p>
                <p className="text-sm text-brand-600" lang="fr">{l.title_fr}</p>
                <p className="mt-0.5 hidden text-sm text-slate-500 sm:block">{l.summary}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {l.completed ? <CheckCircle2 className="size-6 text-emerald-500" /> : <Circle className="size-6 text-slate-300" />}
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Clock className="size-3" />
                  {l.duration_min} min
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
