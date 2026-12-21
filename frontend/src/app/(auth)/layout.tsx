import Link from "next/link";
import { ThemeToggle } from "@/components/theme";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center justify-between">
          <Link href="/" className="text-lg font-bold tracking-tight text-slate-900">
            Go<span className="text-brand-600">Français</span>
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-brand-700 lg:block">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900" />
        <div className="absolute -right-20 -top-20 size-96 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <p className="text-3xl font-semibold leading-snug" lang="fr">
            « Une langue différente est une vision différente de la vie. »
          </p>
          <p className="mt-3 text-brand-100">“A different language is a different vision of life.” — Federico Fellini</p>
          <div className="mt-10 grid grid-cols-3 gap-4 text-sm">
            {[
              ["6", "courses"],
              ["26", "exercises"],
              ["4", "exam skills"],
            ].map(([n, l]) => (
              <div key={l} className="rounded-2xl bg-white/10 p-4">
                <p className="text-2xl font-bold">{n}</p>
                <p className="text-brand-100">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
