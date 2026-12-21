"use client";

import { Eye, EyeOff, Headphones, Pause, Play, Send, Snail, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { QuestionCard } from "@/components/QuestionCard";
import { Bilingual, FrText, SpeakButton } from "@/components/translate";
import { Button, Card, cn, ErrorBox, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { usePrefs } from "@/lib/auth";
import { speak, stopSpeaking, useTtsSupported } from "@/lib/speech";
import type { DiffResult, Exercise, ListeningComprehensionContent, ListeningDictationContent, ReadingContent } from "@/lib/types";
import { DiffLegend, DiffLine, resultFor, ResultBanner, useElapsed, type GradedFeedback, type SubmitResponse } from "@/components/practice";

type Answers = Record<string, number | string>;

function useSubmit<F>(slug: string) {
  const [result, setResult] = useState<(SubmitResponse & { feedback: F }) | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (body: object) => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api<SubmitResponse & { feedback: F }>(`/exercises/${slug}/submit`, { body });
      setResult(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };
  return { result, setResult, submitting, error, submit };
}

function QuestionsBlock({
  questions,
  answers,
  setAnswers,
  feedback,
  submitting,
  error,
  onSubmit,
}: {
  questions: ReadingContent["questions"];
  answers: Answers;
  setAnswers: (a: Answers) => void;
  feedback: GradedFeedback | null;
  submitting: boolean;
  error: string | null;
  onSubmit: () => void;
}) {
  const answered = questions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== "").length;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Questions</h2>
        <p className="text-sm text-slate-500">
          <span lang="fr">Répondez aux questions.</span> Use the <span className="font-medium">translate icon</span> on a question if you get stuck.
        </p>
      </div>
      {questions.map((q, i) => (
        <QuestionCard
          key={q.id}
          q={q}
          index={i}
          value={answers[q.id] ?? null}
          onChange={feedback ? undefined : (v) => setAnswers({ ...answers, [q.id]: v })}
          result={resultFor(feedback, q.id)}
        />
      ))}
      {error && <ErrorBox message={error} />}
      {!feedback && (
        <div className="flex items-center gap-3">
          <Button onClick={onSubmit} loading={submitting} size="lg">
            <Send className="size-4" /> Submit answers
          </Button>
          <span className="text-sm text-slate-500">
            {answered}/{questions.length} answered
          </span>
        </div>
      )}
    </section>
  );
}

// ───────────────────────── Reading ─────────────────────────

export function ReadingExercise({ exercise, next }: { exercise: Exercise<ReadingContent>; next?: { href: string; label: string } }) {
  const c = exercise.content;
  const [answers, setAnswers] = useState<Answers>({});
  const [showEn, setShowEn] = useState(false);
  const { seconds, restart } = useElapsed(exercise.slug);
  const { result, setResult, submitting, error, submit } = useSubmit<GradedFeedback>(exercise.slug);
  const feedback = result?.feedback ?? null;
  const translations = showEn || Boolean(feedback);

  const retry = () => {
    setResult(null);
    setAnswers({});
    setShowEn(false);
    restart();
  };

  return (
    <div className="space-y-6">
      {result && feedback && (
        <ResultBanner score={result.score} xp={result.xp} detail={`${feedback.correct} of ${feedback.total} correct`} onRetry={retry} next={next} />
      )}

      <p className="text-slate-700">{c.context_en}</p>

      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">
            Text <span className="font-normal text-slate-400" lang="fr">· Le texte</span>
          </h2>
          <div className="flex gap-2">
            <SpeakButton text={c.passage.map((p) => p.fr).join(" ")} size="md" label="Read the text aloud" className="ring-1 ring-slate-200" />
            {!feedback && (
              <Button size="sm" variant={showEn ? "primary" : "secondary"} onClick={() => setShowEn(!showEn)}>
                {showEn ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                {showEn ? "Hide English" : "Show English"}
              </Button>
            )}
          </div>
        </div>
        {translations ? (
          <div className="space-y-3">
            {c.passage.map((s, i) => (
              <Bilingual key={`${i}-${translations}`} fr={s.fr} en={s.en} reveal />
            ))}
          </div>
        ) : (
          <p className="text-lg leading-8 text-slate-900">
            {c.passage.map((s, i) => (
              <span key={i}>
                <FrText text={s.fr} />{" "}
              </span>
            ))}
          </p>
        )}
        {!translations && <p className="mt-4 text-xs text-slate-400">Click a word to see what it means. Try to answer before showing the English.</p>}
      </Card>

      <QuestionsBlock
        questions={c.questions}
        answers={answers}
        setAnswers={setAnswers}
        feedback={feedback}
        submitting={submitting}
        error={error}
        onSubmit={() => submit({ answers: c.questions.map((q) => answers[q.id] ?? null), durationSec: seconds() })}
      />
    </div>
  );
}

// ───────────────────────── Listening player ─────────────────────────

const SPEEDS = [
  { label: "Slow", rate: 0.7 },
  { label: "Normal", rate: 0.9 },
  { label: "Fast", rate: 1.05 },
];

function ListeningPlayer({ lines }: { lines: { fr: string; speaker?: string }[] }) {
  const { speechRate } = usePrefs();
  const [rate, setRate] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState<number | null>(null);
  const [plays, setPlays] = useState(0);
  const cancelled = useRef(false);
  const effectiveRate = rate ?? speechRate;
  const tts = useTtsSupported();

  useEffect(
    () => () => {
      cancelled.current = true;
      stopSpeaking();
    },
    [],
  );

  const play = async () => {
    if (playing) {
      cancelled.current = true;
      stopSpeaking();
      setPlaying(false);
      setCurrent(null);
      return;
    }
    cancelled.current = false;
    setPlaying(true);
    setPlays((p) => p + 1);
    for (let i = 0; i < lines.length; i++) {
      if (cancelled.current) break;
      setCurrent(i);
      await speak(lines[i].fr, { rate: effectiveRate });
      await new Promise((r) => setTimeout(r, 350));
    }
    setPlaying(false);
    setCurrent(null);
  };

  if (tts === false) {
    return <ErrorBox message="Your browser can't play French audio (speech synthesis unavailable). Try Chrome, Edge or Safari." />;
  }

  return (
    <Card className="flex flex-col items-center gap-4 bg-gradient-to-br from-brand-600 to-brand-800 p-8 text-white ring-0">
      <button
        onClick={play}
        className="flex size-20 items-center justify-center rounded-full bg-white text-(--color-brand-700) shadow-lg transition-transform hover:scale-105"
        aria-label={playing ? "Stop" : "Play recording"}
      >
        {playing ? <Pause className="size-9" /> : <Play className="ml-1 size-9" />}
      </button>
      <div className="flex h-8 items-end gap-1" aria-hidden>
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className={cn("w-1.5 rounded-full bg-white/70", playing ? "speaking-bar" : "")}
            style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${(i % 6) * 0.12}s`, transform: playing ? undefined : "scaleY(0.3)" }}
          />
        ))}
      </div>
      <p className="text-sm text-white/80">
        {playing && current !== null
          ? `Playing part ${current + 1} of ${lines.length}${lines[current].speaker ? ` — ${lines[current].speaker}` : ""}`
          : plays === 0
            ? "Press play and listen carefully. In the exam you hear each recording once or twice."
            : `Played ${plays} time${plays > 1 ? "s" : ""}`}
      </p>
      <div className="flex gap-1 rounded-xl bg-white/10 p-1">
        {SPEEDS.map((s) => (
          <button
            key={s.label}
            onClick={() => setRate(s.rate)}
            disabled={playing}
            className={cn(
              "flex items-center gap-1 rounded-lg px-3 py-1 text-sm font-medium",
              Math.abs(effectiveRate - s.rate) < 0.01 ? "bg-white text-(--color-brand-700)" : "text-white/80 hover:bg-white/10",
            )}
          >
            {s.label === "Slow" && <Snail className="size-3.5" />}
            {s.label}
          </button>
        ))}
      </div>
    </Card>
  );
}

// ───────────────────────── Listening comprehension ─────────────────────────

export function ListeningExercise({
  exercise,
  next,
}: {
  exercise: Exercise<ListeningComprehensionContent>;
  next?: { href: string; label: string };
}) {
  const c = exercise.content;
  const [answers, setAnswers] = useState<Answers>({});
  const { seconds, restart } = useElapsed(exercise.slug);
  const { result, setResult, submitting, error, submit } = useSubmit<GradedFeedback>(exercise.slug);
  const feedback = result?.feedback ?? null;

  return (
    <div className="space-y-6">
      {result && feedback && (
        <ResultBanner
          score={result.score}
          xp={result.xp}
          detail={`${feedback.correct} of ${feedback.total} correct`}
          onRetry={() => {
            setResult(null);
            setAnswers({});
            restart();
          }}
          next={next}
        />
      )}
      <p className="text-slate-700">{c.context_en}</p>
      <ListeningPlayer lines={c.script} />

      {feedback && (
        <Card className="p-6">
          <h2 className="mb-1 font-semibold text-slate-900">Transcript & translation</h2>
          <p className="mb-4 text-sm text-slate-500">Read along and listen again to catch what you missed.</p>
          <div className="space-y-3">
            {c.script.map((line, i) => (
              <Bilingual
                key={i}
                fr={line.fr}
                en={line.en}
                reveal
                prefix={line.speaker ? <span className="mr-1.5 text-xs font-semibold uppercase text-slate-400">{line.speaker}:</span> : undefined}
              />
            ))}
          </div>
        </Card>
      )}

      <QuestionsBlock
        questions={c.questions}
        answers={answers}
        setAnswers={setAnswers}
        feedback={feedback}
        submitting={submitting}
        error={error}
        onSubmit={() => submit({ answers: c.questions.map((q) => answers[q.id] ?? null), durationSec: seconds() })}
      />
    </div>
  );
}

// ───────────────────────── Dictation ─────────────────────────

export function DictationExercise({
  exercise,
  next,
}: {
  exercise: Exercise<ListeningDictationContent>;
  next?: { href: string; label: string };
}) {
  const c = exercise.content;
  const { speechRate } = usePrefs();
  const [texts, setTexts] = useState<string[]>(() => c.sentences.map(() => ""));
  const [playing, setPlaying] = useState<string | null>(null);
  const { seconds, restart } = useElapsed(exercise.slug);
  const { result, setResult, submitting, error, submit } = useSubmit<{ results: DiffResult[] }>(exercise.slug);

  useEffect(() => () => stopSpeaking(), []);

  const play = async (key: string, text: string, rate: number) => {
    if (playing === key) {
      stopSpeaking();
      setPlaying(null);
      return;
    }
    setPlaying(key);
    await speak(text, { rate });
    setPlaying((p) => (p === key ? null : p));
  };

  if (result) {
    return (
      <div className="space-y-4">
        <ResultBanner
          score={result.score}
          xp={result.xp}
          detail="Average word accuracy across all sentences"
          onRetry={() => {
            setResult(null);
            setTexts(c.sentences.map(() => ""));
            restart();
          }}
          next={next}
        />
        <DiffLegend />
        {result.feedback.results.map((r, i) => (
          <DiffLine key={i} result={r} label={`Sentence ${i + 1}`} />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-slate-700">{c.context_en}</p>
      <div className="flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-900">
        <Headphones className="mt-0.5 size-5 shrink-0" />
        <p>
          Play each sentence, then type exactly what you hear, with accents and punctuation. Use the slow button as often as you like. Translations
          appear after you submit.
        </p>
      </div>
      {c.sentences.map((s, i) => (
        <Card key={i} className="p-4">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-600">{i + 1}</span>
            <Button size="sm" variant={playing === `n${i}` ? "primary" : "secondary"} onClick={() => play(`n${i}`, s.fr, speechRate)}>
              <Volume2 className="size-4" /> Play
            </Button>
            <Button size="sm" variant={playing === `s${i}` ? "primary" : "ghost"} onClick={() => play(`s${i}`, s.fr, 0.6)}>
              <Snail className="size-4" /> Slowly
            </Button>
          </div>
          <input
            className={inputClass}
            value={texts[i]}
            onChange={(e) => setTexts(texts.map((t, j) => (j === i ? e.target.value : t)))}
            placeholder="Écrivez ce que vous entendez…"
            lang="fr"
            autoComplete="off"
            spellCheck={false}
          />
        </Card>
      ))}
      <AccentBar onInsert={(ch) => insertIntoFocused(ch)} />
      {error && <ErrorBox message={error} />}
      <Button size="lg" loading={submitting} onClick={() => submit({ answers: texts, durationSec: seconds() })}>
        <Send className="size-4" /> Check my dictation
      </Button>
    </div>
  );
}

// ───────────────────────── Accent helper ─────────────────────────

const ACCENTS = ["é", "è", "ê", "à", "â", "ç", "î", "ï", "ô", "û", "ù", "ë", "œ", "«", "»"];

/** Inserts a character into whichever input/textarea last had focus. */
function insertIntoFocused(ch: string) {
  const el = lastFocused;
  if (!el) return;
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
  setter?.call(el, el.value.slice(0, start) + ch + el.value.slice(end));
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.focus();
  el.setSelectionRange(start + ch.length, start + ch.length);
}

let lastFocused: HTMLInputElement | HTMLTextAreaElement | null = null;
if (typeof document !== "undefined") {
  document.addEventListener("focusin", (e) => {
    const t = e.target;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) lastFocused = t;
  });
}

export function AccentBar({ onInsert = insertIntoFocused }: { onInsert?: (ch: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-xs text-slate-500">Accents:</span>
      {ACCENTS.map((a) => (
        <button
          key={a}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onInsert(a)}
          className="h-8 min-w-8 rounded-lg bg-surface px-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-brand-50 hover:text-brand-700"
        >
          {a}
        </button>
      ))}
    </div>
  );
}
