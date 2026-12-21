"use client";

import { AlertTriangle, Check, KeyRound, Palette, Settings2, Trash2, UserRound, Volume2 } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { ThemePicker } from "@/components/theme";
import { Button, Card, Field, formatDate, inputClass, PageHeader, PageLoader } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { speak } from "@/lib/speech";
import { LEVELS, type User } from "@/lib/types";

type FieldErrors = Record<string, string>;

function useFormStatus() {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const run = async (fn: () => Promise<void>) => {
    setSaving(true);
    setSaved(false);
    setError(null);
    setFields({});
    try {
      await fn();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (e) {
      setError((e as Error).message);
      if (e instanceof ApiError && e.fields) setFields(e.fields);
    } finally {
      setSaving(false);
    }
  };
  return { saving, saved, error, fields, run };
}

function SaveRow({ saving, saved, error, label = "Save changes" }: { saving: boolean; saved: boolean; error: string | null; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
      <Button type="submit" loading={saving}>
        {label}
      </Button>
      {saved && (
        <span className="flex items-center gap-1 text-sm text-emerald-600">
          <Check className="size-4" /> Saved
        </span>
      )}
      {error && <span className="text-sm text-rose-600">{error}</span>}
    </div>
  );
}

function SectionTitle({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="mb-5 flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">{icon}</span>
      <div>
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

// ───────────────────────── Profile details ─────────────────────────

function DetailsForm({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const s = useFormStatus();
  const [form, setForm] = useState({
    name: user.name,
    email: user.email,
    level: user.level,
    target_exam: user.target_exam,
    target_level: user.target_level,
    exam_date: user.exam_date?.slice(0, 10) ?? "",
    native_language: user.native_language,
    daily_goal_minutes: user.daily_goal_minutes,
    bio: user.bio,
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    void s.run(async () => {
      await updateUser({ ...form, exam_date: form.exam_date || null });
    });
  };

  return (
    <Card className="p-6">
      <SectionTitle icon={<UserRound className="size-4" />} title="Personal details" subtitle="Your name, email and learning goals." />
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" error={s.fields.name}>
            <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} required maxLength={100} />
          </Field>
          <Field label="Email" error={s.fields.email}>
            <input className={inputClass} type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required />
          </Field>
          <Field label="Current French level" error={s.fields.level} hint="CEFR level: A1 beginner → C2 mastery">
            <select className={inputClass} value={form.level} onChange={(e) => set("level", e.target.value as User["level"])}>
              {LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Native language" error={s.fields.native_language}>
            <input className={inputClass} value={form.native_language} onChange={(e) => set("native_language", e.target.value)} maxLength={60} />
          </Field>
        </div>

        <div className="rounded-xl bg-slate-50 p-4">
          <p className="mb-3 text-sm font-medium text-slate-700">Exam goal</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Target exam" error={s.fields.target_exam}>
              <select className={inputClass} value={form.target_exam} onChange={(e) => set("target_exam", e.target.value as User["target_exam"])}>
                <option value="TCF">TCF Canada</option>
                <option value="TEF">TEF Canada</option>
                <option value="none">No exam — just learning</option>
              </select>
            </Field>
            <Field label="Target level" error={s.fields.target_level}>
              <select
                className={inputClass}
                value={form.target_level}
                onChange={(e) => set("target_level", e.target.value as User["level"])}
                disabled={form.target_exam === "none"}
              >
                {LEVELS.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </Field>
            <Field label="Exam date" error={s.fields.exam_date}>
              <input
                className={inputClass}
                type="date"
                value={form.exam_date}
                onChange={(e) => set("exam_date", e.target.value)}
                disabled={form.target_exam === "none"}
              />
            </Field>
          </div>
        </div>

        <Field label={`Daily goal: ${form.daily_goal_minutes} minutes`} error={s.fields.daily_goal_minutes}>
          <input
            type="range"
            min={5}
            max={120}
            step={5}
            value={form.daily_goal_minutes}
            onChange={(e) => set("daily_goal_minutes", Number(e.target.value))}
            className="w-full accent-brand-600"
          />
        </Field>
        <Field label="About me" error={s.fields.bio} hint={`${form.bio.length}/500. Why are you learning French?`}>
          <textarea className={inputClass} rows={3} value={form.bio} onChange={(e) => set("bio", e.target.value.slice(0, 500))} />
        </Field>
        <SaveRow saving={s.saving} saved={s.saved} error={s.error} />
      </form>
    </Card>
  );
}

// ───────────────────────── Preferences ─────────────────────────

function PreferencesForm({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const s = useFormStatus();
  const [showTranslations, setShowTranslations] = useState(user.show_translations);
  const [rate, setRate] = useState(user.speech_rate);

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    void s.run(async () => {
      await updateUser({ show_translations: showTranslations, speech_rate: rate });
    });
  };

  return (
    <Card className="p-6">
      <SectionTitle icon={<Settings2 className="size-4" />} title="Learning preferences" subtitle="How translations and audio behave across the app." />
      <form onSubmit={submit} className="space-y-5">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={showTranslations}
            onChange={(e) => setShowTranslations(e.target.checked)}
            className="mt-1 size-4 accent-brand-600"
          />
          <span>
            <span className="block font-medium text-slate-800">Show English translations by default</span>
            <span className="block text-sm text-slate-500">
              In lessons and documents, English appears under each French line. Turn it off to challenge yourself; you can still reveal any line with the
              EN button. Quizzes and exercises always hide translations until you ask.
            </span>
          </span>
        </label>
        <Field label={`French speech speed: ${rate.toFixed(2)}×`} hint="Used for every listen button, the listening exercises and the voice partner.">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0.5}
              max={1.5}
              step={0.05}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-brand-600"
            />
            <Button type="button" variant="secondary" size="sm" onClick={() => speak("Bonjour ! Voici la vitesse de lecture choisie.", { rate })}>
              <Volume2 className="size-4" /> Test
            </Button>
          </div>
        </Field>
        <SaveRow saving={s.saving} saved={s.saved} error={s.error} />
      </form>
    </Card>
  );
}

// ───────────────────────── Password ─────────────────────────

function PasswordForm() {
  const s = useFormStatus();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && next !== confirm;

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    if (mismatch) return;
    void s.run(async () => {
      await api("/me/password", { method: "PATCH", body: { current_password: current, new_password: next } });
      setCurrent("");
      setNext("");
      setConfirm("");
    });
  };

  return (
    <Card className="p-6">
      <SectionTitle icon={<KeyRound className="size-4" />} title="Change password" />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Current password" error={s.fields.current_password}>
          <input className={inputClass} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" error={s.fields.new_password} hint="At least 8 characters">
            <input className={inputClass} type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required minLength={8} />
          </Field>
          <Field label="Confirm new password" error={mismatch ? "Passwords don't match" : undefined}>
            <input className={inputClass} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </Field>
        </div>
        <SaveRow saving={s.saving} saved={s.saved} error={s.error} label="Update password" />
      </form>
    </Card>
  );
}

// ───────────────────────── Danger zone ─────────────────────────

function DangerZone() {
  const { logout, refreshUser } = useAuth();
  const [resetting, setResetting] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const reset = async () => {
    if (!window.confirm("Reset all your progress, scores, streak and history? Saved vocabulary and translations are kept. This can't be undone.")) return;
    setResetting(true);
    try {
      await api("/me/reset-progress", { body: {} });
      await refreshUser();
      setResetDone(true);
    } finally {
      setResetting(false);
    }
  };

  const del = async (e: SubmitEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/me", { method: "DELETE", body: { password } });
      logout();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Card className="p-6 ring-rose-200">
      <SectionTitle icon={<AlertTriangle className="size-4 text-rose-600" />} title="Danger zone" />
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium text-slate-800">Reset progress</p>
            <p className="text-sm text-slate-500">Clear completed lessons, scores, streak and activity history.</p>
          </div>
          <Button variant="secondary" onClick={reset} loading={resetting} disabled={resetDone}>
            {resetDone ? "Progress reset" : "Reset progress"}
          </Button>
        </div>
        <div className="border-t border-slate-100 pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium text-slate-800">Delete account</p>
              <p className="text-sm text-slate-500">Permanently delete your account and all your data.</p>
            </div>
            {!deleting && (
              <Button variant="danger" onClick={() => setDeleting(true)}>
                <Trash2 className="size-4" /> Delete account
              </Button>
            )}
          </div>
          {deleting && (
            <form onSubmit={del} className="mt-4 space-y-3 rounded-xl bg-rose-50 p-4">
              <Field label="Enter your password to confirm" error={error ?? undefined}>
                <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
              </Field>
              <div className="flex gap-2">
                <Button type="submit" variant="danger" loading={busy}>
                  Permanently delete
                </Button>
                <Button type="button" variant="ghost" onClick={() => setDeleting(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </Card>
  );
}

// ───────────────────────── Page ─────────────────────────

export default function ProfilePage() {
  const { user } = useAuth();
  if (!user) return <PageLoader />;
  // The user only exists after the client has loaded the session, so formatting here is hydration-safe.
  const memberSince = formatDate(user.created_at);

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <PageHeader title="Profile & settings" fr="Mon profil" icon={<UserRound className="size-5" />} />
      <Card className="flex items-center gap-4 p-5">
        <span className="flex size-14 items-center justify-center rounded-full bg-linear-to-br from-brand-500 to-brand-700 text-xl font-bold text-white">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-slate-900">{user.name}</p>
          <p className="truncate text-sm text-slate-500">{user.email}</p>
        </div>
        <div className="hidden text-right text-sm text-slate-500 sm:block">
          <p>
            Level <span className="font-semibold text-slate-800">{user.level}</span> · 🔥 {user.streak}-day streak
          </p>
          {memberSince && <p>Member since {memberSince}</p>}
        </div>
      </Card>
      {/* key: re-initialise the forms if the user record changes underneath (e.g. after reset). */}
      <DetailsForm key={`d-${user.id}`} user={user} />
      <Card className="p-6">
        <SectionTitle
          icon={<Palette className="size-4" />}
          title="Appearance"
          subtitle="Saved on this device. System follows your device's light or dark setting."
        />
        <ThemePicker />
      </Card>
      <PreferencesForm key={`p-${user.id}`} user={user} />
      <PasswordForm />
      <DangerZone />
    </div>
  );
}
