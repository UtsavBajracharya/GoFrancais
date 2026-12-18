"use client";

import { ArrowLeftRight, BookmarkCheck, BookmarkPlus, Check, Copy, History, Languages, Trash2, Volume2, X } from "lucide-react";
import { useState } from "react";
import { FrText } from "@/components/translate";
import { Button, Card, cn, EmptyState, ErrorBox, formatDateTime, PageHeader } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { useAuth, usePrefs } from "@/lib/auth";
import { speak } from "@/lib/speech";

type Lang = "fr" | "en" | "auto";

interface HistoryItem {
  id: number;
  source_text: string;
  translated: string;
  source_lang: "fr" | "en";
  target_lang: "fr" | "en";
  created_at: string;
}

const LANG_NAME = { fr: "French", en: "English", auto: "Detect language" } as const;
const MAX = 3000;

export default function TranslatorPage() {
  const { meta } = useAuth();
  const { speechRate } = usePrefs();
  const [source, setSource] = useState<Lang>("auto");
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ translation: string; source: "fr" | "en"; target: "fr" | "en"; provider: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const history = useApi<{ history: HistoryItem[] }>("/translate/history");

  const target = source === "auto" ? (result ? result.target : null) : source === "fr" ? "en" : "fr";

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    setSaved(false);
    try {
      const res = await api<{ translation: string; source: "fr" | "en"; target: "fr" | "en"; provider: string }>("/translate", {
        body: { text, source, save: true },
      });
      setResult(res);
      history.reload();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const swap = () => {
    const from: "fr" | "en" = source === "auto" ? (result?.source ?? "fr") : source;
    setSource(from === "fr" ? "en" : "fr");
    if (result) {
      setText(result.translation);
      setResult(null);
    }
  };

  const frenchText = result ? (result.source === "fr" ? text : result.translation) : "";
  const englishText = result ? (result.source === "fr" ? result.translation : text) : "";

  const save = async () => {
    if (!result) return;
    await api("/vocabulary", { body: { word_fr: frenchText.trim().slice(0, 200), word_en: englishText.trim().slice(0, 300) } }).catch(() => {});
    setSaved(true);
  };

  const remove = async (id: number) => {
    await api(`/translate/history/${id}`, { method: "DELETE" }).catch(() => {});
    history.setData((d) => (d ? { history: d.history.filter((h) => h.id !== id) } : d));
  };

  const clearAll = async () => {
    if (!window.confirm("Delete your whole translation history?")) return;
    await api("/translate/history", { method: "DELETE" }).catch(() => {});
    history.setData({ history: [] });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Translator"
        fr="Le traducteur"
        subtitle="Translate between French and English in either direction. Click any word in a French result to look it up, listen to it, and save phrases to your vocabulary."
        icon={<Languages className="size-5" />}
      />

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2">
          <div className="flex gap-1">
            {(["auto", "fr", "en"] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setSource(l)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium",
                  source === l ? "bg-brand-50 text-brand-700" : "text-slate-500 hover:bg-slate-50",
                )}
              >
                {l === "auto" && result && source === "auto" ? `${LANG_NAME[result.source]} (detected)` : LANG_NAME[l]}
              </button>
            ))}
          </div>
          <button onClick={swap} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600" title="Swap languages">
            <ArrowLeftRight className="size-4" />
          </button>
          <span className="hidden px-3 text-sm font-medium text-slate-700 sm:block">{target ? LANG_NAME[target] : "Translation"}</span>
        </div>
        <div className="grid md:grid-cols-2">
          <div className="relative border-b border-slate-100 md:border-r md:border-b-0">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void run();
                }
              }}
              rows={8}
              placeholder="Type or paste text… e.g. « Je voudrais réserver une table pour deux. »"
              className="no-select-translate block w-full resize-none border-0 bg-transparent p-5 text-lg text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2 px-4 pb-3">
              <div className="flex gap-1">
                {text && (
                  <>
                    <button onClick={() => speak(text, { rate: speechRate })} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-brand-600" title="Listen">
                      <Volume2 className="size-4" />
                    </button>
                    <button
                      onClick={() => {
                        setText("");
                        setResult(null);
                      }}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                      title="Clear"
                    >
                      <X className="size-4" />
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-400">
                  {text.length}/{MAX}
                </span>
                <Button onClick={run} loading={loading} disabled={!text.trim()}>
                  Translate
                </Button>
              </div>
            </div>
          </div>
          <div className="min-h-48 bg-slate-50/60 p-5">
            {error ? (
              <ErrorBox message={error} />
            ) : result ? (
              <>
                <p className="text-lg leading-relaxed text-slate-900">
                  {result.target === "fr" ? <FrText text={result.translation} /> : result.translation}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" onClick={() => speak(frenchText, { rate: speechRate })}>
                    <Volume2 className="size-4" /> Listen in French
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void navigator.clipboard.writeText(result.translation);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {copied ? "Copied" : "Copy"}
                  </Button>
                  {frenchText.length <= 200 && (
                    <Button variant="secondary" size="sm" onClick={save} disabled={saved}>
                      {saved ? <BookmarkCheck className="size-4" /> : <BookmarkPlus className="size-4" />} {saved ? "Saved" : "Save to vocabulary"}
                    </Button>
                  )}
                </div>
                {result.source === "fr" && (
                  <div className="mt-5 border-t border-slate-200 pt-4">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Word by word: click to look up</p>
                    <p className="leading-relaxed text-slate-700">
                      <FrText text={text} />
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-slate-400">The translation will appear here. Tip: press Ctrl + Enter to translate.</p>
            )}
          </div>
        </div>
        {meta && (
          <p className="border-t border-slate-100 px-5 py-2 text-xs text-slate-400">
            Translation provider: {result?.provider ?? meta.translationProvider}
          </p>
        )}
      </Card>

      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <History className="size-5 text-slate-400" /> Recent translations
          </h2>
          {!!history.data?.history.length && (
            <Button variant="ghost" size="sm" onClick={clearAll}>
              <Trash2 className="size-4" /> Clear all
            </Button>
          )}
        </div>
        {history.error ? (
          <ErrorBox message={history.error} onRetry={history.reload} />
        ) : !history.data?.history.length ? (
          <EmptyState title="No translations yet">Your translations will be saved here so you can review them later.</EmptyState>
        ) : (
          <Card className="divide-y divide-slate-100">
            {history.data.history.map((h) => (
              <div key={h.id} className="group flex items-start gap-3 px-5 py-3">
                <button
                  className="min-w-0 flex-1 text-left"
                  onClick={() => {
                    setSource(h.source_lang);
                    setText(h.source_text);
                    setResult({ translation: h.translated, source: h.source_lang, target: h.target_lang, provider: "history" });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  <p className="truncate text-slate-900" lang={h.source_lang}>
                    {h.source_text}
                  </p>
                  <p className="truncate text-sm text-slate-500" lang={h.target_lang}>
                    {h.translated}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {h.source_lang.toUpperCase()} → {h.target_lang.toUpperCase()} · {formatDateTime(h.created_at)}
                  </p>
                </button>
                <button
                  onClick={() => remove(h.id)}
                  className="rounded-lg p-1.5 text-slate-300 opacity-0 group-hover:opacity-100 hover:bg-rose-50 hover:text-rose-600 focus:opacity-100"
                  title="Delete"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}
