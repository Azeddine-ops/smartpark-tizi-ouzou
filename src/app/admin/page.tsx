"use client";

/**
 * /admin — panneau d'administration complet.
 * Tableau de bord, réservations (dont encaissements espèces), paiements,
 * parkings & capteurs, agents de guichet, utilisateurs.
 */
import { useState } from "react";
import useSWR from "swr";
import {
  BadgeDollarSign,
  Banknote,
  Building2,
  CheckCircle2,
  GaugeCircle,
  Landmark,
  LogIn,
  Plus,
  Radar,
  ReceiptText,
  RefreshCcw,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Ticket,
  Trash2,
  UserPlus,
  Users,
  Wrench,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { fetcher, postJSON, cx } from "@/lib/client";
import { formatDA } from "@/lib/pricing";
import ReceiptDialog from "@/components/ReceiptDialog";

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
interface AdminPayment {
  id: number; reservationId: number; method: string; amount: number; status: string;
  reference: string; cardLast4: string | null; cashier: string | null;
  confirmedAt: string | null; createdAt: string; code: string; lotName: string;
  spotCode: string; clientName: string; plate: string;
}
interface AdminAgent {
  id: number; name: string; email: string; phone: string | null;
  assignedLotId: number | null; lotName: string | null; createdAt: string;
}
interface AdminLot {
  id: number; name: string; address?: string; slug: string; hourlyRate: number;
  openHour?: number; closeHour?: number;
  stats: { total: number; free: number; occupied: number; reserved: number; maintenance: number; defective: number; assignable: number };
}
interface AdminSpot {
  id: number; code: string; zone: string; status: string; sensorOk: boolean;
  faultReason: string | null; health: string; lastHeartbeat: string;
}
interface Stats {
  totals: { capacity: number; free: number; occupied: number; reserved: number; maintenance: number; defectiveSensors: number; assignable: number };
  lots: AdminLot[];
  revenue: { total: number; byMethod: Array<{ method: string; total: number; n: number }> };
  sim: { tick: number; rushMode: "auto" | "on" | "off"; rush: boolean; rushLabel: string };
  events: Array<{ id: number; kind: string; message: string; createdAt: string }>;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "text-amber-300 bg-amber-400/15",
  active: "text-emerald-300 bg-emerald-400/15",
  awaiting_cash: "text-amber-200 bg-amber-400/20",
  completed: "text-cyan-300 bg-cyan-400/10",
  cancelled: "text-slate-400 bg-slate-400/10",
  expired: "text-rose-300 bg-rose-400/10",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "en attente",
  active: "en cours",
  awaiting_cash: "à encaisser",
  completed: "terminé",
  cancelled: "annulé",
  expired: "expiré",
};

type Tab = "dashboard" | "reservations" | "payments" | "parkings" | "agents" | "users";

export default function AdminPage() {
  const auth = useSWR<AuthUser>("/api/auth/me", fetcher);
  const user = auth.data?.user;
  const isAdmin = user?.role === "admin";

  const stats = useSWR<Stats>(isAdmin ? "/api/admin/stats" : null, fetcher, { refreshInterval: 8000 });
  const resSWR = useSWR<{ reservations: AdminRes[] }>(isAdmin ? "/api/admin/reservations" : null, fetcher, { refreshInterval: 6000 });
  const paySWR = useSWR<{ payments: AdminPayment[] }>(isAdmin ? "/api/admin/payments" : null, fetcher, { refreshInterval: 8000 });
  const agentsSWR = useSWR<{ agents: AdminAgent[] }>(isAdmin ? "/api/admin/agents" : null, fetcher, { refreshInterval: 12000 });
  const usersSWR = useSWR<{ users: AdminUser[] }>(isAdmin ? "/api/admin/users" : null, fetcher, { refreshInterval: 10000 });

  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [receiptFor, setReceiptFor] = useState<number | null>(null);
  const [spotsLotId, setSpotsLotId] = useState<number | null>(null);
  const spotsSWR = useSWR<{ lot: { id: number; name: string }; spots: AdminSpot[] }>(
    isAdmin && spotsLotId ? `/api/admin/spots?lotId=${spotsLotId}` : null,
    fetcher,
    { refreshInterval: 8000 },
  );

  // Formulaire agent
  const [agentForm, setAgentForm] = useState({ name: "", email: "", password: "", lotId: "" });

  function refreshAll() {
    void Promise.all([stats.mutate(), resSWR.mutate(), paySWR.mutate(), agentsSWR.mutate(), usersSWR.mutate(), spotsSWR.mutate()]);
  }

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
  const lots = stats.data?.lots ?? [];

  async function run(key: string, fn: () => Promise<void>, okText?: string) {
    setBusy(key);
    setNote(null);
    try {
      await fn();
      if (okText) setNote({ ok: true, text: okText });
      refreshAll();
    } catch (e) {
      setNote({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function adminAction(resId: number, action: string) {
    await run(`res-${resId}-${action}`, async () => {
      const res = await postJSON<{ ok: boolean }>(`/api/admin/reservations/${resId}`, { action }, "PATCH");
      if (action === "confirm_cash" && res.ok) {
        setNote({ ok: true, text: "Encaissement confirmé — reçu généré." });
        setReceiptFor(resId);
      }
    });
  }

  async function trustAction(userId: number, body: { delta?: number; trustScore?: number }) {
    await run(`trust-${userId}`, async () => {
      await postJSON(`/api/admin/users/${userId}`, body, "PATCH");
    });
  }

  async function saveLot(lot: AdminLot, form: { hourlyRate: string; openHour: string; closeHour: string }) {
    await run(`lot-${lot.id}`, async () => {
      await postJSON(
        `/api/admin/lots/${lot.id}`,
        { hourlyRate: Number(form.hourlyRate), openHour: Number(form.openHour), closeHour: Number(form.closeHour) },
        "PATCH",
      );
    }, `Parking ${lot.name} mis à jour.`);
  }

  async function spotAction(spot: AdminSpot, body: Record<string, unknown>) {
    await run(`spot-${spot.id}`, async () => {
      await postJSON(`/api/admin/spots/${spot.id}`, body, "PATCH");
    });
  }

  async function createAgent(e: React.FormEvent) {
    e.preventDefault();
    await run("agent-create", async () => {
      await postJSON("/api/admin/agents", {
        name: agentForm.name,
        email: agentForm.email,
        password: agentForm.password,
        lotId: Number(agentForm.lotId),
      });
      setAgentForm({ name: "", email: "", password: "", lotId: "" });
    }, "Agent créé et affecté au parking.");
  }

  const TABS: Array<{ k: Tab; l: string; icon: typeof GaugeCircle }> = [
    { k: "dashboard", l: "Tableau de bord", icon: GaugeCircle },
    { k: "reservations", l: "Réservations", icon: Ticket },
    { k: "payments", l: "Paiements", icon: Banknote },
    { k: "parkings", l: "Parkings & capteurs", icon: Building2 },
    { k: "agents", l: "Agents", icon: BadgeDollarSign },
    { k: "users", l: "Utilisateurs", icon: Users },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50 lg:text-3xl">
            Panneau <span className="text-gradient">Administrateur</span>
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            Utilisateurs, réservations, paiements, parkings, capteurs et agents de guichet
          </p>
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

      {note && (
        <p className={cx("mb-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-[13px]",
          note.ok ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-rose-400/30 bg-rose-500/10 text-rose-200")}>
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {note.text}
        </p>
      )}

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
        {TABS.map((tb) => (
          <button key={tb.k} onClick={() => setTab(tb.k)}
            className={cx("flex items-center gap-2 rounded-lg px-3.5 py-2.5 text-[13px] font-semibold transition-colors",
              tab === tb.k ? "bg-emerald-400/15 text-emerald-200" : "text-slate-500 hover:text-slate-300")}>
            <tb.icon className="h-4 w-4" /> {tb.l}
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

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="glass rounded-2xl p-4 lg:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-4">
                <div>
                  <p className="font-display text-sm font-bold text-slate-100">Administration réelle</p>
                  <p className="text-[12px] text-slate-500">Les chiffres changent uniquement par de vraies réservations, annulations et clôtures.</p>
                </div>
                <button
                  onClick={() => run("reset", async () => {
                    await postJSON("/api/admin/system/reset", {});
                  }, "Système réinitialisé.")}
                  disabled={busy !== null}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-400/15 px-4 py-2 text-[12px] font-bold text-amber-300 ring-1 ring-amber-400/30 transition-colors hover:bg-amber-400/25 disabled:opacity-50"
                >
                  <RefreshCcw className="h-3.5 w-3.5" /> Réinitialiser (310/310 libres)
                </button>
              </div>
              <p className="mb-3 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">Journal d&apos;audit</p>
              <div className="max-h-[320px] space-y-2 overflow-y-auto">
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

            <div className="glass rounded-2xl p-4">
              <p className="mb-3 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">Recettes par mode</p>
              {(stats.data?.revenue.byMethod ?? []).length === 0 ? (
                <p className="py-6 text-center text-[12px] text-slate-500">Aucun paiement réussi pour l&apos;instant.</p>
              ) : (
                <div className="space-y-3">
                  {stats.data?.revenue.byMethod.map((m) => (
                    <div key={m.method}>
                      <div className="flex justify-between text-[12px]">
                        <span className="uppercase text-slate-300">{m.method}</span>
                        <span className="num-tick font-semibold text-emerald-300">{formatDA(m.total)}</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/5">
                        <span
                          className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                          style={{ width: `${Math.max(4, (m.total / Math.max(1, stats.data?.revenue.total ?? 1)) * 100)}%` }}
                        />
                      </div>
                      <p className="mt-0.5 text-[10px] text-slate-500">{m.n} paiement(s)</p>
                    </div>
                  ))}
                </div>
              )}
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
                  {STATUS_LABELS[r.status] ?? r.status}
                </span>
                <span className="font-mono text-cyan-300">{r.code}</span>
                <span className="text-slate-200">{r.lotName} · {r.spotCode}</span>
                <span className="text-slate-500">{r.userName} ({r.userPlate})</span>
                <span className="ml-auto num-tick text-slate-400">
                  {r.amountFinal ? formatDA(r.amountFinal) : formatDA(r.amountEstimated)}
                </span>
                <div className="flex gap-1.5">
                  {r.status === "awaiting_cash" && (
                    <button onClick={() => void adminAction(r.id, "confirm_cash")} disabled={busy !== null}
                      className="flex items-center gap-1 rounded-lg bg-amber-400/15 px-2.5 py-1.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-400/25">
                      <Banknote className="h-3 w-3" /> Encaisser
                    </button>
                  )}
                  {(r.status === "pending" || r.status === "active") && (
                    <button onClick={() => void adminAction(r.id, "complete")} disabled={busy !== null}
                      className="flex items-center gap-1 rounded-lg bg-emerald-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-400/20">
                      <CheckCircle2 className="h-3 w-3" /> Terminer
                    </button>
                  )}
                  {(r.status === "pending" || r.status === "active" || r.status === "awaiting_cash") && (
                    <button onClick={() => void adminAction(r.id, "cancel")} disabled={busy !== null}
                      className="flex items-center gap-1 rounded-lg bg-rose-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-400/20">
                      <XCircle className="h-3 w-3" /> Annuler
                    </button>
                  )}
                  {r.status === "completed" && (
                    <button onClick={() => setReceiptFor(r.id)}
                      className="flex items-center gap-1 rounded-lg bg-cyan-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-400/20">
                      <ReceiptText className="h-3 w-3" /> Reçu
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payments */}
      {tab === "payments" && (
        <div className="glass overflow-hidden rounded-2xl">
          <div className="border-b border-white/5 px-5 py-3.5 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
            Paiements ({paySWR.data?.payments.length ?? 0})
          </div>
          <div className="divide-y divide-white/5">
            {(paySWR.data?.payments ?? []).length === 0 && (
              <p className="px-5 py-8 text-center text-[12px] text-slate-500">Aucun paiement enregistré.</p>
            )}
            {(paySWR.data?.payments ?? []).map((p) => (
              <div key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[12px]">
                <span className={cx("rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase",
                  p.status === "success" ? "bg-emerald-400/10 text-emerald-300"
                    : p.status === "pending" ? "bg-amber-400/15 text-amber-300"
                      : "bg-rose-400/10 text-rose-300")}>
                  {p.status === "success" ? "payé" : p.status === "pending" ? "en attente" : "refusé"}
                </span>
                <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300">{p.method}</span>
                <span className="font-mono text-cyan-300">{p.code}</span>
                <span className="text-slate-300">{p.clientName} ({p.plate})</span>
                <span className="text-slate-500">{p.lotName} · {p.spotCode}</span>
                {p.cashier && <span className="text-[11px] text-amber-200/80">par {p.cashier}</span>}
                <span className="ml-auto num-tick font-semibold text-slate-200">{formatDA(p.amount)}</span>
                <span className="num-tick text-[10px] text-slate-600">{new Date(p.createdAt).toLocaleString("fr-DZ", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                {p.status === "success" && (
                  <button onClick={() => setReceiptFor(p.reservationId)}
                    className="flex items-center gap-1 rounded-lg bg-cyan-400/10 px-2 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-400/20">
                    <ReceiptText className="h-3 w-3" /> Reçu
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Parkings & capteurs */}
      {tab === "parkings" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            <p className="font-display text-xs font-semibold uppercase tracking-widest text-slate-400">Tarifs et horaires</p>
            {lots.map((l) => (
              <LotEditor key={l.id} lot={l} busy={busy} onSave={saveLot} onSpots={() => setSpotsLotId(l.id)} />
            ))}
          </div>

          <div>
            <p className="mb-2 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
              Maintenance des capteurs
            </p>
            <div className="glass rounded-2xl p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="text-[12px] text-slate-400">Parking :</span>
                {lots.map((l) => (
                  <button key={l.id} onClick={() => setSpotsLotId(l.id)}
                    className={cx("rounded-lg px-2.5 py-1.5 text-[11px] font-medium",
                      (spotsLotId ?? lots[0]?.id) === l.id ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/40" : "bg-white/5 text-slate-400 hover:bg-white/10")}>
                    {l.name.replace(/^Parking\s*/, "")}
                  </button>
                ))}
              </div>
              <p className="mb-2 text-[11px] text-slate-500">
                {spotsSWR.data?.lot.name ?? "Choisissez un parking"} — cliquez sur une place pour signaler une panne ou remettre le capteur en service.
              </p>
              <div className="grid max-h-[420px] grid-cols-2 gap-1.5 overflow-y-auto sm:grid-cols-3">
                {(spotsSWR.data?.spots ?? []).map((s) => (
                  <div key={s.id} className={cx(
                    "rounded-lg border px-2 py-1.5 text-[11px]",
                    s.health === "ok" && s.status === "free" ? "border-emerald-400/20 bg-emerald-400/5"
                      : s.health !== "ok" ? "border-rose-400/25 bg-rose-500/5"
                        : s.status === "occupied" ? "border-rose-400/15 bg-white/[0.03]"
                          : "border-amber-400/20 bg-amber-400/5",
                  )}>
                    <div className="flex items-center justify-between gap-1">
                      <b className="num-tick text-slate-200">{s.code}</b>
                      <span className="text-[9px] uppercase text-slate-500">{s.zone}</span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {s.status} · capteur {s.sensorOk ? "ok" : "HS"}
                    </p>
                    {s.status !== "reserved" && s.status !== "occupied" && (
                      <button
                        onClick={() => void spotAction(s, s.sensorOk ? { sensorOk: false } : { sensorOk: true })}
                        disabled={busy !== null}
                        className={cx(
                          "mt-1 flex w-full items-center justify-center gap-1 rounded px-1.5 py-1 text-[10px] font-semibold",
                          s.sensorOk ? "bg-rose-400/10 text-rose-300 hover:bg-rose-400/20" : "bg-emerald-400/10 text-emerald-300 hover:bg-emerald-400/20",
                        )}
                      >
                        <Wrench className="h-3 w-3" /> {s.sensorOk ? "Signaler panne" : "Remettre en service"}
                      </button>
                    )}
                  </div>
                ))}
                {(spotsSWR.data?.spots ?? []).length === 0 && (
                  <p className="col-span-full py-6 text-center text-[12px] text-slate-500">Sélectionnez un parking.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Agents */}
      {tab === "agents" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="glass overflow-hidden rounded-2xl">
            <div className="border-b border-white/5 px-5 py-3.5 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
              Agents de guichet ({agentsSWR.data?.agents.length ?? 0})
            </div>
            <div className="divide-y divide-white/5">
              {(agentsSWR.data?.agents ?? []).map((a) => (
                <div key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-[12px]">
                  <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">agent</span>
                  <div>
                    <p className="font-medium text-slate-200">{a.name}</p>
                    <p className="text-[11px] text-slate-500">{a.email}</p>
                  </div>
                  <select
                    value={a.assignedLotId ?? ""}
                    onChange={(e) => void run(`agent-${a.id}`, async () => {
                      await postJSON(`/api/admin/agents/${a.id}`, { lotId: Number(e.target.value) }, "PATCH");
                    }, "Agent réaffecté.")}
                    disabled={busy !== null}
                    className="ml-auto rounded-lg border border-white/10 bg-[#0b1324] px-2.5 py-1.5 text-[11px] text-slate-200 outline-none focus:border-emerald-400/40"
                  >
                    <option value="" disabled>Parking…</option>
                    {lots.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  <button
                    onClick={() => {
                      if (!confirm(`Supprimer l'agent ${a.name} ?`)) return;
                      void run(`del-agent-${a.id}`, async () => {
                        await fetch(`/api/admin/agents/${a.id}`, { method: "DELETE" });
                      }, "Agent supprimé.");
                    }}
                    disabled={busy !== null}
                    className="flex items-center gap-1 rounded-lg bg-rose-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-400/20"
                  >
                    <Trash2 className="h-3 w-3" /> Supprimer
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={createAgent} className="glass h-fit rounded-2xl p-5">
            <p className="flex items-center gap-2 font-display text-sm font-bold text-slate-100">
              <UserPlus className="h-4 w-4 text-emerald-300" /> Nouvel agent de guichet
            </p>
            <p className="mt-1 text-[11px] text-slate-500">Un agent par parking encaisse les paiements en espèces.</p>
            <div className="mt-4 space-y-3 text-[12px]">
              <input required value={agentForm.name} onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                placeholder="Nom complet" className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-slate-100 outline-none focus:border-emerald-400/40" />
              <input required type="email" value={agentForm.email} onChange={(e) => setAgentForm({ ...agentForm, email: e.target.value })}
                placeholder="email@smartpark.dz" className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-slate-100 outline-none focus:border-emerald-400/40" />
              <input required type="password" minLength={6} value={agentForm.password} onChange={(e) => setAgentForm({ ...agentForm, password: e.target.value })}
                placeholder="Mot de passe (min. 6 caractères)" className="h-10 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-slate-100 outline-none focus:border-emerald-400/40" />
              <select required value={agentForm.lotId} onChange={(e) => setAgentForm({ ...agentForm, lotId: e.target.value })}
                className="h-10 w-full rounded-xl border border-white/10 bg-[#0b1324] px-3 text-slate-100 outline-none focus:border-emerald-400/40">
                <option value="" disabled>Parking affecté…</option>
                {lots.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
              <button type="submit" disabled={busy !== null}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 font-display text-[13px] font-bold text-slate-950 transition-transform hover:scale-[1.02] disabled:opacity-50">
                <Plus className="h-4 w-4" /> Créer l&apos;agent
              </button>
            </div>
          </form>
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
                  u.role === "admin" ? "bg-amber-400/15 text-amber-300"
                    : u.role === "agent" ? "bg-violet-400/15 text-violet-300"
                      : "bg-cyan-400/10 text-cyan-300")}>
                  {u.role}
                </span>
                <span className="font-medium text-slate-200">{u.name}</span>
                <span className="text-slate-500">{u.email}</span>
                <span className="num-tick text-slate-600">{u.plate}</span>
                <span className="ml-auto num-tick text-sm font-bold" style={{ color: u.trustScore >= 70 ? "#34d399" : u.trustScore >= 40 ? "#fbbf24" : "#fb7185" }}>
                  {u.trustScore}/100
                </span>
                {u.role === "client" && (
                  <>
                    <div className="flex gap-1">
                      <button onClick={() => void trustAction(u.id, { delta: -10 })} disabled={busy !== null}
                        className="rounded-lg bg-rose-400/10 px-2 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-400/20" title="Retirer 10 points">−10</button>
                      <button onClick={() => void trustAction(u.id, { delta: 10 })} disabled={busy !== null}
                        className="rounded-lg bg-emerald-400/10 px-2 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-400/20" title="Ajouter 10 points">+10</button>
                      <button onClick={() => void trustAction(u.id, { trustScore: 80 })} disabled={busy !== null}
                        className="rounded-lg bg-white/5 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10" title="Réinitialiser le score">80</button>
                    </div>
                    <button
                      onClick={() => {
                        if (!confirm(`Supprimer le compte de "${u.name}" et toutes ses réservations ?`)) return;
                        void run(`del-user-${u.id}`, async () => {
                          await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
                        }, "Compte supprimé.");
                      }}
                      disabled={busy !== null}
                      className="flex items-center gap-1 rounded-lg bg-rose-400/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-400/20">
                      <Trash2 className="h-3 w-3" /> Supprimer
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <ReceiptDialog
        open={receiptFor !== null}
        reservationId={receiptFor}
        onClose={() => setReceiptFor(null)}
      />
    </div>
  );
}

/** Carte d'édition d'un parking : tarif horaire + horaires d'ouverture. */
function LotEditor({
  lot,
  busy,
  onSave,
  onSpots,
}: {
  lot: AdminLot;
  busy: string | null;
  onSave: (lot: AdminLot, form: { hourlyRate: string; openHour: string; closeHour: string }) => Promise<void>;
  onSpots: () => void;
}) {
  const [form, setForm] = useState({
    hourlyRate: String(lot.hourlyRate),
    openHour: String(lot.openHour ?? 6),
    closeHour: String(lot.closeHour ?? 23),
  });
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-display text-[14px] font-bold text-slate-100">{lot.name}</p>
          <p className="text-[11px] text-slate-500">
            {lot.stats.assignable} libres fiables · {lot.stats.occupied} occupées · {lot.stats.defective} capteurs HS
          </p>
        </div>
        <button onClick={onSpots} className="rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-white/10">
          Voir les places
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2 text-[11px]">
        <label className="flex flex-col gap-1 text-slate-500">
          Tarif DA/h
          <input type="number" min={5} max={500} value={form.hourlyRate}
            onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
            className="h-9 w-20 rounded-lg border border-white/10 bg-white/5 px-2 text-slate-100 outline-none focus:border-emerald-400/40" />
        </label>
        <label className="flex flex-col gap-1 text-slate-500">
          Ouverture
          <input type="number" min={0} max={23} value={form.openHour}
            onChange={(e) => setForm({ ...form, openHour: e.target.value })}
            className="h-9 w-16 rounded-lg border border-white/10 bg-white/5 px-2 text-slate-100 outline-none focus:border-emerald-400/40" />
        </label>
        <label className="flex flex-col gap-1 text-slate-500">
          Fermeture
          <input type="number" min={1} max={24} value={form.closeHour}
            onChange={(e) => setForm({ ...form, closeHour: e.target.value })}
            className="h-9 w-16 rounded-lg border border-white/10 bg-white/5 px-2 text-slate-100 outline-none focus:border-emerald-400/40" />
        </label>
        <button
          onClick={() => void onSave(lot, form)}
          disabled={busy !== null}
          className="ml-auto flex h-9 items-center gap-1.5 rounded-lg bg-emerald-400/15 px-3 font-semibold text-emerald-300 hover:bg-emerald-400/25 disabled:opacity-50"
        >
          <CheckCircle2 className="h-3.5 w-3.5" /> Enregistrer
        </button>
      </div>
    </div>
  );
}
