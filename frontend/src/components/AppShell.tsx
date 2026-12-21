"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  ClipboardCheck,
  FileText,
  Flame,
  GraduationCap,
  Headphones,
  History,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  PenLine,
  Target,
  User,
  X,
} from "lucide-react";
import { Suspense, useEffect, useState, type ComponentType } from "react";
import { useAuth, usePrefs } from "@/lib/auth";
import { ThemeToggle } from "./theme";
import { SelectionTranslator, WordPopoverProvider } from "./translate";
import { cn, PageLoader } from "./ui";

type NavItem = { href: string; label: string; icon: ComponentType<{ className?: string }> };
const NAV: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/courses", label: "Courses", icon: GraduationCap },
    ],
  },
  {
    title: "Modules",
    items: [
      { href: "/reading", label: "Reading", icon: BookOpen },
      { href: "/listening", label: "Listening", icon: Headphones },
      { href: "/writing", label: "Writing", icon: PenLine },
      { href: "/speaking", label: "Speaking", icon: Mic },
    ],
  },
  {
    title: "Practice",
    items: [
      { href: "/quizzes", label: "Quizzes", icon: ClipboardCheck },
      { href: "/exam-prep", label: "TCF / TEF Prep", icon: Target },
    ],
  },
  {
    title: "Tools",
    items: [
      { href: "/translator", label: "Translator", icon: Languages },
      { href: "/vocabulary", label: "My Vocabulary", icon: BookMarked },
      { href: "/resources", label: "Resources", icon: FileText },
      { href: "/history", label: "History", icon: History },
    ],
  },
];

function NavLinkView({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
        active ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
      )}
    >
      <Icon className={cn("size-[18px]", active ? "text-brand-600" : "text-slate-400")} />
      {item.label}
    </Link>
  );
}

/** Reads the pathname at the leaf so the rest of the nav stays prerenderable. */
function ActiveNavLink(props: { item: NavItem; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = pathname === props.item.href || pathname.startsWith(`${props.item.href}/`);
  return <NavLinkView {...props} active={active} />;
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 pb-6">
      {NAV.map((group, gi) => (
        <div key={gi}>
          {group.title && <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{group.title}</p>}
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <Suspense key={item.href} fallback={<NavLinkView item={item} active={false} onNavigate={onNavigate} />}>
                <ActiveNavLink item={item} onNavigate={onNavigate} />
              </Suspense>
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/dashboard" className={cn("flex items-center gap-2.5", className)}>
      <span className="relative flex size-9 items-center justify-center overflow-hidden rounded-xl text-sm font-black text-white shadow-sm">
        <span className="absolute inset-y-0 left-0 w-1/3 bg-brand-600" />
        <span className="absolute inset-y-0 left-1/3 w-1/3 bg-(--color-slate-100)" />
        <span className="absolute inset-y-0 right-0 w-1/3 bg-accent-500" />
        <span className="relative text-(--color-slate-900)">Go</span>
      </span>
      <span className="text-lg font-bold tracking-tight text-slate-900">
        Go<span className="text-brand-600">Français</span>
      </span>
    </Link>
  );
}

function TranslationToggle() {
  const { showTranslations, setShowTranslations } = usePrefs();
  return (
    <button
      onClick={() => setShowTranslations(!showTranslations)}
      className={cn(
        "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium ring-1 transition-colors",
        showTranslations ? "bg-brand-50 text-brand-700 ring-brand-200" : "bg-surface text-slate-600 ring-slate-200 hover:bg-slate-50",
      )}
      aria-pressed={showTranslations}
      title="Show English translations under French text by default"
    >
      <Languages className="size-4" />
      <span className="hidden sm:inline">English</span>
      <span className={cn("relative h-4 w-7 rounded-full transition-colors", showTranslations ? "bg-brand-600" : "bg-slate-300")}>
        <span className={cn("absolute top-0.5 size-3 rounded-full bg-white transition-all", showTranslations ? "left-3.5" : "left-0.5")} />
      </span>
    </button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { status, user, logout } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (status === "guest") router.replace("/login");
  }, [status, router]);

  if (status !== "authed" || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <PageLoader label={status === "guest" ? "Redirecting to login…" : "Loading your space…"} />
      </div>
    );
  }

  const initials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <WordPopoverProvider>
      <div className="min-h-screen lg:pl-64">
        {/* Desktop sidebar */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-surface lg:flex">
          <div className="flex h-16 items-center px-5">
            <Logo />
          </div>
          <Sidebar />
        </aside>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
            <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-surface shadow-xl">
              <div className="flex h-16 items-center justify-between px-5">
                <Logo />
                <div className="flex items-center">
                  <ThemeToggle />
                  <button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close menu">
                    <X className="size-5" />
                  </button>
                </div>
              </div>
              <Sidebar onNavigate={() => setMobileOpen(false)} />
            </aside>
          </div>
        )}

        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-surface/80 px-4 backdrop-blur sm:px-6">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <TranslationToggle />
            {/* On phones the header is full, so the toggle is in the menu drawer. */}
            <ThemeToggle className="hidden sm:block" />
            <div className="hidden items-center gap-1.5 rounded-xl bg-orange-50 px-3 py-2 text-sm font-semibold text-orange-600 sm:flex" title="Daily streak">
              <Flame className="size-4" />
              {user.streak}
            </div>
            <Link href="/profile" className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-slate-100" title="Profile & settings">
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white">{initials || <User className="size-4" />}</span>
              <span className="hidden text-sm font-medium text-slate-700 md:inline">{user.name.split(" ")[0]}</span>
            </Link>
            <button
              onClick={() => {
                logout();
                router.replace("/login");
              }}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="size-[18px]" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <SelectionTranslator />
      </div>
    </WordPopoverProvider>
  );
}
