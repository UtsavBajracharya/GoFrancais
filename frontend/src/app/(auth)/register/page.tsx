"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, cn, ErrorBox, Field, inputClass } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const LEVEL_OPTIONS = [
  { value: "A1", label: "A1 – Complete beginner" },
  { value: "A2", label: "A2 – I know the basics" },
  { value: "B1", label: "B1 – I can hold a simple conversation" },
  { value: "B2", label: "B2 – I'm fairly comfortable" },
  { value: "C1", label: "C1 – I'm advanced" },
];

const EXAMS = [
  { value: "TCF", label: "TCF Canada" },
  { value: "TEF", label: "TEF Canada" },
  { value: "none", label: "No exam, just learning" },
];

export default function RegisterPage() {
  const { register, status } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", level: "A1", target_exam: "TCF" });
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "authed") router.replace("/dashboard");
  }, [status, router]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const onSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setError(null);
    setFields({});
    setLoading(true);
    try {
      await register(form);
      router.replace("/dashboard");
    } catch (err) {
      setError((err as Error).message);
      if (err instanceof ApiError && err.fields) setFields(err.fields);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <p className="text-sm font-medium text-brand-600" lang="fr">Bienvenue !</p>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create your account</h1>
      <p className="mt-2 text-slate-600">Free, and it only takes a minute.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {error && <ErrorBox message={error} />}
        <Field label="Your name" error={fields.name}>
          <input className={inputClass} required autoComplete="name" value={form.name} onChange={set("name")} placeholder="Alex Martin" />
        </Field>
        <Field label="Email" error={fields.email}>
          <input className={inputClass} type="email" required autoComplete="email" value={form.email} onChange={set("email")} placeholder="you@example.com" />
        </Field>
        <Field label="Password" error={fields.password} hint="At least 8 characters">
          <input className={inputClass} type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={set("password")} />
        </Field>
        <Field label="Your current French level">
          <select className={inputClass} value={form.level} onChange={set("level")}>
            {LEVEL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Are you preparing for an exam?</span>
          <div className="grid grid-cols-3 gap-2">
            {EXAMS.map((x) => (
              <button
                type="button"
                key={x.value}
                onClick={() => setForm({ ...form, target_exam: x.value })}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-sm font-medium ring-1 transition-colors",
                  form.target_exam === x.value ? "bg-brand-50 text-brand-700 ring-brand-300" : "bg-surface text-slate-600 ring-slate-200 hover:bg-slate-50",
                )}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
