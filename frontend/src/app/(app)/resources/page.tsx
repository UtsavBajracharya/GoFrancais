"use client";

import Link from "next/link";
import { Clock, FileText, Library, Search } from "lucide-react";
import { useState } from "react";
import { Badge, Card, cn, EmptyState, ErrorBox, inputClass, LevelBadge, PageHeader, PageLoader } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { ResourceSummary } from "@/lib/types";

const CATEGORY_LABEL: Record<string, string> = {
  "exam-guide": "Exam guides",
  grammar: "Grammar",
  vocabulary: "Vocabulary",
  pronunciation: "Pronunciation",
  writing: "Writing",
  culture: "Culture",
};

export default function ResourcesPage() {
  const { data, error, loading, reload } = useApi<{ resources: ResourceSummary[] }>("/resources");
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const all = data?.resources ?? [];
  const cats = [...new Set(all.map((r) => r.category))];
  const needle = q.trim().toLowerCase();
  const list = all.filter(
    (r) =>
      (cat === "all" || r.category === cat) &&
      (!needle || `${r.title} ${r.title_fr} ${r.description}`.toLowerCase().includes(needle)),
  );

  return (
    <div>
      <PageHeader
        title="Resources & documents"
        fr="Documents et ressources"
        subtitle="Guides, cheat sheets and reference documents. French text is clickable for instant translation, and every document can be printed or saved as PDF."
        icon={<Library className="size-5" />}
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input className={cn(inputClass, "pl-9")} placeholder="Search documents…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {["all", ...cats].map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={cn(
                "rounded-full px-3 py-1 text-sm font-medium",
                cat === c ? "bg-brand-600 text-white" : "bg-surface text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
              )}
            >
              {c === "all" ? "All" : (CATEGORY_LABEL[c] ?? c)}
            </button>
          ))}
        </div>
      </div>
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : list.length === 0 ? (
        <EmptyState icon={<FileText className="size-8" />} title="No documents found">
          Try a different search.
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => (
            <Link key={r.slug} href={`/resources/${r.slug}`} className="group">
              <Card className="flex h-full flex-col p-5 transition-shadow group-hover:shadow-md group-hover:ring-brand-200">
                <div className="flex items-center gap-1.5">
                  <Badge>{CATEGORY_LABEL[r.category] ?? r.category}</Badge>
                  <LevelBadge level={r.level} />
                </div>
                <div className="mt-3 flex items-start gap-3">
                  <FileText className="mt-0.5 size-5 shrink-0 text-brand-500" />
                  <div>
                    <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{r.title}</h3>
                    <p className="text-sm text-brand-600" lang="fr">
                      {r.title_fr}
                    </p>
                  </div>
                </div>
                <p className="mt-2 flex-1 text-sm text-slate-600">{r.description}</p>
                <p className="mt-3 flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="size-3.5" /> {r.read_min} min read
                </p>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
