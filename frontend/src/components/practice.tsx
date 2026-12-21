"use client";

import { ArrowRight, CheckCircle2, Lightbulb, RotateCcw, Sparkles, ThumbsUp, TrendingUp, Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { FrText, SpeakButton } from "@/components/translate";
import { Badge, Button, Card, cn, LinkButton, ScoreRing } from "@/components/ui";
import type { DiffResult, Evaluation, GradedQuestion } from "@/lib/types";

/** Tracks time spent on an exercise. `seconds()` is safe to call from event handlers. */
export function useElapsed(resetKey?: unknown) {
  const start = useRef<number | null>(null);
  useEffect(() => {
    start.current = Date.now();
  }, [resetKey]);
  const seconds = useCallback(() => (start.current ? Math.round((Date.now() - start.current) / 1000) : 0), []);
  const restart = useCallback(() => {
    start.current = Date.now();
  }, []);
  return { seconds, restart };
}

/** A ticking mm:ss clock, updated in an effect. */
export function useClock(running: boolean) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t0 = Date.now() - sec * 1000;
    const id = setInterval(() => setSec(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- resume from the current value only when `running` flips
  }, [running]);
  const label = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  return { sec, label, reset: () => setSec(0) };
}

export interface SubmitResponse {
  score: number;
  xp: number;
  attemptId: number;
}

export interface GradedFeedback {
  score: number;
  correct: number;
  total: number;
  results: GradedQuestion[];
}

function verdict(score: number) {
  if (score >= 90) return { fr: "Excellent !", en: "Excellent!" };
  if (score >= 75) return { fr: "Très bien !", en: "Very good!" };
  if (score >= 50) return { fr: "Pas mal !", en: "Not bad!" };
  return { fr: "Continuez vos efforts !", en: "Keep at it!" };
}

export function ResultBanner({
  score,
  xp,
  detail,
  onRetry,
  next,
  children,
}: {
  score: number;
  xp?: number;
  detail?: string;
  onRetry?: () => void;
  next?: { href: string; label: string };
  children?: ReactNode;
}) {
  const v = verdict(score);
  return (
    <Card className="flex flex-col items-center gap-5 p-6 sm:flex-row">
      <ScoreRing score={score} />
      <div className="flex-1 text-center sm:text-left">
        <p className="text-xl font-bold text-slate-900" lang="fr">
          {v.fr}
        </p>
        <p className="text-sm text-slate-500">{v.en}</p>
        {detail && <p className="mt-1 text-slate-700">{detail}</p>}
        {xp !== undefined && xp > 0 && (
          <Badge color="amber" className="mt-2">
            <Trophy className="size-3" /> +{xp} XP
          </Badge>
        )}
        {children}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            <RotateCcw className="size-4" /> Try again
          </Button>
        )}
        {next && (
          <LinkButton href={next.href}>
            {next.label} <ArrowRight className="size-4" />
          </LinkButton>
        )}
      </div>
    </Card>
  );
}

/** Word-by-word comparison of what was expected vs what the learner wrote or said. */
export function DiffLine({ result, label }: { result: DiffResult; label?: string }) {
  const acc = Math.round(result.accuracy);
  return (
    <div className="rounded-xl bg-surface p-4 ring-1 ring-slate-200">
      <div className="mb-2 flex items-center justify-between gap-2">
        {label && <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</span>}
        <Badge color={acc >= 90 ? "green" : acc >= 60 ? "blue" : "rose"}>{acc}% match</Badge>
      </div>
      <div className="flex items-start gap-1">
        <p className="flex-1 font-medium text-slate-900">
          <FrText text={result.expected} />
        </p>
        <SpeakButton text={result.expected} />
      </div>
      <p className="text-sm italic text-slate-500">{result.translation}</p>
      <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-7" lang="fr">
        <span className="mr-2 text-xs font-semibold uppercase text-slate-400">Yours:</span>
        {result.given.trim() === "" ? (
          <span className="italic text-slate-400">(nothing)</span>
        ) : (
          result.ops.map((op, i) => {
            if (op.type === "ok") return <span key={i} className="mr-1 text-emerald-700">{op.got}</span>;
            if (op.type === "extra")
              return (
                <span key={i} className="mr-1 text-rose-500 line-through" title="Extra word">
                  {op.got}
                </span>
              );
            if (op.type === "missing")
              return (
                <span key={i} className="mr-1 rounded bg-amber-100 px-1 text-amber-800" title="Missing word">
                  {op.expected}
                </span>
              );
            return (
              <span key={i} className="mr-1" title={`Expected “${op.expected}”`}>
                <span className="text-rose-500 line-through">{op.got}</span>{" "}
                <span className="rounded bg-emerald-100 px-1 text-emerald-800">{op.expected}</span>
              </span>
            );
          })
        )}
      </div>
    </div>
  );
}

export function DiffLegend() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
      <span><span className="text-emerald-700">green</span> = correct</span>
      <span><span className="rounded bg-amber-100 px-1 text-amber-800">highlighted</span> = missing</span>
      <span><span className="text-rose-500 line-through">struck</span> = wrong or extra</span>
      <span><span className="rounded bg-emerald-100 px-1 text-emerald-800">green box</span> = what was expected</span>
    </p>
  );
}

function List({ icon, title, items, tone }: { icon: ReactNode; title: string; items: string[]; tone: string }) {
  if (!items.length) return null;
  return (
    <Card className="p-5">
      <h3 className={cn("flex items-center gap-2 font-semibold", tone)}>
        {icon} {title}
      </h3>
      <ul className="mt-3 space-y-2 text-sm text-slate-700">
        {items.map((s, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-slate-300" />
            <span>{s}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Full feedback for writing and speaking. */
export function EvaluationView({
  evaluation,
  xp,
  onRetry,
  originalLabel = "What you wrote, in English",
}: {
  evaluation: Evaluation;
  xp?: number;
  onRetry?: () => void;
  originalLabel?: string;
}) {
  const e = evaluation;
  return (
    <div className="space-y-4">
      <ResultBanner score={e.score} xp={xp} onRetry={onRetry} detail={e.summary_en}>
        <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
          <Badge color="blue">Exam estimate: {e.exam_score_20}/20</Badge>
          <Badge color="violet">Estimated level: {e.estimated_level}</Badge>
          {e.word_count !== undefined && <Badge>{e.word_count} words</Badge>}
          <Badge color={e.source === "ai" ? "green" : "amber"}>
            {e.source === "ai" ? (
              <>
                <Sparkles className="size-3" /> AI examiner
              </>
            ) : (
              "Automatic estimate"
            )}
          </Badge>
        </div>
      </ResultBanner>

      {e.source !== "ai" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-200">
          This score is an automatic estimate based on length, vocabulary and structure. Connect a Claude API key on the server for full
          examiner-style marking and line-by-line corrections.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <List icon={<ThumbsUp className="size-4" />} title="Strengths" items={e.strengths} tone="text-emerald-700" />
        <List icon={<TrendingUp className="size-4" />} title="How to improve" items={e.improvements} tone="text-brand-700" />
      </div>

      {e.corrections.length > 0 && (
        <Card className="p-5">
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <Lightbulb className="size-4 text-amber-500" /> Corrections
          </h3>
          <div className="mt-3 divide-y divide-slate-100">
            {e.corrections.map((c, i) => (
              <div key={i} className="py-3 text-sm">
                <p lang="fr">
                  <span className="text-rose-600 line-through">{c.original}</span>
                  <ArrowRight className="mx-2 inline size-3.5 text-slate-400" />
                  <span className="font-medium text-emerald-700">{c.corrected}</span>
                </p>
                <p className="mt-1 text-slate-600">{c.explanation_en}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {e.corrected_text_fr && (
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900">
              <CheckCircle2 className="size-4 text-emerald-600" /> Corrected version
            </h3>
            <SpeakButton text={e.corrected_text_fr} size="md" label="Listen to the corrected version" />
          </div>
          <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-800">
            <FrText text={e.corrected_text_fr} />
          </p>
        </Card>
      )}

      {e.translation_en && (
        <Card className="p-5">
          <h3 className="font-semibold text-slate-900">{originalLabel}</h3>
          <p className="mt-2 whitespace-pre-line italic leading-relaxed text-slate-600">{e.translation_en}</p>
        </Card>
      )}
    </div>
  );
}

/** Builds the QuestionCard result for a graded question. */
export function resultFor(feedback: GradedFeedback | null, id: string) {
  const r = feedback?.results.find((x) => x.id === id);
  return r ? { correct: r.correct, answer: r.answer, explanation_en: r.explanation_en } : null;
}
