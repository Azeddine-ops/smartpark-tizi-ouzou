"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import useSWR from "swr";
import {
  BadgeDollarSign,
  FileText,
  GaugeCircle,
  Home,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  Ticket,
  User,
} from "lucide-react";
import { cx, fetcher, postJSON } from "@/lib/client";

const ITEMS = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/carte", label: "Carte", icon: MapIcon },
  { href: "/reservations", label: "Réservations", icon: Ticket },
  { href: "/agent", label: "Guichet", icon: BadgeDollarSign },
  { href: "/admin", label: "Contrôle", icon: GaugeCircle },
  { href: "/spec", label: "Spécification", icon: FileText },
];

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { data, mutate } = useSWR<{ user: { name: string; email: string; role: string } | null }>(
    "/api/auth/me",
    fetcher,
    { refreshInterval: 10000 },
  );
  const user = data?.user;
  const items = ITEMS.filter((it) => {
    if (it.href === "/admin") return !user || user.role === "admin";
    if (it.href === "/agent") return !!user && (user.role === "agent" || user.role === "admin");
    return true;
  });

  async function handleLogout() {
    await postJSON("/api/auth/logout", {});
    await mutate();
    router.push("/");
    router.refresh();
  }

  return (
    <>
      {/* Rail latéral — desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[92px] flex-col items-center border-r border-white/[0.06] bg-[#060a14]/75 py-6 backdrop-blur-2xl lg:flex">
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-emerald-400/40 to-transparent" />

        <Link href="/" className="group relative mb-9 grid place-items-center" aria-label="Accueil SmartPark">
          <span className="absolute h-14 w-14 rounded-2xl bg-emerald-400/20 blur-xl transition-colors group-hover:bg-cyan-400/30" />
          <span className="animate-ping-slow absolute h-11 w-11 rounded-2xl border border-emerald-300/40" />
          <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-300 to-cyan-400 text-slate-950 shadow-[0_0_34px_rgba(52,211,153,0.55)] transition-transform duration-300 group-hover:rotate-3 group-hover:scale-105">
            <MapPin className="h-[22px] w-[22px]" strokeWidth={2.5} />
          </span>
        </Link>

        <nav className="flex flex-1 flex-col items-center gap-1.5">
          {items.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cx(
                  "group relative grid h-14 w-14 place-items-center rounded-2xl text-slate-500 transition-all duration-200 hover:bg-white/[0.04] hover:text-slate-100",
                  active && "text-emerald-200",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-400/15 to-cyan-400/5 shadow-[0_0_26px_rgba(52,211,153,0.18)]"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                {active && (
                  <span className="absolute -left-[18px] top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-emerald-300 to-cyan-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" />
                )}
                <Icon
                  className={cx(
                    "relative z-10 h-5 w-5 transition-transform duration-200",
                    active ? "scale-110" : "group-hover:scale-110",
                  )}
                />
                <span className="relative z-10 mt-0.5 text-[9px] font-semibold tracking-wide">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Auth section */}
        <div className="flex w-full flex-col items-center gap-3 border-t border-white/[0.06] px-3 pt-4">
          {user ? (
            <>
              <div className="flex flex-col items-center gap-1.5">
                <span className="relative grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-emerald-400/25 to-cyan-400/15 text-emerald-200 ring-1 ring-emerald-400/30">
                  <User className="h-4 w-4" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#060a14] bg-emerald-400" />
                </span>
                <span className="max-w-[70px] truncate text-[9px] font-semibold text-emerald-300">
                  {user.name.split(" ")[0]}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="group flex flex-col items-center gap-0.5 text-slate-500 transition-colors hover:text-rose-400"
                title="Se déconnecter"
              >
                <LogOut className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                <span className="text-[8px]">Sortir</span>
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className={cx(
                "flex flex-col items-center gap-1 rounded-xl px-3 py-2 transition-all",
                pathname === "/login" || pathname === "/signup"
                  ? "bg-emerald-400/15 text-emerald-300"
                  : "text-slate-500 hover:text-emerald-300",
              )}
            >
              <LogIn className="h-5 w-5" />
              <span className="text-[9px] font-medium">Connexion</span>
            </Link>
          )}

          <div className="flex flex-col items-center gap-1 text-center">
            <span className="text-[9px] font-semibold uppercase tracking-widest text-slate-600">
              UMMTO
            </span>
            <span className="text-[9px] text-slate-700">AQL · M1 ISI</span>
          </div>
        </div>
      </aside>

      {/* Barre basse — mobile */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-white/[0.08] bg-[#060a14]/90 py-2 shadow-[0_-18px_40px_rgba(2,6,23,0.55)] backdrop-blur-2xl lg:hidden">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
        {items.slice(0, 4).map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cx(
                "relative flex flex-col items-center gap-1 rounded-xl px-3 py-1 text-slate-500 transition-colors",
                active && "bg-emerald-400/10 text-emerald-300",
              )}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[9px] font-medium">{item.label}</span>
            </Link>
          );
        })}
        {user ? (
          <button
            onClick={handleLogout}
            className="flex flex-col items-center gap-1 px-3 py-1 text-slate-500"
          >
            <LogOut className="h-5 w-5" />
            <span className="text-[9px]">Sortir</span>
          </button>
        ) : (
          <Link
            href="/login"
            className={cx(
              "flex flex-col items-center gap-1 px-3 py-1",
              pathname === "/login" ? "text-emerald-300" : "text-slate-500",
            )}
          >
            <LogIn className="h-5 w-5" />
            <span className="text-[9px]">Connexion</span>
          </Link>
        )}
      </nav>
    </>
  );
}
