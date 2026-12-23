"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  FileText,
  Home,
  LogOut,
  Pill,
  Scale,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  TrendingUp,
} from "lucide-react";
import { ThemeToggle } from "./theme-toggle";

interface NavItem {
  href: string;
  label: string;
  Icon: typeof Home;
  available: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Início", Icon: Home, available: true },
  { href: "/itens", label: "Itens", Icon: Pill, available: true },
  { href: "/receitas", label: "Receitas", Icon: FileText, available: true },
  { href: "/cotacoes", label: "Cotações", Icon: Tag, available: true },
  { href: "/lojas", label: "Lojas", Icon: Store, available: true },
  { href: "/comparar", label: "Comparar", Icon: Scale, available: true },
  {
    href: "/compra-do-mes",
    label: "Compra",
    Icon: ShoppingCart,
    available: true,
  },
  {
    href: "/decisoes",
    label: "Decisões",
    Icon: TrendingUp,
    available: true,
  },
  {
    href: "/configuracoes",
    label: "Config",
    Icon: Settings,
    available: true,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:flex">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-5 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Pill className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Minha Farmácia
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gestão familiar local
            </p>
          </div>
        </div>

        <nav
          aria-label="Navegação principal"
          className="flex flex-1 flex-col gap-1 p-3"
        >
          {NAV_ITEMS.map(({ href, label, Icon, available }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            if (!available) {
              return (
                <div
                  key={href}
                  aria-disabled="true"
                  className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm text-slate-400 dark:text-slate-500"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{label}</span>
                  </span>
                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    Em breve
                  </span>
                </div>
              );
            }
            return (
              <Link
                key={href}
                href={href}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label === "Config" ? "Configurações" : label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-col gap-3 border-t border-slate-200 p-4 dark:border-slate-800">
          <ThemeToggle />
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{loggingOut ? "Saindo..." : "Sair"}</span>
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Pill className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Minha Farmácia
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label="Sair da sessão"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-8">
          {children}
        </main>

        {/* Mobile bottom nav */}
        <nav
          aria-label="Navegação inferior"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
        >
          <Link
            href="/"
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium ${
              pathname === "/"
                ? "text-teal-700 dark:text-teal-300"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Início</span>
          </Link>
          <Link
            href="/itens"
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium ${
              pathname.startsWith("/itens")
                ? "text-teal-700 dark:text-teal-300"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <Pill className="h-5 w-5" aria-hidden="true" />
            <span>Itens</span>
          </Link>
          <Link
            href="/receitas"
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium ${
              pathname.startsWith("/receitas")
                ? "text-teal-700 dark:text-teal-300"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <FileText className="h-5 w-5" aria-hidden="true" />
            <span>Receitas</span>
          </Link>
          <Link
            href="/configuracoes"
            className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium ${
              pathname.startsWith("/configuracoes")
                ? "text-teal-700 dark:text-teal-300"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <Settings className="h-5 w-5" aria-hidden="true" />
            <span>Config</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}
