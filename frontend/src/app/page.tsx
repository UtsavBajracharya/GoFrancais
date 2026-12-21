import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Headphones,
  Languages,
  Mic,
  MousePointerClick,
  PenLine,
  Target,
} from "lucide-react";
import { LandingNav } from "./landing-nav";

const MODULES = [
  { icon: BookOpen, title: "Reading", fr: "Compréhension écrite", text: "Real-world texts from A1 notices to C1 essays, with every sentence translated." },
  { icon: Headphones, title: "Listening", fr: "Compréhension orale", text: "Announcements, phone calls and interviews read aloud at your speed, plus dictations." },
  { icon: PenLine, title: "Writing", fr: "Expression écrite", text: "TCF & TEF writing tasks with instant feedback, corrections and model answers." },
  { icon: Mic, title: "Speaking", fr: "Expression orale", text: "Talk out loud with a voice partner that answers in French and corrects you gently." },
];

const FEATURES = [
  { icon: MousePointerClick, title: "Tap any word to translate it", text: "Every French word in the app is clickable. See the meaning, hear it pronounced and save it to your vocabulary." },
  { icon: Languages, title: "English everywhere you need it", text: "The interface is in English. Toggle English translations under any French sentence, section or dialogue." },
  { icon: Target, title: "Built for TCF & TEF Canada", text: "Dedicated courses, timed mini-mocks and exam-style tasks for every section of both exams." },
  { icon: ClipboardCheck, title: "Progress you can see", text: "Streaks, scores per skill, full attempt history and a spaced-repetition vocabulary trainer." },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-surface">
      <LandingNav />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-50 via-surface to-surface" />
        <div className="absolute -right-32 -top-32 -z-10 size-[28rem] rounded-full bg-brand-100/60 blur-3xl" />
        <div className="absolute -left-24 top-40 -z-10 size-72 rounded-full bg-rose-100/60 blur-3xl" />
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-2 md:py-24">
          <div className="flex flex-col justify-center">
            <p className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-surface px-3 py-1 text-sm font-medium text-brand-700 ring-1 ring-brand-200">
              <GraduationCap className="size-4" /> TCF &amp; TEF Canada preparation
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Learn French. <span className="text-brand-600">Understand</span> every word.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              GoFrançais is a complete online French school: structured courses, the four exam skills, quizzes, documents and a voice partner for
              speaking practice — with an instant English translation for everything you read and hear.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="inline-flex h-12 items-center rounded-xl bg-brand-600 px-6 font-semibold text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700">
                Start learning for free
              </Link>
              <Link href="/login" className="inline-flex h-12 items-center rounded-xl bg-surface px-6 font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50">
                I already have an account
              </Link>
            </div>
            <ul className="mt-8 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
              {["A1 to C1 content", "Click-to-translate", "AI voice partner", "Progress & history"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-500" /> {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Product preview */}
          <div className="flex items-center">
            <div className="w-full rounded-3xl bg-surface p-6 shadow-2xl shadow-brand-900/10 ring-1 ring-slate-200">
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">A2 · Reading</span>
                <span className="text-xs text-slate-400">Apartment for rent</span>
              </div>
              <p className="text-lg leading-relaxed text-slate-900" lang="fr">
                Deux chambres, cuisine équipée, salon{" "}
                <span className="rounded bg-brand-200 px-0.5">lumineux</span> et balcon.
              </p>
              <p className="mt-1 text-sm italic text-slate-500">Two bedrooms, equipped kitchen, bright living room and balcony.</p>
              <div className="relative mt-4 w-64 rounded-2xl bg-surface p-4 shadow-xl ring-1 ring-slate-200">
                <p className="font-semibold text-slate-900" lang="fr">lumineux</p>
                <p className="text-xs uppercase tracking-wide text-slate-400">adjective</p>
                <p className="mt-1 font-medium text-brand-700">bright, full of light</p>
                <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-center text-sm font-medium text-brand-700">Save to My Vocabulary</p>
              </div>
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
                <span className="mic-live flex size-10 items-center justify-center rounded-full bg-accent-500 text-white">
                  <Mic className="size-5" />
                </span>
                <div>
                  <p className="text-sm text-slate-900" lang="fr">« Je voudrais un café, s&apos;il vous plaît. »</p>
                  <p className="text-xs text-slate-500">Speaking practice with your voice partner</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center text-3xl font-bold tracking-tight text-slate-900">All four exam skills in one place</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">Each module mirrors the TCF and TEF sections, from beginner to advanced.</p>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m) => (
            <div key={m.title} className="rounded-2xl bg-surface p-6 ring-1 ring-slate-200 transition-shadow hover:shadow-lg">
              <div className="flex size-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <m.icon className="size-5" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{m.title}</h3>
              <p className="text-sm text-brand-600" lang="fr">{m.fr}</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{m.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 md:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-4">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-brand-600 ring-1 ring-slate-200">
                <f.icon className="size-5" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-900">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-slate-900" lang="fr">Prêt à commencer ?</h2>
        <p className="mt-2 text-slate-600">Ready to start? Create your free account and take your first lesson in two minutes.</p>
        <Link href="/register" className="mt-8 inline-flex h-12 items-center rounded-xl bg-brand-600 px-8 font-semibold text-white hover:bg-brand-700">
          Create my account
        </Link>
      </section>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500">
        GoFrançais · Learn French and prepare for the TCF &amp; TEF Canada
      </footer>
    </div>
  );
}
