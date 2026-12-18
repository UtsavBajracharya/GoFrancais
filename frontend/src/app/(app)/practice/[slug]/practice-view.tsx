"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, History } from "lucide-react";
import { SpeakButton } from "@/components/translate";
import { ErrorBox, ExamBadge, LevelBadge, PageLoader } from "@/components/ui";
import { useApi } from "@/lib/api";
import type {
  Exercise,
  ListeningComprehensionContent,
  ListeningDictationContent,
  ReadingContent,
  SpeakingConversationContent,
  SpeakingPronunciationContent,
  WritingContent,
} from "@/lib/types";
import { DictationExercise, ListeningExercise, ReadingExercise } from "./comprehension";
import { ConversationExercise, PronunciationExercise } from "./speaking";
import { WritingExercise } from "./writing";

interface ExerciseResponse {
  exercise: Exercise;
  progress: { best_score: number | null; attempts: number; updated_at: string } | null;
}

const MODULE_LABEL = { reading: "Reading", listening: "Listening", writing: "Writing", speaking: "Speaking" } as const;

export function PracticeView() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useApi<ExerciseResponse>(`/exercises/${slug}`);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBox message={error ?? "Exercise not found"} onRetry={reload} />;

  const { exercise: ex, progress } = data;
  const next = { href: `/${ex.module}`, label: `More ${MODULE_LABEL[ex.module].toLowerCase()}` };

  let body: React.ReactNode;
  if (ex.module === "reading") body = <ReadingExercise key={ex.slug} exercise={ex as Exercise<ReadingContent>} next={next} />;
  else if (ex.module === "listening" && ex.kind === "dictation")
    body = <DictationExercise key={ex.slug} exercise={ex as Exercise<ListeningDictationContent>} next={next} />;
  else if (ex.module === "listening") body = <ListeningExercise key={ex.slug} exercise={ex as Exercise<ListeningComprehensionContent>} next={next} />;
  else if (ex.module === "writing") body = <WritingExercise key={ex.slug} exercise={ex as Exercise<WritingContent>} />;
  else if (ex.kind === "pronunciation")
    body = <PronunciationExercise key={ex.slug} exercise={ex as Exercise<SpeakingPronunciationContent>} next={next} />;
  else body = <ConversationExercise key={ex.slug} exercise={ex as Exercise<SpeakingConversationContent>} />;

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <Link href={`/${ex.module}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> {MODULE_LABEL[ex.module]}
      </Link>
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={ex.level} />
          <ExamBadge exam={ex.exam} />
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="size-3.5" /> {ex.duration_min} min
          </span>
          {progress && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <History className="size-3.5" /> {progress.attempts} attempt{progress.attempts === 1 ? "" : "s"}
              {progress.best_score !== null && ` · best ${Math.round(progress.best_score)}%`}
            </span>
          )}
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{ex.title}</h1>
        <div className="flex items-center gap-1">
          <p className="text-lg text-brand-600" lang="fr">
            {ex.title_fr}
          </p>
          <SpeakButton text={ex.title_fr} />
        </div>
        <p className="mt-1 max-w-3xl text-slate-600">{ex.description}</p>
      </div>
      {body}
    </div>
  );
}
