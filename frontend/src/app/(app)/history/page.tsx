"use client";

import { BookOpen, ChevronLeft, ChevronRight, Clock, ExternalLink, GraduationCap, Headphones, History, ListChecks, Mic, PenLine, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { DiffLine, EvaluationView } from "@/components/practice";
import { Badge, Button, Card, cn, EmptyState, ErrorBox, formatDateTime, formatDuration, LinkButton, PageHeader, PageLoader, Spinner } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import type { Attempt, DiffResult, Evaluation, GradedQuestion } from "@/lib/types";

const ICONS = { reading: BookOpen, listening: Headphones, writing: PenLine, speaking: Mic } as const;

function AttemptIcon({ a }: { a: Attempt }) {
  const Icon = a.item_type === "lesson" ? GraduationCap : a.item_type === "quiz" ? ListChecks : a.module ? ICONS[a.module] : BookOpen;
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
      <Icon className="size-4" />
    </span>
  );
}

function scoreColor(score: number | null) {
  if (score === null) return "slate" as const;
  return score >= 80 ? ("green" as const) : score >= 50 ? ("blue" as const) : ("rose" as const);
}

interface AttemptDetail extends Attempt {
  item_slug: string | null;
  response: { answers?: (number | string | null)[]; transcripts?: string[]; text?: string; transcript?: { role: string; fr: string }[] } | null;
  feedback: (Partial<Evaluation> & { results?: (GradedQuestion | DiffResult)[]; correct?: number; total?: number }) | null;
}

function hrefFor(a: AttemptDetail) {
  if (!a.item_slug) return null;
  if (a.item_type === "lesson") return `/lessons/${a.item_slug}`;
  if (a.item_type === "quiz") return `/quizzes/${a.item_slug}`;
  return `/practice/${a.item_slug}`;
}

function DetailPanel({ id, onClose, onDeleted }: { id: number; onClose: () => void; onDeleted: (id: number) => void }) {
  const { data, error, loading } = useApi<{ attempt: AttemptDetail }>(`/history/${id}`);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const del = async () => {
    if (!window.confirm("Delete this activity from your history? Your best score for the item is kept.")) return;
    setDeleting(true);
    await api(`/history/${id}`, { method: "DELETE" }).catch(() => {});
    onDeleted(id);
  };

  const a = data?.attempt;
  const fb = a?.feedback;
  const isEvaluation = fb && typeof fb.summary_en === "string";
  const diffs = fb?.results && fb.results.length > 0 && "ops" in fb.results[0] ? (fb.results as DiffResult[]) : null;
  const href = a ? hrefFor(a) : null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30 backdrop-blur-[1px]" onClick={onClose}>
      <div
        className="h-full w-full max-w-2xl overflow-y-auto bg-slate-50 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Activity details"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-surface px-5 py-3">
          <h2 className="font-semibold text-slate-900">Activity details</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <div className="space-y-4 p-5">
          {loading && !data && <PageLoader />}
          {error && <ErrorBox message={error} />}
          {a && (
            <>
              <Card className="p-5">
                <div className="flex items-start gap-3">
                  <AttemptIcon a={a} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900">{a.title}</p>
                    <p className="text-sm capitalize text-slate-500">
                      {a.item_type}
                      {a.module ? ` · ${a.module}` : ""} · {formatDateTime(a.created_at)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {a.score !== null && <Badge color={scoreColor(a.score)}>Score {Math.round(a.score)}%</Badge>}
                      <Badge>
                        <Clock className="size-3" /> {formatDuration(a.duration_sec)}
                      </Badge>
                      {fb?.correct !== undefined && fb.total !== undefined && (
                        <Badge color="blue">
                          {fb.correct}/{fb.total} correct
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {href && (
                    <LinkButton href={href} size="sm">
                      <ExternalLink className="size-4" /> Open again
                    </LinkButton>
                  )}
                  <Button size="sm" variant="ghost" onClick={del} loading={deleting} className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                    <Trash2 className="size-4" /> Delete
                  </Button>
                </div>
              </Card>

              {a.response?.text && (
                <Card className="p-5">
                  <h3 className="font-semibold text-slate-900">What you wrote</h3>
                  <p className="mt-2 whitespace-pre-line text-slate-700" lang="fr">
                    {a.response.text}
                  </p>
                </Card>
              )}
              {a.response?.transcript && (
                <Card className="p-5">
                  <h3 className="mb-2 font-semibold text-slate-900">Conversation</h3>
                  <div className="space-y-1.5 text-sm">
                    {a.response.transcript.map((t, i) => (
                      <p key={i} lang="fr">
                        <span className={cn("mr-1.5 text-xs font-semibold uppercase", t.role === "user" ? "text-brand-600" : "text-slate-400")}>
                          {t.role === "user" ? "You" : "Bot"}:
                        </span>
                        {t.fr}
                      </p>
                    ))}
                  </div>
                </Card>
              )}

              {isEvaluation && <EvaluationView evaluation={fb as Evaluation} />}
              {diffs?.map((r, i) => <DiffLine key={i} result={r} label={`Sentence ${i + 1}`} />)}
              {!isEvaluation && !diffs && fb?.results && (
                <Card className="p-5">
                  <h3 className="mb-2 font-semibold text-slate-900">Answers</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(fb.results as GradedQuestion[]).map((r, i) => (
                      <span
                        key={r.id}
                        className={cn(
                          "flex size-8 items-center justify-center rounded-lg text-sm font-semibold",
                          r.correct ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700",
                        )}
                        title={r.explanation_en}
                      >
                        {i + 1}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-sm text-slate-500">Open the item again to see full explanations.</p>
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const TYPES = [
  { id: "", label: "All activity" },
  { id: "lesson", label: "Lessons" },
  { id: "exercise", label: "Exercises" },
  { id: "quiz", label: "Quizzes" },
];
const MODULES = ["", "reading", "listening", "writing", "speaking"];

export default function HistoryPage() {
  const [type, setType] = useState("");
  const [module, setModule] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const params = new URLSearchParams({ page: String(page) });
  if (type) params.set("type", type);
  if (module) params.set("module", module);
  const { data, setData, error, loading, reload } = useApi<{ items: Attempt[]; total: number; page: number; pageSize: number }>(`/history?${params}`);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div>
      <PageHeader
        title="History"
        fr="Historique"
        subtitle="Every lesson, exercise and quiz you've completed, with your scores, answers and feedback."
        icon={<History className="size-5" />}
      />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {TYPES.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setType(t.id);
              setPage(1);
              if (t.id !== "exercise") setModule("");
            }}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium",
              type === t.id ? "bg-brand-600 text-white" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
            )}
          >
            {t.label}
          </button>
        ))}
        {(type === "exercise" || type === "") && (
          <select
            value={module}
            onChange={(e) => {
              setModule(e.target.value);
              setPage(1);
            }}
            className="rounded-full bg-surface px-3 py-1 text-sm text-slate-600 ring-1 ring-slate-200"
            aria-label="Filter by module"
          >
            {MODULES.map((m) => (
              <option key={m} value={m}>
                {m ? m[0].toUpperCase() + m.slice(1) : "All modules"}
              </option>
            ))}
          </select>
        )}
        {loading && data && <Spinner className="size-4" />}
      </div>

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : !data?.items.length ? (
        <EmptyState icon={<History className="size-8" />} title="Nothing here yet">
          Complete a lesson, exercise or quiz and it will show up in your history.
        </EmptyState>
      ) : (
        <>
          <Card className="divide-y divide-slate-100">
            {data.items.map((a) => (
              <button key={a.id} onClick={() => setOpenId(a.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50">
                <AttemptIcon a={a} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900">{a.title}</p>
                  <p className="text-xs capitalize text-slate-500">
                    {a.item_type}
                    {a.module ? ` · ${a.module}` : ""} · {formatDateTime(a.created_at)} · {formatDuration(a.duration_sec)}
                  </p>
                </div>
                {a.score !== null ? <Badge color={scoreColor(a.score)}>{Math.round(a.score)}%</Badge> : <Badge>Done</Badge>}
                <ChevronRight className="size-4 text-slate-300" />
              </button>
            ))}
          </Card>
          <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
            <span>
              {data.total} activit{data.total === 1 ? "y" : "ies"}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="size-4" /> Newer
              </Button>
              <span>
                Page {page} of {pages}
              </span>
              <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                Older <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      {openId !== null && (
        <DetailPanel
          id={openId}
          onClose={() => setOpenId(null)}
          onDeleted={(id) => {
            setOpenId(null);
            setData((d) => (d ? { ...d, items: d.items.filter((x) => x.id !== id), total: d.total - 1 } : d));
          }}
        />
      )}
    </div>
  );
}
