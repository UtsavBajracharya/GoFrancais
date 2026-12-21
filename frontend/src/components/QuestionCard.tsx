"use client";

import { CheckCircle2, Languages, XCircle } from "lucide-react";
import { useState } from "react";
import type { PublicQuestion } from "@/lib/types";
import { FrText, SpeakButton } from "./translate";
import { cn, inputClass } from "./ui";

export interface QuestionResult {
  correct: boolean;
  answer: number | string[];
  explanation_en: string;
}

/**
 * One question (multiple choice, true/false or fill-in-the-blank). English translations are hidden
 * while answering — the learner can reveal them per question — and shown once the result is known.
 */
export function QuestionCard({
  q,
  index,
  value,
  onChange,
  result,
}: {
  q: PublicQuestion;
  index: number;
  value: number | string | null;
  onChange?: (v: number | string) => void;
  result?: QuestionResult | null;
}) {
  const [showEn, setShowEn] = useState(false);
  const revealed = Boolean(result);
  const enVisible = showEn || revealed;
  const locked = revealed || !onChange;

  return (
    <div
      className={cn(
        "rounded-2xl p-5 ring-1 transition-colors",
        result ? (result.correct ? "bg-emerald-50/40 ring-emerald-300" : "bg-rose-50/40 ring-rose-300") : "bg-surface ring-slate-200",
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold text-slate-600">{index + 1}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1">
            <p className="flex-1 font-medium leading-relaxed text-slate-900">
              <FrText text={q.prompt_fr} />
            </p>
            <SpeakButton text={q.prompt_fr.replace(/_{2,}/g, "…")} />
            {!revealed && (
              <button
                type="button"
                onClick={() => setShowEn(!showEn)}
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-lg",
                  showEn ? "bg-brand-50 text-brand-700" : "text-slate-400 hover:bg-slate-100",
                )}
                title={showEn ? "Hide translation" : "Translate this question"}
                aria-pressed={showEn}
              >
                <Languages className="size-4" />
              </button>
            )}
          </div>
          {enVisible && <p className="mt-0.5 text-sm italic text-slate-500">{q.prompt_en}</p>}

          {(q.type === "mcq" || q.type === "truefalse") && q.options && (
            <div className={cn("mt-3 grid gap-2", q.type === "truefalse" && "grid-cols-2")}>
              {q.options.map((opt, i) => {
                const selected = value === i;
                const isAnswer = revealed && result?.answer === i;
                const isWrongPick = revealed && selected && !result?.correct;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={locked}
                    onClick={() => onChange?.(i)}
                    className={cn(
                      "flex items-start gap-3 rounded-xl px-4 py-2.5 text-left ring-1 transition-colors",
                      isAnswer
                        ? "bg-emerald-50 ring-emerald-400"
                        : isWrongPick
                          ? "bg-rose-50 ring-rose-400"
                          : selected
                            ? "bg-brand-50 ring-brand-400"
                            : "bg-surface ring-slate-200 hover:bg-slate-50 disabled:hover:bg-surface",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold",
                        isAnswer
                          ? "border-transparent bg-emerald-600 text-white"
                          : isWrongPick
                            ? "border-transparent bg-rose-500 text-white"
                            : selected
                              ? "border-transparent bg-brand-600 text-white"
                              : "border-slate-300 text-slate-400",
                      )}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-slate-900" lang="fr">
                        {opt.fr}
                      </span>
                      {enVisible && opt.en && opt.en !== "—" && opt.en !== opt.fr && (
                        <span className="block text-xs italic text-slate-500">{opt.en}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {q.type === "fill" && (
            <div className="mt-3">
              <input
                className={cn(inputClass, "max-w-sm", revealed && (result?.correct ? "ring-emerald-400" : "ring-rose-400"))}
                value={typeof value === "string" ? value : ""}
                onChange={(e) => onChange?.(e.target.value)}
                disabled={locked}
                placeholder="Type your answer…"
                lang="fr"
                autoComplete="off"
                spellCheck={false}
              />
              {!revealed && <p className="mt-1 text-xs text-slate-400">Accents are optional here, but they count in the real exam.</p>}
            </div>
          )}

          {result && (
            <div
              className={cn(
                "mt-3 flex items-start gap-2 rounded-xl p-3 text-sm",
                result.correct ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800",
              )}
            >
              {result.correct ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <XCircle className="mt-0.5 size-4 shrink-0" />}
              <div>
                <p className="font-medium">
                  {result.correct ? "Correct!" : "Not quite."}{" "}
                  {!result.correct && q.type === "fill" && Array.isArray(result.answer) && (
                    <>
                      Answer:{" "}
                      <span lang="fr" className="font-semibold">
                        {result.answer[0]}
                      </span>
                    </>
                  )}
                </p>
                <p className="mt-0.5 opacity-90">{result.explanation_en}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Client-side grading for lesson practice, where answers are shipped with the lesson. */
export function gradeLocally(
  q: { type: string; answer: number | string[] },
  value: number | string | null,
): boolean {
  if (value === null || value === "") return false;
  if (q.type === "fill") {
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/[’‘`]/g, "'")
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
    return (q.answer as string[]).some((a) => norm(a) === norm(String(value)));
  }
  return value === q.answer;
}
