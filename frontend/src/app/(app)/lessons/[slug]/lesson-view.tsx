"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, BookmarkCheck, BookmarkPlus, CheckCircle2, Clock, Lightbulb, MessagesSquare, PartyPopper } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { gradeLocally, QuestionCard } from "@/components/QuestionCard";
import { Bilingual, FrText, SpeakButton } from "@/components/translate";
import { Badge, Button, Card, ErrorBox, LinkButton, PageLoader } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { usePrefs } from "@/lib/auth";
import type { Lesson, LessonSection, VocabItem } from "@/lib/types";

interface LessonResponse {
  lesson: Lesson;
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
  position: number;
  total: number;
}

/** Table cells that contain French get clickable words; header/English columns stay plain. */
function looksFrench(text: string) {
  return /[àâçéèêëîïôûùüÿœ]|\b(je|tu|il|elle|nous|vous|ils|le|la|les|un|une|des|du|de|est|sont|que)\b/i.test(text);
}

function Section({ s }: { s: LessonSection }) {
  const { showTranslations } = usePrefs();
  if (s.type === "tip") {
    return (
      <div className="flex gap-3 rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-200">
        <Lightbulb className="mt-0.5 size-5 shrink-0 text-amber-500" />
        <p className="text-sm leading-relaxed">{s.body_en}</p>
      </div>
    );
  }
  if (s.type === "table") {
    return (
      <Card className="overflow-hidden">
        <h3 className="border-b border-slate-100 px-5 py-3 font-semibold text-slate-900">{s.heading}</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                {s.columns.map((c) => (
                  <th key={c} className="px-5 py-2.5 font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.rows.map((row, ri) => (
                <tr key={ri} className="border-t border-slate-100">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-5 py-2.5 text-slate-800">
                      {looksFrench(cell) ? <FrText text={cell} /> : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {s.note_en && <p className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-sm text-slate-600">{s.note_en}</p>}
      </Card>
    );
  }
  if (s.type === "dialogue") {
    return (
      <Card className="p-5">
        <h3 className="flex items-center gap-2 font-semibold text-slate-900">
          <MessagesSquare className="size-4 text-brand-600" /> {s.heading}
        </h3>
        <div className="mt-4 space-y-3">
          {s.lines.map((line, i) => (
            <div key={i} className={i % 2 === 0 ? "pr-8" : "pl-8"}>
              <div className={`rounded-2xl px-4 py-3 ${i % 2 === 0 ? "bg-slate-50" : "bg-brand-50"}`}>
                <p className="mb-0.5 text-xs font-semibold text-slate-500">{line.speaker}</p>
                <Bilingual fr={line.fr} en={line.en} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <SpeakButton text={s.lines.map((l) => l.fr).join(" ")} size="md" label="Play the whole dialogue" className="ring-1 ring-slate-200" />
        </div>
      </Card>
    );
  }
  return (
    <Card className="p-5">
      <h3 className="font-semibold text-slate-900">{s.heading}</h3>
      <p className="mt-1.5 leading-relaxed text-slate-600">{s.body_en}</p>
      {s.examples && s.examples.length > 0 && (
        <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4">
          {s.examples.map((ex, i) => (
            <Bilingual key={i} fr={ex.fr} en={ex.en} reveal={showTranslations} frClassName="font-medium" />
          ))}
        </div>
      )}
    </Card>
  );
}

function VocabRow({ v }: { v: VocabItem }) {
  const [saved, setSaved] = useState(false);
  const save = async () => {
    await api("/vocabulary", { body: { word_fr: v.fr, word_en: v.en, context_fr: v.example_fr ?? "" } }).catch(() => {});
    setSaved(true);
  };
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold text-slate-900" lang="fr">{v.fr}</span>
          <span className="text-slate-600">— {v.en}</span>
          {v.pos && <span className="text-xs text-slate-400">{v.pos}</span>}
        </div>
        {v.example_fr && (
          <p className="mt-0.5 text-sm text-slate-500">
            <FrText text={v.example_fr} /> <span className="italic">· {v.example_en}</span>
          </p>
        )}
      </div>
      <SpeakButton text={v.fr.replace(/\(.*?\)/g, "")} />
      <button
        onClick={save}
        disabled={saved}
        className="inline-flex size-7 items-center justify-center rounded-lg text-slate-400 hover:bg-brand-50 hover:text-brand-600 disabled:text-emerald-600"
        title={saved ? "Saved" : "Save to My Vocabulary"}
      >
        {saved ? <BookmarkCheck className="size-4" /> : <BookmarkPlus className="size-4" />}
      </button>
    </div>
  );
}

export function LessonView() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, loading, reload, setData } = useApi<LessonResponse>(`/lessons/${slug}`);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [checked, setChecked] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [justCompleted, setJustCompleted] = useState<number | null>(null);
  const startedAt = useRef<number | null>(null);

  useEffect(() => {
    startedAt.current = Date.now();
    setAnswers({});
    setChecked(false);
    setJustCompleted(null);
  }, [slug]);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBox message={error ?? "Lesson not found"} onRetry={reload} />;

  const { lesson, prev, next, position, total } = data;
  const practice = lesson.content.practice;
  const correctCount = practice.filter((q) => gradeLocally(q, answers[q.id] ?? null)).length;
  const score = practice.length ? Math.round((correctCount / practice.length) * 100) : null;

  const complete = async () => {
    setCompleting(true);
    try {
      const durationSec = startedAt.current ? Math.round((Date.now() - startedAt.current) / 1000) : undefined;
      const res = await api<{ xp: number }>(`/lessons/${slug}/complete`, { body: { score: checked ? score : null, durationSec } });
      setJustCompleted(res.xp);
      setData({ ...data, lesson: { ...lesson, completed: true } });
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href={`/courses/${lesson.course_slug}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="size-4" /> {lesson.course_title}
        </Link>
        <span className="text-sm text-slate-500">
          Lesson {position} of {total}
        </span>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge color="blue">{lesson.course_level}</Badge>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="size-3.5" /> {lesson.duration_min} min
          </span>
          {lesson.completed && (
            <Badge color="green">
              <CheckCircle2 className="size-3" /> Completed
            </Badge>
          )}
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{lesson.title}</h1>
        <div className="flex items-center gap-1">
          <p className="text-lg text-brand-600" lang="fr">{lesson.title_fr}</p>
          <SpeakButton text={lesson.title_fr} />
        </div>
        <p className="mt-3 leading-relaxed text-slate-700">{lesson.content.intro_en}</p>
        <p className="mt-2 text-xs text-slate-400">Tip: click any French word to see its meaning, or select a phrase to translate it.</p>
      </div>

      {lesson.content.sections.map((s, i) => (
        <Section key={i} s={s} />
      ))}

      {lesson.content.vocabulary.length > 0 && (
        <Card className="p-5">
          <h2 className="font-semibold text-slate-900">Key vocabulary</h2>
          <p className="text-sm text-slate-500" lang="fr">Le vocabulaire clé</p>
          <div className="mt-2 divide-y divide-slate-100">
            {lesson.content.vocabulary.map((v) => (
              <VocabRow key={v.fr} v={v} />
            ))}
          </div>
        </Card>
      )}

      {practice.length > 0 && (
        <section className="space-y-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Check your understanding</h2>
            <p className="text-sm text-slate-500" lang="fr">Vérifiez vos connaissances</p>
          </div>
          {practice.map((q, i) => (
            <QuestionCard
              key={q.id}
              q={q}
              index={i}
              value={answers[q.id] ?? null}
              onChange={checked ? undefined : (v) => setAnswers({ ...answers, [q.id]: v })}
              result={checked ? { correct: gradeLocally(q, answers[q.id] ?? null), answer: q.answer, explanation_en: q.explanation_en } : null}
            />
          ))}
          <div className="flex items-center gap-3">
            {!checked ? (
              <Button onClick={() => setChecked(true)} variant="secondary">
                Check answers
              </Button>
            ) : (
              <>
                <p className="font-medium text-slate-700">
                  You got {correctCount}/{practice.length} ({score}%)
                </p>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setChecked(false);
                    setAnswers({});
                  }}
                >
                  Try again
                </Button>
              </>
            )}
          </div>
        </section>
      )}

      <Card className="flex flex-col items-center gap-3 p-6 text-center">
        {justCompleted !== null ? (
          <>
            <PartyPopper className="size-8 text-amber-500" />
            <p className="font-semibold text-slate-900" lang="fr">Bravo ! Leçon terminée.</p>
            <p className="text-sm text-slate-500">Well done! Lesson complete — +{justCompleted} XP</p>
          </>
        ) : (
          <>
            <p className="text-slate-700">{lesson.completed ? "You've completed this lesson. Mark it again to log a review." : "Finished reading? Mark the lesson as complete to track your progress."}</p>
            <Button onClick={complete} loading={completing} variant="success">
              <CheckCircle2 className="size-4" />
              {lesson.completed ? "Log a review" : "Mark as complete"}
            </Button>
          </>
        )}
      </Card>

      <div className="flex items-center justify-between gap-3 pb-8">
        {prev ? (
          <LinkButton href={`/lessons/${prev.slug}`} variant="secondary">
            <ArrowLeft className="size-4" /> <span className="hidden sm:inline">{prev.title}</span>
            <span className="sm:hidden">Previous</span>
          </LinkButton>
        ) : (
          <span />
        )}
        {next ? (
          <LinkButton href={`/lessons/${next.slug}`}>
            <span className="hidden sm:inline">{next.title}</span>
            <span className="sm:hidden">Next</span> <ArrowRight className="size-4" />
          </LinkButton>
        ) : (
          <LinkButton href={`/courses/${lesson.course_slug}`}>Back to course</LinkButton>
        )}
      </div>
    </div>
  );
}
