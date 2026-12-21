"use client";

import { BookMarked, Brain, Check, Pencil, RotateCcw, Search, Trash2, Volume2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { FrText, SpeakButton } from "@/components/translate";
import { Badge, Button, Card, cn, EmptyState, ErrorBox, formatDate, inputClass, PageHeader, PageLoader, ProgressBar } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { usePrefs } from "@/lib/auth";
import { speak } from "@/lib/speech";
import type { SavedWord } from "@/lib/types";

const MASTERY_LABEL = ["New", "Learning", "Learning", "Familiar", "Familiar", "Strong", "Mastered"];

function MasteryDots({ level }: { level: number }) {
  return (
    <span className="flex gap-0.5" title={`Mastery: ${MASTERY_LABEL[level]}`}>
      {Array.from({ length: 6 }).map((_, i) => (
        <span key={i} className={cn("size-1.5 rounded-full", i < level ? "bg-emerald-500" : "bg-slate-200")} />
      ))}
    </span>
  );
}

// ───────────────────────── Flashcards ─────────────────────────

function Flashcards({ words, onDone, onUpdate }: { words: SavedWord[]; onDone: () => void; onUpdate: (w: SavedWord) => void }) {
  const { speechRate } = usePrefs();
  const [deck] = useState(() => [...words]);
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const [busy, setBusy] = useState(false);
  const card = deck[i];

  const answer = async (knew: boolean) => {
    setBusy(true);
    try {
      const res = await api<{ word: SavedWord }>(`/vocabulary/${card.id}/review`, { body: { knew } });
      onUpdate({ ...res.word, due: false });
    } catch {
      /* keep going even if one review fails */
    }
    if (knew) setKnown((k) => k + 1);
    setFlipped(false);
    setI((n) => n + 1);
    setBusy(false);
  };

  if (!card) {
    return (
      <Card className="flex flex-col items-center gap-3 p-10 text-center">
        <p className="text-2xl font-bold text-slate-900" lang="fr">
          Session terminée !
        </p>
        <p className="text-slate-600">
          You knew {known} of {deck.length} words. Words you missed will come back soon.
        </p>
        <Button onClick={onDone}>Back to my words</Button>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="flex items-center justify-between text-sm text-slate-500">
        <span>
          Card {i + 1} of {deck.length}
        </span>
        <button onClick={onDone} className="flex items-center gap-1 hover:text-slate-800">
          <X className="size-4" /> End session
        </button>
      </div>
      <ProgressBar value={(i / deck.length) * 100} />
      <button
        onClick={() => {
          if (!flipped) speak(card.word_fr, { rate: speechRate });
          setFlipped(!flipped);
        }}
        className="flex min-h-72 w-full flex-col items-center justify-center gap-3 rounded-3xl bg-surface p-8 text-center shadow-sm ring-1 ring-slate-200 transition-shadow hover:shadow-md"
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{flipped ? "English" : "French"}</span>
        <span className="text-3xl font-bold text-slate-900" lang={flipped ? "en" : "fr"}>
          {flipped ? card.word_en : card.word_fr}
        </span>
        {flipped && card.context_fr && (
          <span className="max-w-md text-sm italic text-slate-500" lang="fr">
            « {card.context_fr} »
          </span>
        )}
        {flipped && card.notes && <span className="text-sm text-slate-600">📝 {card.notes}</span>}
        {!flipped && <span className="text-sm text-slate-400">Do you remember what it means? Click to flip.</span>}
      </button>
      {flipped ? (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" size="lg" onClick={() => answer(false)} disabled={busy}>
            <RotateCcw className="size-4" /> Still learning
          </Button>
          <Button variant="success" size="lg" onClick={() => answer(true)} disabled={busy}>
            <Check className="size-4" /> I knew it
          </Button>
        </div>
      ) : (
        <div className="flex justify-center">
          <Button variant="ghost" onClick={() => speak(card.word_fr, { rate: speechRate })}>
            <Volume2 className="size-4" /> Listen
          </Button>
        </div>
      )}
    </div>
  );
}

// ───────────────────────── Word row ─────────────────────────

function WordRow({ w, onChange, onDelete }: { w: SavedWord; onChange: (w: SavedWord) => void; onDelete: (id: number) => void }) {
  const [editing, setEditing] = useState(false);
  const [en, setEn] = useState(w.word_en);
  const [notes, setNotes] = useState(w.notes);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await api<{ word: SavedWord }>(`/vocabulary/${w.id}`, { method: "PATCH", body: { word_en: en, notes } });
      onChange({ ...w, ...res.word, due: w.due });
      setEditing(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-5 py-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900" lang="fr">
              {w.word_fr}
            </span>
            {!editing && <span className="text-slate-600">— {w.word_en}</span>}
            {w.due && <Badge color="amber">Due</Badge>}
          </div>
          {w.context_fr && !editing && (
            <p className="mt-0.5 line-clamp-2 text-sm text-slate-500">
              <FrText text={w.context_fr} />
            </p>
          )}
          {w.notes && !editing && <p className="mt-1 text-sm text-slate-600">📝 {w.notes}</p>}
          {editing && (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <input className={inputClass} value={en} onChange={(e) => setEn(e.target.value)} placeholder="English meaning" />
              <input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (gender, example, mnemonic…)" />
              {error && <p className="text-sm text-rose-600 sm:col-span-2">{error}</p>}
              <div className="flex gap-2 sm:col-span-2">
                <Button size="sm" onClick={save} loading={saving} disabled={!en.trim()}>
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(false);
                    setEn(w.word_en);
                    setNotes(w.notes);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-400">
            <MasteryDots level={w.mastery} />
            <span>{MASTERY_LABEL[w.mastery]}</span>
            <span>· saved {formatDate(w.created_at)}</span>
            {w.review_count > 0 && <span>· reviewed {w.review_count}×</span>}
          </div>
        </div>
        <SpeakButton text={w.word_fr} />
        <button onClick={() => setEditing(!editing)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Edit">
          <Pencil className="size-4" />
        </button>
        <button
          onClick={() => window.confirm(`Remove “${w.word_fr}” from your vocabulary?`) && onDelete(w.id)}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          title="Delete"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
    </div>
  );
}

// ───────────────────────── Page ─────────────────────────

export default function VocabularyPage() {
  const { data, setData, error, loading, reload } = useApi<{ words: SavedWord[] }>("/vocabulary");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "due" | "learning" | "mastered">("all");
  const [reviewing, setReviewing] = useState<SavedWord[] | null>(null);

  const words = useMemo(() => data?.words ?? [], [data]);
  const due = words.filter((w) => w.due);
  const needle = q.trim().toLowerCase();
  const list = words.filter(
    (w) =>
      (filter === "all" || (filter === "due" && w.due) || (filter === "learning" && w.mastery < 5) || (filter === "mastered" && w.mastery >= 5)) &&
      (!needle || `${w.word_fr} ${w.word_en} ${w.notes}`.toLowerCase().includes(needle)),
  );

  const update = (w: SavedWord) => setData((d) => (d ? { words: d.words.map((x) => (x.id === w.id ? w : x)) } : d));
  const remove = async (id: number) => {
    await api(`/vocabulary/${id}`, { method: "DELETE" }).catch(() => {});
    setData((d) => (d ? { words: d.words.filter((x) => x.id !== id) } : d));
  };

  if (reviewing) {
    return (
      <div>
        <PageHeader title="Review" fr="Révision" icon={<Brain className="size-5" />} />
        <Flashcards words={reviewing} onUpdate={update} onDone={() => setReviewing(null)} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="My vocabulary"
        fr="Mon vocabulaire"
        subtitle="Words and phrases you've saved from lessons, exercises and the translator. Review them with spaced-repetition flashcards."
        icon={<BookMarked className="size-5" />}
        actions={
          words.length > 0 && (
            <Button onClick={() => setReviewing(due.length ? due : [...words].sort((a, b) => a.mastery - b.mastery).slice(0, 20))}>
              <Brain className="size-4" /> {due.length ? `Review ${due.length} due` : "Practise anyway"}
            </Button>
          )
        }
      />
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : words.length === 0 ? (
        <EmptyState icon={<BookMarked className="size-8" />} title="Your vocabulary list is empty">
          Click any French word in a lesson or exercise and choose “Save to My Vocabulary”, or save a translation from the Translator.
        </EmptyState>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-2xl font-bold text-slate-900">{words.length}</p>
              <p className="text-sm text-slate-500">words saved</p>
            </Card>
            <Card className="p-4">
              <p className="text-2xl font-bold text-amber-600">{due.length}</p>
              <p className="text-sm text-slate-500">due for review</p>
            </Card>
            <Card className="p-4">
              <p className="text-2xl font-bold text-emerald-600">{words.filter((w) => w.mastery >= 5).length}</p>
              <p className="text-sm text-slate-500">mastered</p>
            </Card>
          </div>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <input className={cn(inputClass, "pl-9")} placeholder="Search words…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              {(["all", "due", "learning", "mastered"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={cn(
                    "rounded-full px-3 py-1 text-sm font-medium capitalize",
                    filter === f ? "bg-brand-600 text-white" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
                  )}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          {list.length === 0 ? (
            <EmptyState title="No words match" />
          ) : (
            <Card className="divide-y divide-slate-100">
              {list.map((w) => (
                <WordRow key={w.id} w={w} onChange={update} onDelete={remove} />
              ))}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
