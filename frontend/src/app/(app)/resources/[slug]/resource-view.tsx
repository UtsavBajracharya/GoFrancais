"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Clock, Printer } from "lucide-react";
import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { FrText, looksFrench, SpeakButton } from "@/components/translate";
import { Badge, Button, Card, ErrorBox, LevelBadge, PageLoader } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { ResourceSummary } from "@/lib/types";

interface Resource extends ResourceSummary {
  body: string;
}

/** Plain text of a node tree. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

/** Makes French strings clickable while leaving other nodes (links, bold, code) intact. */
function frenchify(children: ReactNode): ReactNode {
  return Children.map(children, (child) => (typeof child === "string" && looksFrench(child) ? <FrText text={child} /> : child));
}

const components: Components = {
  td: ({ children }) => {
    const text = textOf(children);
    return (
      <td>
        <span className="inline-flex items-center gap-1">
          <span>{frenchify(children)}</span>
          {looksFrench(text) && text.length < 120 && <SpeakButton text={text} className="no-print" />}
        </span>
      </td>
    );
  },
  em: ({ children }) => <em>{frenchify(children)}</em>,
  strong: ({ children }) => <strong>{frenchify(children)}</strong>,
  li: ({ children }) => <li>{frenchify(children)}</li>,
  p: ({ children }) => <p>{frenchify(children)}</p>,
  blockquote: ({ children }) => <blockquote>{children}</blockquote>,
  a: ({ href, children }) =>
    href?.startsWith("/") ? (
      <Link href={href}>{children}</Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ),
};

export function ResourceView() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error, loading, reload } = useApi<{ resource: Resource }>(`/resources/${slug}`);

  if (loading && !data) return <PageLoader />;
  if (error || !data) return <ErrorBox message={error ?? "Document not found"} onRetry={reload} />;
  const r = data.resource;

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10">
      <div className="no-print flex items-center justify-between gap-3">
        <Link href="/resources" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="size-4" /> Resources
        </Link>
        <Button variant="secondary" size="sm" onClick={() => window.print()}>
          <Printer className="size-4" /> Print / save as PDF
        </Button>
      </div>
      <Card className="p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={r.level} />
          <Badge>{r.category.replace("-", " ")}</Badge>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="size-3.5" /> {r.read_min} min read
          </span>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{r.title}</h1>
        <div className="flex items-center gap-1">
          <p className="text-lg text-brand-600" lang="fr">
            {r.title_fr}
          </p>
          <SpeakButton text={r.title_fr} className="no-print" />
        </div>
        <p className="no-print mt-3 rounded-xl bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
          Click a French word to translate it, or select any phrase and press <span className="font-medium">Translate selection</span>.
        </p>
        <article className="prose-doc mt-6">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
            {r.body}
          </ReactMarkdown>
        </article>
      </Card>
    </div>
  );
}
