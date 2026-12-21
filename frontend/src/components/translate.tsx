"use client";

import { BookmarkCheck, BookmarkPlus, Languages, Loader2, Volume2, X } from "lucide-react";
import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { usePrefs } from "@/lib/auth";
import { speak, stopSpeaking } from "@/lib/speech";
import { cn } from "./ui";

// ───────────────────────── Word popover context ─────────────────────────

interface PopoverTarget {
  word: string;
  context: string;
  rect: DOMRect;
  el: HTMLElement;
}

const WordPopoverContext = createContext<((t: PopoverTarget) => void) | null>(null);

interface WordInfo {
  word: string;
  translation: string;
  pos: string;
  provider: string;
}

export function WordPopoverProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<PopoverTarget | null>(null);
  const [info, setInfo] = useState<WordInfo | null>(null);
  const [sentence, setSentence] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentenceLoading, setSentenceLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const { speechRate } = usePrefs();

  const close = useCallback(() => {
    target?.el.removeAttribute("data-active");
    setTarget(null);
  }, [target]);

  const open = useCallback((t: PopoverTarget) => {
    setTarget((prev) => {
      prev?.el.removeAttribute("data-active");
      return t;
    });
    t.el.setAttribute("data-active", "true");
    setInfo(null);
    setSentence(null);
    setError(null);
    setSaved(false);
    setLoading(true);
    api<WordInfo>(`/translate/word?w=${encodeURIComponent(t.word)}`)
      .then(setInfo)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!target) return;
    const onDown = (e: MouseEvent) => {
      const el = e.target as HTMLElement;
      if (boxRef.current?.contains(el) || el.closest(".fr-word")) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onScroll = () => close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [target, close]);

  const translateSentence = async () => {
    if (!target) return;
    setSentenceLoading(true);
    try {
      const res = await api<{ translation: string }>("/translate", { body: { text: target.context, source: "fr", target: "en" } });
      setSentence(res.translation);
    } catch (e) {
      setSentence((e as Error).message);
    } finally {
      setSentenceLoading(false);
    }
  };

  const save = async () => {
    if (!target || !info) return;
    try {
      await api("/vocabulary", { body: { word_fr: info.word, word_en: info.translation, context_fr: target.context.slice(0, 900) } });
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  // Position below the word, clamped to the viewport.
  let style: React.CSSProperties = {};
  if (target && typeof window !== "undefined") {
    const width = Math.min(320, window.innerWidth - 16);
    const left = Math.max(8, Math.min(target.rect.left + target.rect.width / 2 - width / 2, window.innerWidth - width - 8));
    const below = target.rect.bottom + 8;
    const placeAbove = below + 220 > window.innerHeight && target.rect.top > 240;
    style = placeAbove ? { left, width, bottom: window.innerHeight - target.rect.top + 8 } : { left, width, top: below };
  }

  return (
    <WordPopoverContext.Provider value={open}>
      {children}
      {target && (
        <div
          ref={boxRef}
          role="dialog"
          aria-label={`Translation of ${target.word}`}
          className="fixed z-50 rounded-2xl bg-surface p-4 shadow-xl ring-1 ring-slate-200"
          style={style}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-lg font-semibold text-slate-900" lang="fr">
                {info?.word ?? target.word}
              </p>
              {info?.pos && <p className="text-xs uppercase tracking-wide text-slate-400">{info.pos}</p>}
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                onClick={() => speak(info?.word ?? target.word, { rate: speechRate })}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                aria-label="Listen"
                title="Listen"
              >
                <Volume2 className="size-4" />
              </button>
              <button onClick={close} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close">
                <X className="size-4" />
              </button>
            </div>
          </div>
          <div className="mt-2 min-h-6 text-slate-700">
            {loading && <Loader2 className="size-4 animate-spin text-brand-600" />}
            {error && <p className="text-sm text-rose-600">{error}</p>}
            {info && <p className="font-medium text-brand-700">{info.translation}</p>}
          </div>
          {target.context !== target.word && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              {sentence ? (
                <p className="text-sm italic text-slate-600">“{sentence}”</p>
              ) : (
                <button onClick={translateSentence} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline" disabled={sentenceLoading}>
                  {sentenceLoading ? <Loader2 className="size-3.5 animate-spin" /> : <Languages className="size-3.5" />}
                  Translate the whole sentence
                </button>
              )}
            </div>
          )}
          {info && (
            <button
              onClick={save}
              disabled={saved}
              className={cn(
                "mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium",
                saved ? "bg-emerald-50 text-emerald-700" : "bg-brand-50 text-brand-700 hover:bg-brand-100",
              )}
            >
              {saved ? <BookmarkCheck className="size-4" /> : <BookmarkPlus className="size-4" />}
              {saved ? "Saved to My Vocabulary" : "Save to My Vocabulary"}
            </button>
          )}
        </div>
      )}
    </WordPopoverContext.Provider>
  );
}

// ───────────────────────── FrText: clickable words ─────────────────────────

const WORD_RE = /([A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+)*(?:-[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ]+)*['’]?)/;

/** Cheap heuristic for mixed-language content (tables, markdown): does this string look French? */
export function looksFrench(text: string) {
  return /[àâçéèêëîïôûùüÿœ«»]|\b(je|j'|tu|il|elle|nous|vous|ils|elles|le|la|les|un|une|des|du|de|est|sont|que|qui|avec|pour|dans|sur|pas|très|bonjour|merci)\b/i.test(
    text,
  );
}

/** Renders French text where every word can be clicked to see its translation. */
export function FrText({ text, context, className }: { text: string; context?: string; className?: string }) {
  const open = useContext(WordPopoverContext);
  const parts = useMemo(() => text.split(WORD_RE), [text]);
  if (!open) return <span lang="fr" className={className}>{text}</span>;

  const activate = (el: HTMLElement, word: string) => open({ word, context: context ?? text, rect: el.getBoundingClientRect(), el });

  return (
    <span lang="fr" className={className}>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span
            key={i}
            role="button"
            tabIndex={0}
            className="fr-word"
            onClick={(e) => activate(e.currentTarget, part)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                activate(e.currentTarget, part);
              }
            }}
          >
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </span>
  );
}

// ───────────────────────── Speak button ─────────────────────────

export function SpeakButton({ text, className, label = "Listen", size = "sm" }: { text: string; className?: string; label?: string; size?: "sm" | "md" }) {
  const { speechRate } = usePrefs();
  const [active, setActive] = useState(false);
  const onClick = async () => {
    if (active) {
      stopSpeaking();
      setActive(false);
      return;
    }
    setActive(true);
    await speak(text, { rate: speechRate });
    setActive(false);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg transition-colors",
        size === "sm" ? "size-7" : "size-9",
        active ? "bg-brand-600 text-white" : "text-slate-400 hover:bg-brand-50 hover:text-brand-600",
        className,
      )}
      aria-label={active ? "Stop" : label}
      title={active ? "Stop" : label}
    >
      <Volume2 className={size === "sm" ? "size-4" : "size-5"} />
    </button>
  );
}

// ───────────────────────── Bilingual line ─────────────────────────

/**
 * A French line with its English translation. Words are clickable, the line can be read
 * aloud and the English can be toggled. `reveal` overrides the learner's global preference.
 */
export function Bilingual({
  fr,
  en,
  reveal,
  speakable = true,
  className,
  frClassName,
  prefix,
}: {
  fr: string;
  en: string;
  reveal?: boolean;
  speakable?: boolean;
  className?: string;
  frClassName?: string;
  prefix?: ReactNode;
}) {
  const { showTranslations } = usePrefs();
  const defaultShown = reveal ?? showTranslations;
  const [override, setOverride] = useState<boolean | null>(null);
  const shown = override ?? defaultShown;
  const hasEn = en && en !== "—";

  return (
    <div className={cn("group flex items-start gap-2", className)}>
      <div className="min-w-0 flex-1">
        <p className={cn("leading-relaxed text-slate-900", frClassName)}>
          {prefix}
          <FrText text={fr} />
        </p>
        {hasEn && shown && <p className="mt-0.5 text-sm italic leading-relaxed text-slate-500">{en}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
        {speakable && <SpeakButton text={fr} />}
        {hasEn && (
          <button
            type="button"
            onClick={() => setOverride(!shown)}
            className={cn(
              "inline-flex h-7 items-center rounded-lg px-1.5 text-[11px] font-bold tracking-wide transition-colors",
              shown ? "bg-brand-50 text-brand-700" : "text-slate-400 hover:bg-slate-100 hover:text-slate-700",
            )}
            aria-pressed={shown}
            title={shown ? "Hide English" : "Show English"}
          >
            EN
          </button>
        )}
      </div>
    </div>
  );
}

// ───────────────────────── Translate any selection ─────────────────────────

export function SelectionTranslator() {
  const [sel, setSel] = useState<{ text: string; x: number; y: number } | null>(null);
  const [result, setResult] = useState<{ text: string; from: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const { speechRate } = usePrefs();

  useEffect(() => {
    const onUp = (e: MouseEvent | TouchEvent) => {
      if (boxRef.current?.contains(e.target as Node)) return;
      const target = e.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable=true], .no-select-translate")) return;
      setTimeout(() => {
        const s = window.getSelection();
        const text = s?.toString().trim() ?? "";
        if (!s || s.rangeCount === 0 || text.length < 2 || text.length > 500) return;
        const rect = s.getRangeAt(0).getBoundingClientRect();
        setSel({ text, x: rect.left + rect.width / 2, y: rect.bottom });
        setResult(null);
        setSaved(false);
      }, 10);
    };
    const onDown = (e: MouseEvent) => {
      if (boxRef.current?.contains(e.target as Node)) return;
      setSel(null);
    };
    const onScroll = () => setSel(null);
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchend", onUp);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("touchend", onUp);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, []);

  if (!sel) return null;

  const translate = async () => {
    setLoading(true);
    try {
      const res = await api<{ translation: string; source: string }>("/translate", { body: { text: sel.text, source: "auto" } });
      setResult({ text: res.translation, from: res.source });
    } catch (e) {
      setResult({ text: (e as Error).message, from: "error" });
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (!result || result.from !== "fr") return;
    await api("/vocabulary", { body: { word_fr: sel.text, word_en: result.text } }).catch(() => {});
    setSaved(true);
  };

  const width = 300;
  const left = Math.max(8, Math.min(sel.x - width / 2, window.innerWidth - width - 8));
  const top = Math.min(sel.y + 10, window.innerHeight - 60);

  return (
    <div ref={boxRef} className="no-print fixed z-50" style={{ left, top, width }}>
      {!result ? (
        <button
          onClick={translate}
          className="mx-auto flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Languages className="size-4" />}
          Translate selection
        </button>
      ) : (
        <div className="rounded-2xl bg-surface p-4 shadow-xl ring-1 ring-slate-200">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              {result.from === "fr" ? "French → English" : result.from === "en" ? "English → French" : "Error"}
            </p>
            <button onClick={() => setSel(null)} className="text-slate-400 hover:text-slate-600" aria-label="Close">
              <X className="size-4" />
            </button>
          </div>
          <p className="mt-1 text-slate-800">{result.text}</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => speak(result.from === "fr" ? sel.text : result.text, { rate: speechRate })}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-brand-700 hover:bg-brand-50"
            >
              <Volume2 className="size-4" /> Listen in French
            </button>
            {result.from === "fr" && sel.text.split(/\s+/).length <= 6 && (
              <button onClick={save} disabled={saved} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm text-brand-700 hover:bg-brand-50">
                {saved ? <BookmarkCheck className="size-4" /> : <BookmarkPlus className="size-4" />}
                {saved ? "Saved" : "Save"}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
