"use client";

import Link from "next/link";
import { ArrowRight, BookMarked, BookOpen, Clock, Flame, Headphones, Mic, PenLine, Star, Target, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, Card, ErrorBox, formatDateTime, PageLoader, ProgressBar } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { Attempt } from "@/lib/types";

interface DashboardData {
  user: { name: string; level: string; target_exam: string; target_level: string; exam_date: string | null; daily_goal_minutes: number; streak: number };
  today: { minutes: number; xp: number };
  totals: { xp: number; minutes: number; lessons_completed: number; lessons_total: number; quizzes_completed: number; quizzes_total: number; attempts: number };
  modules: { module: string; total: number; completed: number; avg_score: number | null }[];
  courses: { slug: string; title: string; title_fr: string; level: string; total: number; completed: number }[];
  week: { day: string; minutes: number; xp: number }[];
  recent: Attempt[];
  nextLesson: { slug: string; title: string; title_fr: string; duration_min: number; course_title: string } | null;
  words: { saved: number; due: number };
}

const MODULE_META: Record<string, { label: string; icon: typeof BookOpen; href: string; color: string }> = {
  reading: { label: "Reading", icon: BookOpen, href: "/reading", color: "bg-sky-500" },
  listening: { label: "Listening", icon: Headphones, href: "/listening", color: "bg-violet-500" },
  writing: { label: "Writing", icon: PenLine, href: "/writing", color: "bg-amber-500" },
  speaking: { label: "Speaking", icon: Mic, href: "/speaking", color: "bg-rose-500" },
};

function useGreeting() {
  // Computed after mount: the current time isn't available during prerendering.
  const [greeting, setGreeting] = useState({ fr: "Bonjour", en: "Hello" });
  useEffect(() => {
    const h = new Date().getHours();
    if (h >= 18) setGreeting({ fr: "Bonsoir", en: "Good evening" });
  }, []);
  return greeting;
}

export default function DashboardPage() {
  const { data, error, loading, reload } = useApi<DashboardData>("/dashboard");
  const greeting = useGreeting();
  const [daysToExam, setDaysToExam] = useState<number | null>(null);

  useEffect(() => {
    if (data?.user.exam_date) {
      setDaysToExam(Math.ceil((new Date(data.user.exam_date).getTime() - Date.now()) / 86_400_000));
    }
  }, [data?.user.exam_date]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBox message={error ?? "Could not load your dashboard"} onRetry={reload} />;

  const goalPct = (data.today.minutes / Math.max(1, data.user.daily_goal_minutes)) * 100;
  const maxWeek = Math.max(10, ...data.week.map((d) => d.minutes));
  const firstName = data.user.name.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-600" lang="fr">
            {greeting.fr}, {firstName} !
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {greeting.en}, {firstName}! Ready for today&apos;s French?
          </h1>
          <p className="mt-1 text-slate-600">
            Level <strong>{data.user.level}</strong>
            {data.user.target_exam !== "none" && (
              <>
                {" "}· Goal: <strong>{data.user.target_exam} {data.user.target_level}</strong>
                {daysToExam !== null && daysToExam >= 0 && <> · {daysToExam} days to your exam</>}
              </>
            )}
          </p>
        </div>
        {data.nextLesson && (
          <Link
            href={`/lessons/${data.nextLesson.slug}`}
            className="group flex items-center gap-4 rounded-2xl bg-brand-600 p-4 pr-5 text-white shadow-lg shadow-brand-600/20 transition-colors hover:bg-brand-700"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-brand-100">Continue · {data.nextLesson.course_title}</p>
              <p className="font-semibold">{data.nextLesson.title}</p>
              <p className="text-sm text-brand-100" lang="fr">{data.nextLesson.title_fr}</p>
            </div>
            <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Flame className="size-4 text-orange-500" /> Streak
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{data.user.streak} <span className="text-base font-medium text-slate-500">days</span></p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Clock className="size-4 text-brand-500" /> Today&apos;s goal
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {data.today.minutes}
            <span className="text-base font-medium text-slate-500">/{data.user.daily_goal_minutes} min</span>
          </p>
          <ProgressBar value={goalPct} className="mt-2" color={goalPct >= 100 ? "bg-emerald-500" : "bg-brand-500"} />
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Star className="size-4 text-amber-500" /> Total XP
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">{data.totals.xp}</p>
          <p className="text-xs text-slate-500">+{data.today.xp} today</p>
        </Card>
        <Link href="/vocabulary">
          <Card className="h-full p-5 transition-shadow hover:shadow-md">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
              <BookMarked className="size-4 text-emerald-500" /> Vocabulary
            </div>
            <p className="mt-2 text-3xl font-bold text-slate-900">{data.words.saved}</p>
            <p className="text-xs text-slate-500">{data.words.due > 0 ? `${data.words.due} due for review` : "words saved"}</p>
          </Card>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Skills */}
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Your skills</h2>
            <Link href="/exam-prep" className="text-sm font-medium text-brand-600 hover:underline">
              Exam prep →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.modules.map((m) => {
              const meta = MODULE_META[m.module];
              const Icon = meta.icon;
              return (
                <Link key={m.module} href={meta.href} className="rounded-xl p-4 ring-1 ring-slate-200 transition-colors hover:bg-slate-50">
                  <div className="flex items-center gap-3">
                    <span className={`flex size-9 items-center justify-center rounded-lg text-white ${meta.color}`}>
                      <Icon className="size-4" />
                    </span>
                    <div className="flex-1">
                      <p className="font-medium text-slate-900">{meta.label}</p>
                      <p className="text-xs text-slate-500">
                        {m.completed}/{m.total} exercises · {m.avg_score !== null ? `avg ${m.avg_score}%` : "not started"}
                      </p>
                    </div>
                  </div>
                  <ProgressBar value={(m.completed / Math.max(1, m.total)) * 100} className="mt-3" color={meta.color} />
                </Link>
              );
            })}
          </div>
        </Card>

        {/* Week chart */}
        <Card className="p-6">
          <h2 className="font-semibold text-slate-900">This week</h2>
          <p className="text-sm text-slate-500">{data.week.reduce((n, d) => n + d.minutes, 0)} minutes studied</p>
          <div className="mt-6 flex h-36 items-end justify-between gap-2">
            {data.week.map((d) => {
              const date = new Date(`${d.day.slice(0, 10)}T12:00:00`);
              return (
                <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-md bg-brand-500/90 transition-all"
                      style={{ height: `${Math.max(4, (d.minutes / maxWeek) * 100)}%`, opacity: d.minutes ? 1 : 0.15 }}
                      title={`${d.minutes} min · ${d.xp} XP`}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-500">{date.toLocaleDateString("en-CA", { weekday: "narrow" })}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Courses */}
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Course progress</h2>
            <Link href="/courses" className="text-sm font-medium text-brand-600 hover:underline">
              All courses →
            </Link>
          </div>
          <div className="space-y-4">
            {data.courses.map((c) => (
              <Link key={c.slug} href={`/courses/${c.slug}`} className="block">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">
                    {c.title} <span className="text-slate-400">· {c.level}</span>
                  </span>
                  <span className="text-slate-500">
                    {c.completed}/{c.total}
                  </span>
                </div>
                <ProgressBar value={(c.completed / Math.max(1, c.total)) * 100} color={c.completed === c.total ? "bg-emerald-500" : "bg-brand-500"} />
              </Link>
            ))}
          </div>
        </Card>

        {/* Recent */}
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Recent activity</h2>
            <Link href="/history" className="text-sm font-medium text-brand-600 hover:underline">
              History →
            </Link>
          </div>
          {data.recent.length === 0 ? (
            <div className="py-6 text-center text-sm text-slate-500">
              <Trophy className="mx-auto mb-2 size-8 text-slate-300" />
              Your completed lessons and exercises will appear here.
            </div>
          ) : (
            <ul className="space-y-3">
              {data.recent.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">{a.title}</p>
                    <p className="text-xs capitalize text-slate-500">
                      {a.module ?? a.item_type} · {formatDateTime(a.created_at)}
                    </p>
                  </div>
                  {a.score !== null && <Badge color={a.score >= 80 ? "green" : a.score >= 50 ? "blue" : "rose"}>{Math.round(a.score)}%</Badge>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { href: "/speaking", icon: Mic, title: "Talk with your voice partner", text: "Practise TCF/TEF speaking tasks out loud." },
          { href: "/quizzes", icon: Target, title: "Take a timed mini-mock", text: "Test yourself under exam conditions." },
          { href: "/translator", icon: BookMarked, title: "Translate anything", text: "French ↔ English with saved history." },
        ].map((q) => (
          <Link key={q.href} href={q.href} className="flex gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 transition-shadow hover:shadow-md">
            <q.icon className="mt-0.5 size-5 text-brand-600" />
            <div>
              <p className="font-medium text-slate-900">{q.title}</p>
              <p className="text-sm text-slate-500">{q.text}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
