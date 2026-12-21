"use client";

import { BookOpenCheck, ClipboardList, Eye, EyeOff, Lightbulb, MessageSquareQuote, Send, Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Bilingual } from "@/components/translate";
import { Badge, Button, Card, cn, ErrorBox } from "@/components/ui";
import { api } from "@/lib/api";
import type { Evaluation, Exercise, WritingContent } from "@/lib/types";
import { AccentBar } from "./comprehension";
import { EvaluationView, useClock, useElapsed } from "@/components/practice";

function countWords(text: string) {
  return text.trim() ? text.trim().split(/[\s'’]+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length : 0;
}

export function WritingExercise({ exercise }: { exercise: Exercise<WritingContent> }) {
  const c = exercise.content;
  const draftKey = `gf_draft_${exercise.slug}`;
  // This component only renders after the exercise has loaded on the client, so localStorage is available.
  const [text, setText] = useState(() => (typeof window === "undefined" ? "" : (window.localStorage.getItem(draftKey) ?? "")));
  const [showModel, setShowModel] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ feedback: Evaluation; xp: number } | null>(null);
  const { seconds, restart } = useElapsed(exercise.slug);
  const clock = useClock(!result);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Autosave the draft locally.
  useEffect(() => {
    const id = setTimeout(() => {
      if (text) window.localStorage.setItem(draftKey, text);
    }, 400);
    return () => clearTimeout(id);
  }, [text, draftKey]);

  const words = countWords(text);
  const inRange = words >= c.min_words && words <= c.max_words;

  const insert = (phrase: string) => {
    const el = textareaRef.current;
    if (!el) return setText((t) => (t ? `${t} ${phrase}` : phrase));
    const start = el.selectionStart;
    const next = text.slice(0, start) + phrase + text.slice(el.selectionEnd);
    setText(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + phrase.length, start + phrase.length);
    });
  };

  const evaluate = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api<{ feedback: Evaluation; xp: number }>(`/writing/${exercise.slug}/evaluate`, {
        body: { text, durationSec: seconds() },
      });
      setResult(res);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="space-y-4">
        <EvaluationView
          evaluation={result.feedback}
          xp={result.xp}
          onRetry={() => {
            setResult(null);
            restart();
            clock.reset();
          }}
        />
        <Card className="p-5">
          <h3 className="font-semibold text-slate-900">Your original text</h3>
          <p className="mt-2 whitespace-pre-line text-slate-700" lang="fr">
            {text}
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-3"
            onClick={() => {
              window.localStorage.removeItem(draftKey);
              setText("");
              setResult(null);
              restart();
              clock.reset();
            }}
          >
            Start a fresh answer
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <Card className="p-5">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <ClipboardList className="size-4 text-brand-600" />
            <h2 className="font-semibold text-slate-900">The task</h2>
            <Badge>{c.format_en}</Badge>
            <Badge color="blue">
              {c.min_words}–{c.max_words} words
            </Badge>
          </div>
          <Bilingual fr={c.task_fr} en={c.task_en} reveal frClassName="font-medium" />
        </Card>

        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor="answer" className="font-semibold text-slate-900">
              Your answer <span className="font-normal text-slate-400" lang="fr">· Votre réponse</span>
            </label>
            <span className="flex items-center gap-1 text-sm tabular-nums text-slate-500">
              <Timer className="size-4" /> {clock.label}
            </span>
          </div>
          <textarea
            id="answer"
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={14}
            lang="fr"
            spellCheck={false}
            placeholder="Écrivez votre texte ici…"
            className="no-select-translate block w-full resize-y rounded-xl border-0 bg-slate-50 p-4 leading-relaxed text-slate-900 ring-1 ring-slate-200 placeholder:text-slate-400 focus:bg-surface focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <AccentBar />
            <span
              className={cn(
                "text-sm font-medium tabular-nums",
                words === 0 ? "text-slate-400" : inRange ? "text-emerald-600" : words > c.max_words ? "text-rose-600" : "text-amber-600",
              )}
            >
              {words} / {c.min_words}–{c.max_words} words
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-400">Your draft is saved in this browser automatically.</p>
          {error && (
            <div className="mt-3">
              <ErrorBox message={error} />
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={evaluate} loading={submitting} disabled={words === 0}>
              <Send className="size-4" /> {submitting ? "Marking your text…" : "Get feedback"}
            </Button>
            {words > 0 && !inRange && (
              <span className="text-sm text-amber-700">
                {words < c.min_words ? "Below the word count: the exam penalises short answers." : "Above the word limit: you may lose points."}
              </span>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <button onClick={() => setShowModel(!showModel)} className="flex w-full items-center justify-between gap-2 text-left">
            <span className="flex items-center gap-2 font-semibold text-slate-900">
              <BookOpenCheck className="size-4 text-emerald-600" /> Model answer
            </span>
            <span className="flex items-center gap-1 text-sm text-brand-600">
              {showModel ? <EyeOff className="size-4" /> : <Eye className="size-4" />} {showModel ? "Hide" : "Show"}
            </span>
          </button>
          {showModel ? (
            <div className="mt-4 space-y-2">
              {c.model_answer.map((p, i) => (
                <Bilingual key={i} fr={p.fr} en={p.en} />
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm text-slate-500">Try writing your own answer first, then compare.</p>
          )}
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
        <Card className="p-5">
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <MessageSquareQuote className="size-4 text-brand-600" /> Useful phrases
          </h3>
          <p className="mb-3 text-xs text-slate-500">Click + to insert one at your cursor.</p>
          <div className="space-y-2">
            {c.useful_phrases.map((p, i) => (
              <div key={i} className="flex items-start gap-1">
                <Bilingual fr={p.fr} en={p.en} className="flex-1" frClassName="text-sm" />
                <button
                  onClick={() => insert(p.fr)}
                  className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-lg leading-none text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                  title="Insert into my answer"
                >
                  +
                </button>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <Lightbulb className="size-4 text-amber-500" /> Tips
          </h3>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
            {c.tips_en.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-400" />
                {t}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-slate-900">How it is marked</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
            {c.criteria_en.map((t, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-400" />
                {t}
              </li>
            ))}
          </ul>
        </Card>
      </aside>
    </div>
  );
}
