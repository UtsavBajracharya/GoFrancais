"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme";
import { useAuth } from "@/lib/auth";

export function LandingNav() {
  const { status } = useAuth();
  return (
    <header className="sticky top-0 z-20 border-b border-slate-100 bg-surface/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="text-lg font-bold tracking-tight text-slate-900">
          Go<span className="text-brand-600">Français</span>
        </Link>
        <nav className="flex items-center gap-2">
          <ThemeToggle />
          {status === "authed" ? (
            <Link href="/dashboard" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
              Go to my dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                Log in
              </Link>
              <Link href="/register" className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
