"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, FileText, GraduationCap, Headphones, ListChecks, Mic, PenLine, Target } from "lucide-react";
import { useState } from "react";
import { daysUntil, useClientValue } from "@/lib/client";
import { ExerciseCard } from "@/components/ModulePage";
import { Badge, Card, cn, LinkButton, PageHeader, ProgressBar } from "@/components/ui";
import { useApi } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { CourseSummary, ExerciseSummary, QuizSummary } from "@/lib/types";

type Exam = "TCF" | "TEF";

const EXAMS: Record<
  Exam,
  { name: string; fr: string; blurb: string; sections: { icon: typeof BookOpen; name: string; fr: string; detail: string }[]; guide: string; course: string }
> = {
  TCF: {
    name: "TCF Canada",
    fr: "Test de connaissance du français",
    blurb:
      "Run by France Éducation international. Results are given as NCLC levels for Canadian immigration. All four skills are compulsory for TCF Canada.",
    sections: [
      { icon: Headphones, name: "Listening", fr: "Compréhension orale", detail: "39 MCQs · 35 min" },
      { icon: BookOpen, name: "Reading", fr: "Compréhension écrite", detail: "39 MCQs · 60 min" },
      { icon: PenLine, name: "Writing", fr: "Expression écrite", detail: "3 tasks · 60 min" },
      { icon: Mic, name: "Speaking", fr: "Expression orale", detail: "3 tasks · 12 min" },
    ],
    guide: "tcf-canada-complete-guide",
    course: "tcf-canada-prep",
  },
  TEF: {
    name: "TEF Canada",
    fr: "Test d'évaluation de français",
    blurb:
      "Run by the Paris Île-de-France Chamber of Commerce (CCIP). Accepted by IRCC for Express Entry and citizenship. Writing and speaking have two sections, A and B.",
    sections: [
      { icon: Headphones, name: "Listening", fr: "Compréhension de l'oral", detail: "40 MCQs · 40 min" },
      { icon: BookOpen, name: "Reading", fr: "Compréhension de l'écrit", detail: "40 MCQs · 60 min" },
      { icon: PenLine, name: "Writing", fr: "Expression écrite", detail: "Sections A + B · 60 min" },
      { icon: Mic, name: "Speaking", fr: "Expression orale", detail: "Sections A + B · 15 min" },
    ],
    guide: "tef-canada-complete-guide",
    course: "tef-canada-prep",
  },
};

export default function ExamPrepPage() {
  const { user } = useAuth();
  // Defaults to the learner's target exam until they pick one.
  const [picked, setExam] = useState<Exam | null>(null);
  const exam: Exam = picked ?? (user?.target_exam === "TEF" ? "TEF" : "TCF");
  const examDate = user?.exam_date ?? null;
  const daysLeft = useClientValue(() => (examDate ? daysUntil(examDate) : null), null);

  const courses = useApi<{ courses: CourseSummary[] }>("/courses");
  const quizzes = useApi<{ quizzes: QuizSummary[] }>("/quizzes");
  const exercises = useApi<{ exercises: ExerciseSummary[] }>(`/exercises?exam=${exam}`);

  const info = EXAMS[exam];
  const course = courses.data?.courses.find((c) => c.slug === info.course);
  // Exam mocks first, then the general quizzes that build the grammar the exam tests.
  const mocks = (quizzes.data?.quizzes ?? [])
    .filter((q) => q.exam === exam || (q.exam === "general" && ["B1", "B2"].includes(q.level)))
    .sort((a, b) => Number(b.exam === exam) - Number(a.exam === exam));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Exam preparation"
        fr="Préparation aux examens"
        subtitle="Everything you need for the TCF Canada and TEF Canada: the format, strategy lessons, exam-style tasks and timed mock tests."
        icon={<GraduationCap className="size-5" />}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl bg-surface p-1 ring-1 ring-slate-200">
          {(Object.keys(EXAMS) as Exam[]).map((e) => (
            <button
              key={e}
              onClick={() => setExam(e)}
              className={cn("rounded-lg px-5 py-2 text-sm font-semibold", exam === e ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50")}
            >
              {EXAMS[e].name}
            </button>
          ))}
        </div>
        {user && user.target_exam !== "none" && (
          <span className="flex items-center gap-2 text-sm text-slate-600">
            <Target className="size-4 text-brand-600" />
            Your goal: {user.target_exam} at {user.target_level}
            {daysLeft !== null && daysLeft >= 0 && (
              <Badge color="amber">
                <CalendarDays className="size-3" /> {daysLeft} days to go
              </Badge>
            )}
          </span>
        )}
        {user && user.target_exam === "none" && (
          <Link href="/profile" className="text-sm font-medium text-brand-600 hover:underline">
            Set your target exam and date →
          </Link>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="bg-linear-to-br from-brand-700 to-brand-900 p-6 text-white">
          <p className="text-sm text-white/70" lang="fr">
            {info.fr}
          </p>
          <h2 className="text-2xl font-bold">{info.name}</h2>
          <p className="mt-2 max-w-3xl text-white/85">{info.blurb}</p>
        </div>
        <div className="grid divide-y divide-slate-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {info.sections.map((s) => (
            <div key={s.name} className="p-5">
              <s.icon className="size-5 text-brand-600" />
              <p className="mt-2 font-semibold text-slate-900">{s.name}</p>
              <p className="text-sm text-brand-600" lang="fr">
                {s.fr}
              </p>
              <p className="mt-1 text-sm text-slate-500">{s.detail}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-slate-100 p-4">
          <LinkButton href={`/resources/${info.guide}`} variant="secondary" size="sm">
            <FileText className="size-4" /> Read the full {exam} guide
          </LinkButton>
          <LinkButton href="/resources/exam-writing-templates" variant="ghost" size="sm">
            Writing templates
          </LinkButton>
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col p-5 lg:col-span-1">
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <GraduationCap className="size-4 text-brand-600" /> Strategy course
          </h3>
          {course ? (
            <>
              <p className="mt-2 font-medium text-slate-800">{course.title}</p>
              <p className="text-sm text-slate-500">{course.description}</p>
              <ProgressBar value={course.lesson_count ? (course.completed_count / course.lesson_count) * 100 : 0} className="mt-4" />
              <p className="mt-1 text-xs text-slate-500">
                {course.completed_count}/{course.lesson_count} lessons
              </p>
              <LinkButton href={`/courses/${course.slug}`} className="mt-4 self-start">
                Open course <ArrowRight className="size-4" />
              </LinkButton>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-500">Loading…</p>
          )}
        </Card>
        <Card className="p-5 lg:col-span-2">
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <ListChecks className="size-4 text-brand-600" /> Mock tests
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {mocks.map((q) => (
              <Link key={q.slug} href={`/quizzes/${q.slug}`} className="flex items-center justify-between gap-3 py-3 hover:text-brand-700">
                <div>
                  <p className="font-medium text-slate-800">{q.title}</p>
                  <p className="text-xs text-slate-500">
                    {q.question_count} questions{q.time_limit_sec ? ` · ${Math.round(q.time_limit_sec / 60)} min` : ""}
                    {q.best_score !== null && ` · best ${Math.round(q.best_score)}%`}
                  </p>
                </div>
                <ArrowRight className="size-4 text-slate-400" />
              </Link>
            ))}
            {quizzes.data && mocks.length === 0 && <p className="py-3 text-sm text-slate-500">No mock tests yet.</p>}
          </div>
        </Card>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-bold text-slate-900">{exam}-style tasks</h2>
        <p className="mb-4 text-sm text-slate-500">Writing and speaking tasks modelled on the real exam, with feedback and a score out of 20.</p>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(exercises.data?.exercises ?? []).map((ex) => (
            <ExerciseCard key={ex.slug} ex={ex} />
          ))}
        </div>
      </section>
    </div>
  );
}
