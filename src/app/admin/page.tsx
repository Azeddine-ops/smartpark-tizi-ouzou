"use client";

import { useState } from "react";
import useSWR from "swr";
import {
  GaugeCircle,
  Landmark,
  LogIn,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Ticket,
  Trash2,
  Users,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { fetcher, postJSON, cx } from "@/lib/client";
import { formatDA } from "@/lib/pricing";

interface AuthUser {
  user: { id: number; name: string; role: string } | null;
}
interface AdminRes {
  id: number; code: string; status: string; lotName: string; spotCode: string;
  userName: string; userEmail: string; userPlate: string; userId: number;
  amountEstimated: number; amountFinal: number | null; paymentMethod: string | null;
  createdAt: string; completedAt: string | null;
}
interface AdminUser {
  id: number; name: string; email: string; role: string; plate: string;
  phone: string | null; trustScore: number; createdAt: string;
}
interface Stats {
  totals: { capacity: number; free: number; occupied: number; reserved: number; defectiveSensors: number; assignable: number };
  revenue: { total: number };
  sim: { tick: number; rushMode: "auto" | "on" | "off"; rush: boolean; rushLabel: string };
  events: Array<{ id: number; kind: string; message: string; createdAt: string }>;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "text-amber-300 bg-amber-400/15",
  active: "text-emerald-300 bg-emerald-400/15",
  completed: "text-cyan-300 bg-cyan-400/10",
  cancelled: "text-slate-400 bg-slate-400/10",
  expired: "text-rose-300 bg-rose-400/10",
};

export default function AdminPage() {
  const auth = useSWR<AuthUser>("/api/auth/me", fetcher);
  const user = auth.data?.user;
  const isAdmin = user?.role === "admin";

  const stats = useSWR<Stats>(isAdmin ? "/api/admin/stats" : null, fetcher, { refreshInterval: 8000 });
  const resSWR = useSWR<{ reservations: AdminRes[] }>(isAdmin ? "/api/admin/reservations" : null, fetcher, { refreshInterval: 6000 });
  const usersSWR = useSWR<{ users: AdminUser[] }>(isAdmin ? "/api/admin/users" : null, fetcher, { refreshInterval: 10000 });

  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<"dashboard" | "reservations" | "users">("dashboard");

  if (auth.data && !user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="glass rounded-3xl p-10 text-center">
          <LogIn className="mx-auto h-12 w-12 text-emerald-400" />
          <h2 className="font-display mt-4 text-2xl font-bold text-slate-50">Connexion requise</h2>
          <p className="mt-2 text-slate-400">Connectez-vous avec un compte administrateur.</p>
          <Link href="/login" className="mt-6 inline-block rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-6 py-3 font-bold text-slate-950">Se connecter</Link>
        </div>
      </div>
    );
  }

  if (auth.data && user && !isAdmin) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="glass rounded-3xl p-10 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-400" />
          <h2 className="font-display mt-4 text-2xl font-bold text-slate-50">Accès refusé</h2>
          <p className="mt-2 text-slate-400">Cette page est réservée aux administrateurs du système.</p>
          <Link href="/carte" className="mt-6 inline-block rounded-xl bg-white/10 px-6 py-3 text-sm text-slate-200">Retour à la carte</Link>
        </div>
      </div>
    );
  }

  const t = stats.data?.totals;

  async function adminAction(resId: number, action: string) {
    setBusy(`${resId}-${action}`);
    try {
      await postJSON(`/api/admin/reservations/${resId}`, { action }, "PATCH");
      resSWR.mutate();
      stats.mutate();
    } catch {}
    setBusy(null);
  }

  async function deleteUser(userId: number, name: string) {
    if (!confirm(`Supprimer le compte de "${name}" et toutes ses réservations ?`)) return;
    setBusy(`del-${userId}`);
    try {
      await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      usersSWR.mutate();
      resSWR.mutate();
    } catch {}
    setBusy(null);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50 lg:text-3xl">
            Panneau <span className="text-gradient">Administrateur</span>
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">Gestion des utilisateurs, réservations et capteurs</p>
        </div>
        {t && (
          <div className="flex items-center gap-3">
            <span className={cx("flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-semibold ring-1",
              stats.data?.sim.rush ? "bg-amber-400/15 text-amber-300 ring-amber-400/30" : "bg-emerald-400/10 text-emerald-300 ring-emerald-400/25")}>
              <Radar className="h-3.5 w-3.5 animate-pulse" />
              {stats.data?.sim.rush ? "Heure de pointe" : "Trafic fluide"}
            </span>
          </div>
        )}
      </header>

      {/* Tabs */}
      <div className="mb-5 flex gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
        {([
          { k: "dashboard", l: "Tableau de bord", icon: GaugeCircle },
          { k: "reservations", l: "Réservations", icon: Ticket },
          { k: "users", l: "Utilisateurs", icon: Users },
        ] as const).map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)}
            className={cx("flex items-center gap-2 rounded-lg px-4 py-2.5 text-[13px] font-semibold transition-colors",
              tab === t.k ? "bg-emerald-400/15 text-emerald-200" : "text-slate-500 hover:text-slate-300")}>
            <t.icon className="h-4 w-4" /> {t.l}
          </button>
        ))}
      </div>

      {/* Dashboard */}
      {tab === "dashboard" && t && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { icon: GaugeCircle, label: "Occupation", value: `${t.occupied + t.reserved}/${t.capacity}`, cls: "text-cyan-300" },
              { icon: Landmark, label: "Recettes", value: formatDA(stats.data?.revenue.total ?? 0), cls: "text-emerald-300" },
              { icon: Siren, label: "Capteurs HS", value: String(t.defectiveSensors), cls: t.defectiveSensors > 0 ? "text-rose-300" : "text-emerald-300" },
              { icon: ShieldCheck, label: "Places fiables", value: String(t.assignable), cls: "text-emerald-300" },
            ].map((c) => (
              <div key={c.label} className="glass rounded-2xl p-4">
                <c.icon className={cx("h-5 w-5", c.cls)} />
                <p className="num-tick font-display mt-2 text-2xl font-bold text-slate-50">{c.value}</p>
                <p className="text-[11px] text-slate-400">{c.label}</p>
              </div>
            ))}
          </div>
          <div className="glass rounded-2xl p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-4">
              <div>
                <p className="font-display text-sm font-bold text-slate-100">Administration réelle</p>
                <p className="text-[12px] text-slate-500">Les chiffres changent uniquement par de vraies réservations, annulations et clôtures.</p>
              </div>
              <button
                onClick={async () => {
                  setBusy('reset');
                  try {
                    await postJSON('/api/admin/system/reset', {});
                    await Promise.all([stats.mutate(), resSWR.mutate(), usersSWR.mutate()]);
                  } finally {
                    setBusy(null);
                  }
                }}
                disabled={busy !== null}
                className="rounded-xl bg-amber-400/15 px-4 py-2 text-[12px] font-bold text-amber-300 ring-1 ring-amber-400/30 transition-colors hover:bg-amber-400/25 disabled:opacity-50"
              >
                Réinitialiser le système (310/310 libres)
              </button>
            </div>
            <p className="mb-3 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">Journal d'audit</p>
            <div className="max-h-[300px] space-y-2 overflow-y-auto">
              {(stats.data?.events ?? []).map((e) => (
                <div key={e.id} className="flex items-start gap-2 text-[12px]">
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <div>
                    <p className="text-slate-300">{e.message}</p>
                    <p className="text-[10px] text-slate-600">{e.kind} · {new Date(e.createdAt).toLocaleString("fr-DZ")}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Reservations */}
      {tab === "reservations" && (
        <div className="glass overflow-hidden rounded-2xl">
          <div className="border-b border-white/5 px-5 py-3.5 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
            Toutes les réservations ({resSWR.data?.reservations.length ?? 0})
          </div>
          <div className="divide-y divide-white/5">
            {(resSWR.data?.reservations ?? []).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[12px]">
                <span className={cx("rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase", STATUS_COLORS[r.status] ?? "text-slate-400 bg-white/5")}>
                  {r.status}
                </span>
                <span className="font-mono text-cyan-300">{r.code}</span>
                <span className="text-slate-200">{r.lotName} · {r.spotCode}</span>
                <span className="text-slate-500">{r.userName} ({r.userPlate})</span>
                <span className="ml-auto num-tick text-slate-400">
                  {r.amountFinal ? formatDA(r.amountFinal) : formatDA(r.amountEstimated)}
                </span>
                {(r.status === "pending" || r.status === "active") && (
                  <div className="flex gap-1.5">
                    <button onClick={() => adminAction(r.id, "complete")} disabled={busy !== null}
                      className="flex items-center gap-1 rounded-lg bg-emerald-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-400/20">
                      <CheckCircle2 className="h-3 w-3" /> Terminer
                    </button>
                    <button onClick={() => adminAction(r.id, "cancel")} disabled={busy !== null}
                      className="flex items-center gap-1 rounded-lg bg-rose-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-400/20">
                      <XCircle className="h-3 w-3" /> Annuler
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Users */}
      {tab === "users" && (
        <div className="glass overflow-hidden rounded-2xl">
          <div className="border-b border-white/5 px-5 py-3.5 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
            Utilisateurs inscrits ({usersSWR.data?.users.length ?? 0})
          </div>
          <div className="divide-y divide-white/5">
            {(usersSWR.data?.users ?? []).map((u) => (
              <div key={u.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[12px]">
                <span className={cx("rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                  u.role === "admin" ? "bg-amber-400/15 text-amber-300" : "bg-cyan-400/10 text-cyan-300")}>
                  {u.role}
                </span>
                <span className="font-medium text-slate-200">{u.name}</span>
                <span className="text-slate-500">{u.email}</span>
                <span className="num-tick text-slate-600">{u.plate}</span>
                <span className="ml-auto num-tick text-sm font-bold" style={{ color: u.trustScore >= 70 ? "#34d399" : u.trustScore >= 40 ? "#fbbf24" : "#fb7185" }}>
                  {u.trustScore}/100
                </span>
                {u.role !== "admin" && (
                  <button onClick={() => deleteUser(u.id, u.name)} disabled={busy !== null}
                    className="flex items-center gap-1 rounded-lg bg-rose-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-400/20">
                    <Trash2 className="h-3 w-3" /> Supprimer
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
