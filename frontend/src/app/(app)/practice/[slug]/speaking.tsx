"use client";

import { AlertTriangle, Bot, CheckCircle2, Flag, Keyboard, Loader2, Mic, MicOff, Play, Send, Sparkles, Square, User as UserIcon, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bilingual, FrText, SpeakButton } from "@/components/translate";
import { Badge, Button, Card, cn, ErrorBox, inputClass } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth, usePrefs } from "@/lib/auth";
import { speak, stopSpeaking, useSpeechRecognition } from "@/lib/speech";
import type { DiffResult, Evaluation, Exercise, SpeakingConversationContent, SpeakingPronunciationContent, SpeakingReply } from "@/lib/types";
import { DiffLegend, DiffLine, EvaluationView, ResultBanner, useClock, useElapsed, type SubmitResponse } from "@/components/practice";

// ───────────────────────── Voice conversation ─────────────────────────

interface Turn {
  role: "bot" | "user";
  fr: string;
  en?: string;
  correction?: SpeakingReply["correction"];
}

type Phase = "intro" | "active" | "finishing" | "done";

function SpeakingBars({ active }: { active: boolean }) {
  return (
    <span className="flex h-4 items-end gap-0.5" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn("w-1 rounded-full bg-current", active && "speaking-bar")}
          style={{ height: "100%", animationDelay: `${i * 0.15}s`, transform: active ? undefined : "scaleY(0.3)" }}
        />
      ))}
    </span>
  );
}

export function ConversationExercise({ exercise }: { exercise: Exercise<SpeakingConversationContent> }) {
  const c = exercise.content;
  const { meta } = useAuth();
  const { speechRate } = usePrefs();
  const [phase, setPhase] = useState<Phase>("intro");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [thinking, setThinking] = useState(false);
  const [botSpeaking, setBotSpeaking] = useState(false);
  const [autoListen, setAutoListen] = useState(true);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState("");
  const [complete, setComplete] = useState(false);
  const [source, setSource] = useState<"ai" | "scripted" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ feedback: Evaluation; xp: number } | null>(null);
  const { seconds, restart } = useElapsed(exercise.slug);
  const clock = useClock(phase === "active");
  const endRef = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const turnsRef = useRef<Turn[]>([]);
  const userTurns = turns.filter((t) => t.role === "user").length;

  useEffect(() => {
    turnsRef.current = turns;
  }, [turns]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns, thinking]);

  const sendRef = useRef<(text: string) => void>(() => {});
  const rec = useSpeechRecognition({ lang: "fr-FR", onFinal: (text) => sendRef.current(text) });
  const micAvailable = rec.supported && !rec.denied;
  const startListening = rec.start;

  /** Bot says a line out loud, then (optionally) hands the microphone back. */
  const botSay = useCallback(
    async (fr: string, thenListen: boolean) => {
      setBotSpeaking(true);
      await speak(fr, { rate: speechRate });
      if (!alive.current) return;
      setBotSpeaking(false);
      if (thenListen && autoListen && micAvailable && !typing) startListening();
    },
    [speechRate, autoListen, micAvailable, typing, startListening],
  );

  const send = useCallback(
    async (text: string) => {
      const said = text.trim();
      if (!said || thinking) return;
      setError(null);
      const history = [...turnsRef.current, { role: "user" as const, fr: said }];
      setTurns(history);
      setThinking(true);
      try {
        const res = await api<{ reply: SpeakingReply; source: "ai" | "scripted" }>(`/speaking/${exercise.slug}/reply`, {
          body: { history: history.map(({ role, fr }) => ({ role, fr })) },
        });
        if (!alive.current) return;
        setSource(res.source);
        const r = res.reply;
        const updated: Turn[] = [
          ...history.slice(0, -1),
          { role: "user", fr: said, en: r.user_text_en, correction: r.correction },
          { role: "bot", fr: r.reply_fr, en: r.reply_en },
        ];
        setTurns(updated);
        setThinking(false);
        const done = r.conversation_complete || updated.filter((t) => t.role === "user").length >= c.max_turns;
        if (done) setComplete(true);
        await botSay(r.reply_fr, !done);
      } catch (e) {
        if (!alive.current) return;
        setThinking(false);
        setError((e as Error).message);
      }
    },
    [thinking, exercise.slug, c.max_turns, botSay],
  );

  useEffect(() => {
    sendRef.current = send;
  }, [send]);

  const start = async () => {
    const opening: Turn = { role: "bot", fr: c.opening.fr, en: c.opening.en };
    setTurns([opening]);
    setPhase("active");
    setComplete(false);
    restart();
    clock.reset();
    await botSay(opening.fr, true);
  };

  const finish = async () => {
    rec.cancel();
    stopSpeaking();
    setBotSpeaking(false);
    setPhase("finishing");
    setError(null);
    try {
      const res = await api<{ feedback: Evaluation; xp: number }>(`/speaking/${exercise.slug}/finish`, {
        body: { transcript: turns.map(({ role, fr }) => ({ role, fr })), durationSec: seconds() },
      });
      setResult(res);
      setPhase("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
      setPhase("active");
    }
  };

  const reset = () => {
    rec.cancel();
    stopSpeaking();
    setTurns([]);
    setResult(null);
    setComplete(false);
    setError(null);
    setPhase("intro");
  };

  const submitTyped = () => {
    const t = draft;
    setDraft("");
    void send(t);
  };

  // ── Done: evaluation ──
  if (phase === "done" && result) {
    return (
      <div className="space-y-4">
        <EvaluationView evaluation={result.feedback} xp={result.xp} onRetry={reset} originalLabel="What you said, in English" />
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-slate-900">Conversation transcript</h3>
          <div className="space-y-3">
            {turns.map((t, i) => (
              <Bilingual
                key={i}
                fr={t.fr}
                en={t.en ?? ""}
                reveal
                prefix={<span className="mr-1.5 text-xs font-semibold uppercase text-slate-400">{t.role === "bot" ? c.bot_name : "You"}:</span>}
              />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  // ── Intro ──
  if (phase === "intro") {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card className="p-6">
            <h2 className="mb-2 font-semibold text-slate-900">The situation</h2>
            <Bilingual fr={c.scenario_fr} en={c.scenario_en} reveal frClassName="font-medium" />
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-semibold uppercase text-slate-400">You are</dt>
                <dd className="mt-0.5 text-slate-800">{c.user_role_en}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <dt className="text-xs font-semibold uppercase text-slate-400">You&rsquo;ll talk to</dt>
                <dd className="mt-0.5 text-slate-800">{c.bot_name}</dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-slate-400">Your goal</dt>
                <dd className="mt-0.5 text-slate-800">{c.goal_en}</dd>
              </div>
              {c.exam_task_en && (
                <div className="rounded-xl bg-rose-50 p-3 sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase text-rose-400">Exam task</dt>
                  <dd className="mt-0.5 text-rose-900">{c.exam_task_en}</dd>
                </div>
              )}
            </dl>
          </Card>
          {!micAvailable && (
            <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <p>
                Your browser doesn&rsquo;t support speech recognition, so you&rsquo;ll type your answers instead. The bot will still speak. For the full voice
                experience use Chrome or Edge on a computer.
              </p>
            </div>
          )}
          <Card className="flex flex-col items-center gap-4 p-8 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <Bot className="size-8" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Ready when you are</p>
              <p className="text-sm text-slate-500">
                {c.bot_name} will start. Speak after the beep; the microphone stops when you pause. About {c.max_turns} exchanges.
              </p>
            </div>
            <Button size="lg" onClick={start}>
              <Play className="size-4" /> Start the conversation
            </Button>
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              {meta?.ai ? (
                <>
                  <Sparkles className="size-3.5 text-emerald-600" /> Free conversation with the AI partner
                </>
              ) : (
                "Guided mode: the bot follows a prepared script"
              )}
            </p>
          </Card>
        </div>
        <KeyPhrases phrases={c.key_phrases} />
      </div>
    );
  }

  // ── Active conversation ──
  const canSpeak = !thinking && !botSpeaking && phase === "active";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Card className="flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <Bot className="size-4" />
              </span>
              <div>
                <p className="font-semibold text-slate-900">{c.bot_name}</p>
                <p className="text-xs text-slate-500">
                  {thinking ? "thinking…" : botSpeaking ? "speaking…" : rec.listening ? "listening to you…" : "waiting for you"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {source && <Badge color={source === "ai" ? "green" : "amber"}>{source === "ai" ? "AI partner" : "Guided script"}</Badge>}
              <span className="tabular-nums">{clock.label}</span>
              <span>
                · turn {Math.min(userTurns + 1, c.max_turns)}/{c.max_turns}
              </span>
            </div>
          </div>

          <div className="max-h-[52vh] min-h-72 space-y-4 overflow-y-auto bg-slate-50/50 p-5">
            {turns.map((t, i) =>
              t.role === "bot" ? (
                <div key={i} className="flex gap-2 pr-10">
                  <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
                    <Bot className="size-3.5" />
                  </span>
                  <div className="min-w-0 rounded-2xl rounded-tl-sm bg-surface px-4 py-3 shadow-sm ring-1 ring-slate-200">
                    <Bilingual fr={t.fr} en={t.en ?? ""} />
                  </div>
                </div>
              ) : (
                <div key={i} className="flex flex-col items-end gap-1.5 pl-10">
                  <div className="flex gap-2">
                    <div className="min-w-0 rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-3 text-white">
                      <p lang="fr">{t.fr}</p>
                      {t.en && <p className="mt-0.5 text-sm italic text-white/75">{t.en}</p>}
                    </div>
                    <span className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600">
                      <UserIcon className="size-3.5" />
                    </span>
                  </div>
                  {t.correction?.has_error && (
                    <div className="mr-9 max-w-md rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
                      <p className="flex flex-wrap items-center gap-1">
                        <span className="font-semibold">Better:</span>
                        <span lang="fr" className="font-medium text-emerald-700">
                          <FrText text={t.correction.corrected} />
                        </span>
                        <SpeakButton text={t.correction.corrected} />
                      </p>
                      <p className="text-xs text-amber-800">{t.correction.explanation_en}</p>
                    </div>
                  )}
                </div>
              ),
            )}
            {thinking && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin text-brand-600" /> {c.bot_name} is thinking…
              </div>
            )}
            {rec.listening && rec.interim && (
              <div className="flex justify-end pl-10">
                <p className="rounded-2xl rounded-tr-sm bg-brand-100 px-4 py-3 italic text-brand-900" lang="fr">
                  {rec.interim}…
                </p>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t border-slate-100 p-4">
            {complete ? (
              <div className="flex flex-col items-center gap-3 text-center">
                <p className="flex items-center gap-2 font-medium text-emerald-700">
                  <CheckCircle2 className="size-5" /> The conversation is complete.
                </p>
                <Button size="lg" onClick={finish} variant="success" loading={phase === "finishing"}>
                  <Flag className="size-4" /> Get my feedback
                </Button>
              </div>
            ) : typing || !micAvailable ? (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  submitTyped();
                }}
              >
                <input
                  className={inputClass}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Tapez votre réponse en français…"
                  lang="fr"
                  disabled={!canSpeak}
                  autoFocus
                />
                <Button type="submit" disabled={!canSpeak || !draft.trim()}>
                  <Send className="size-4" />
                </Button>
                {micAvailable && (
                  <Button type="button" variant="ghost" onClick={() => setTyping(false)} title="Use the microphone">
                    <Mic className="size-4" />
                  </Button>
                )}
              </form>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="flex items-center gap-4">
                  <Button variant="ghost" size="sm" onClick={() => setTyping(true)} title="Type instead">
                    <Keyboard className="size-4" /> Type
                  </Button>
                  <button
                    onClick={() => (rec.listening ? rec.stop() : rec.start())}
                    disabled={!canSpeak && !rec.listening}
                    className={cn(
                      "flex size-20 items-center justify-center rounded-full text-white shadow-lg transition-all disabled:cursor-not-allowed disabled:opacity-40",
                      rec.listening ? "mic-live bg-accent-500" : "bg-brand-600 hover:scale-105 hover:bg-brand-700",
                    )}
                    aria-label={rec.listening ? "Stop listening" : "Speak"}
                  >
                    {rec.listening ? <Square className="size-7 fill-current" /> : botSpeaking ? <SpeakingBars active /> : <Mic className="size-8" />}
                  </button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const lastBot = [...turns].reverse().find((t) => t.role === "bot");
                      if (lastBot) void botSay(lastBot.fr, false);
                    }}
                    disabled={!canSpeak}
                    title="Repeat the last line"
                  >
                    <Volume2 className="size-4" /> Repeat
                  </Button>
                </div>
                <p className="text-xs text-slate-500">
                  {rec.listening
                    ? "Listening… pause when you've finished, or press stop."
                    : botSpeaking
                      ? `${c.bot_name} is speaking…`
                      : thinking
                        ? "One moment…"
                        : "Tap the microphone and answer in French"}
                </p>
                <label className="flex items-center gap-2 text-xs text-slate-500">
                  <input type="checkbox" checked={autoListen} onChange={(e) => setAutoListen(e.target.checked)} className="accent-brand-600" />
                  Turn the microphone on automatically after the bot speaks
                </label>
              </div>
            )}
            {(rec.error || error) && (
              <div className="mt-3">
                <ErrorBox message={(rec.error ?? error)!} />
              </div>
            )}
          </div>
        </Card>
        {!complete && userTurns > 0 && (
          <div className="flex justify-end">
            <Button variant="secondary" onClick={finish} loading={phase === "finishing"}>
              <Flag className="size-4" /> End & get feedback
            </Button>
          </div>
        )}
        {phase === "finishing" && complete && (
          <p className="flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" /> Marking your conversation…
          </p>
        )}
      </div>
      <div className="space-y-4">
        <Card className="p-5 text-sm">
          <p className="text-xs font-semibold uppercase text-slate-400">Your goal</p>
          <p className="mt-1 text-slate-700">{c.goal_en}</p>
        </Card>
        <KeyPhrases phrases={c.key_phrases} />
      </div>
    </div>
  );
}

function KeyPhrases({ phrases }: { phrases: { fr: string; en: string }[] }) {
  return (
    <Card className="p-5 lg:sticky lg:top-20 lg:self-start">
      <h3 className="font-semibold text-slate-900">Key phrases</h3>
      <p className="mb-3 text-xs text-slate-500" lang="fr">
        Expressions utiles: try to use them!
      </p>
      <div className="space-y-2">
        {phrases.map((p, i) => (
          <Bilingual key={i} fr={p.fr} en={p.en} reveal frClassName="text-sm font-medium" />
        ))}
      </div>
    </Card>
  );
}

// ───────────────────────── Pronunciation drill ─────────────────────────

export function PronunciationExercise({
  exercise,
  next,
}: {
  exercise: Exercise<SpeakingPronunciationContent>;
  next?: { href: string; label: string };
}) {
  const c = exercise.content;
  const [transcripts, setTranscripts] = useState<string[]>(() => c.sentences.map(() => ""));
  const [active, setActive] = useState<number | null>(null);
  const activeRef = useRef<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(SubmitResponse & { feedback: { results: DiffResult[] } }) | null>(null);
  const { seconds, restart } = useElapsed(exercise.slug);

  const rec = useSpeechRecognition({
    lang: "fr-FR",
    onFinal: (text) => {
      const idx = activeRef.current;
      if (idx === null) return;
      setTranscripts((ts) => ts.map((t, i) => (i === idx ? text : t)));
    },
  });

  useEffect(() => () => stopSpeaking(), []);

  const record = (i: number) => {
    if (rec.listening && active === i) return rec.stop();
    activeRef.current = i;
    setActive(i);
    rec.start();
  };

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await api<SubmitResponse & { feedback: { results: DiffResult[] } }>(`/exercises/${exercise.slug}/submit`, {
        body: { transcripts, durationSec: seconds() },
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
        <ResultBanner
          score={result.score}
          xp={result.xp}
          detail="How closely the speech recogniser understood you"
          onRetry={() => {
            setResult(null);
            setTranscripts(c.sentences.map(() => ""));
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

  const recorded = transcripts.filter((t) => t.trim()).length;

  return (
    <div className="space-y-5">
      <p className="text-slate-700">{c.context_en}</p>
      {!rec.supported && (
        <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <MicOff className="mt-0.5 size-5 shrink-0" />
          <p>Speech recognition isn&rsquo;t available in this browser. Use Chrome or Edge on a computer to record your voice.</p>
        </div>
      )}
      <p className="text-sm text-slate-500">
        Listen to the model, then press the microphone and read the sentence aloud. The recogniser writes down what it understood, so the closer it is, the
        clearer your pronunciation.
      </p>
      {c.sentences.map((s, i) => {
        const isActive = rec.listening && active === i;
        return (
          <Card key={i} className={cn("p-5 transition-shadow", isActive && "ring-2 ring-accent-500")}>
            <div className="flex items-start gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-600">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <Bilingual fr={s.fr} en={s.en} reveal frClassName="text-lg font-medium" />
                {s.tip_en && <p className="mt-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900">💡 {s.tip_en}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button
                    size="sm"
                    variant={isActive ? "danger" : "primary"}
                    onClick={() => record(i)}
                    disabled={!rec.supported || (rec.listening && !isActive)}
                    className={cn(isActive && "mic-live")}
                  >
                    {isActive ? <Square className="size-3.5 fill-current" /> : <Mic className="size-4" />}
                    {isActive ? "Stop" : transcripts[i] ? "Record again" : "Record"}
                  </Button>
                  {isActive && rec.interim && (
                    <span className="text-sm italic text-slate-500" lang="fr">
                      {rec.interim}…
                    </span>
                  )}
                  {!isActive && transcripts[i] && (
                    <span className="text-sm text-slate-700">
                      <span className="text-xs font-semibold uppercase text-slate-400">Heard: </span>
                      <span lang="fr">{transcripts[i]}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Card>
        );
      })}
      {rec.error && <ErrorBox message={rec.error} />}
      {error && <ErrorBox message={error} />}
      <div className="flex items-center gap-3">
        <Button size="lg" onClick={submit} loading={submitting} disabled={recorded === 0}>
          <Send className="size-4" /> Score my pronunciation
        </Button>
        <span className="text-sm text-slate-500">
          {recorded}/{c.sentences.length} recorded
        </span>
      </div>
    </div>
  );
}
