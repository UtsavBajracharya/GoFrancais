"use client";

import Link from "next/link";
import { CheckCircle2, Clock, Filter, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useApi } from "@/lib/api";
import { LEVELS, type ExerciseSummary, type Module } from "@/lib/types";
import { Badge, Card, cn, EmptyState, ErrorBox, ExamBadge, LevelBadge, PageHeader, PageLoader } from "./ui";

const KIND_LABEL: Record<ExerciseSummary["kind"], string> = {
  comprehension: "Comprehension",
  dictation: "Dictation",
  task: "Writing task",
  conversation: "Voice conversation",
  pronunciation: "Pronunciation drill",
};

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1 text-sm font-medium transition-colors",
        active ? "bg-brand-600 text-white" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
      )}
    >
      {children}
    </button>
  );
}

export function ExerciseCard({ ex }: { ex: ExerciseSummary }) {
  return (
    <Link href={`/practice/${ex.slug}`} className="group">
      <Card className="flex h-full flex-col p-5 transition-shadow group-hover:shadow-md group-hover:ring-brand-200">
        <div className="flex flex-wrap items-center gap-1.5">
          <LevelBadge level={ex.level} />
          <ExamBadge exam={ex.exam} />
          <Badge>{KIND_LABEL[ex.kind]}</Badge>
          {ex.completed && (
            <Badge color="green" className="ml-auto">
              <CheckCircle2 className="size-3" /> {ex.best_score !== null ? `${Math.round(ex.best_score)}%` : "Done"}
            </Badge>
          )}
        </div>
        <h3 className="mt-3 font-semibold text-slate-900 group-hover:text-brand-700">{ex.title}</h3>
        <p className="text-sm text-brand-600" lang="fr">
          {ex.title_fr}
        </p>
        <p className="mt-2 flex-1 text-sm text-slate-600">{ex.description}</p>
        <p className="mt-3 flex items-center gap-1 text-xs text-slate-500">
          <Clock className="size-3.5" /> {ex.duration_min} min
          {ex.attempts ? <span className="ml-2">· {ex.attempts} attempt{ex.attempts > 1 ? "s" : ""}</span> : null}
        </p>
      </Card>
    </Link>
  );
}

/** List page shared by the four skill modules, with level/exam filters. */
export function ModulePage({
  module,
  title,
  fr,
  subtitle,
  icon: Icon,
  aside,
}: {
  module: Module;
  title: string;
  fr: string;
  subtitle: string;
  icon: LucideIcon;
  aside?: ReactNode;
}) {
  const { data, error, loading, reload } = useApi<{ exercises: ExerciseSummary[] }>(`/exercises?module=${module}`);
  const [level, setLevel] = useState<string>("all");
  const [exam, setExam] = useState<string>("all");

  const all = data?.exercises ?? [];
  const levels = LEVELS.filter((l) => all.some((e) => e.level === l));
  const list = all.filter((e) => (level === "all" || e.level === level) && (exam === "all" || e.exam === exam));
  const done = all.filter((e) => e.completed).length;

  return (
    <div>
      <PageHeader title={title} fr={fr} subtitle={subtitle} icon={<Icon className="size-5" />} />
      {aside}
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Filter className="size-4 text-slate-400" />
            <Chip active={level === "all"} onClick={() => setLevel("all")}>
              All levels
            </Chip>
            {levels.map((l) => (
              <Chip key={l} active={level === l} onClick={() => setLevel(l)}>
                {l}
              </Chip>
            ))}
            <span className="mx-1 h-5 w-px bg-slate-200" />
            {["all", "general", "TCF", "TEF"].map((x) => (
              <Chip key={x} active={exam === x} onClick={() => setExam(x)}>
                {x === "all" ? "All" : x === "general" ? "General" : `${x} style`}
              </Chip>
            ))}
            <span className="ml-auto text-sm text-slate-500">
              {done}/{all.length} completed
            </span>
          </div>
          {list.length === 0 ? (
            <EmptyState title="No exercises match these filters">Try another level or exam.</EmptyState>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {list.map((ex) => (
                <ExerciseCard key={ex.slug} ex={ex} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
