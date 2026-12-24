"use client";

/**
 * /agent — poste de guichet de l'agent d'un parking.
 *
 * L'agent voit uniquement son parking : demandes de paiement en espèces
 * envoyées par les clients, encaissement + confirmation (reçu généré),
 * dernières transactions et occupation du parc.
 */
import { useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Banknote,
  CheckCircle2,
  Clock4,
  Landmark,
  Loader2,
  LogIn,
  MapPin,
  ReceiptText,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { cx, fetcher, postJSON } from "@/lib/client";
import { formatDA } from "@/lib/pricing";
import ReceiptDialog from "@/components/ReceiptDialog";

interface AuthUser {
  user: { id: number; name: string; role: string; assignedLotId: number | null } | null;
}

interface PendingCash {
  reservationId: number;
  paymentId: number;
  reference: string;
  amount: number;
  requestedAt: string;
  code: string;
  durationMin: number;
  checkedInAt: string | null;
  spotCode: string;
  zone: string;
  clientName: string;
  plate: string;
  phone: string | null;
  userId: number;
}

interface RecentPayment {
  paymentId: number;
  reservationId: number;
  reference: string;
  method: string;
  amount: number;
  status: string;
  createdAt: string;
  confirmedAt: string | null;
  code: string;
  spotCode: string;
  clientName: string;
  plate: string;
  cashier: string | null;
}

interface Overview {
  agent: { id: number; name: string; email: string };
  lot: {
    id: number;
    name: string;
    address: string;
    hourlyRate: number;
    openHour: number;
    closeHour: number;
    stats: { total: number; free: number; occupied: number; reserved: number; maintenance: number; defective: number; assignable: number };
  };
  pendingCash: PendingCash[];
  recent: RecentPayment[];
  stats: { pendingCount: number; pendingTotal: number; confirmedTotal: number };
  serverTime: string;
}

function since(iso: string | null) {
  if (!iso) return "—";
  const min = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  return min < 1 ? "à l'instant" : `il y a ${min} min`;
}

export default function AgentPage() {
  const auth = useSWR<AuthUser>("/api/auth/me", fetcher);
  const user = auth.data?.user;
  const isAgent = user?.role === "agent";
  const overview = useSWR<Overview>(isAgent ? "/api/agent/overview" : null, fetcher, { refreshInterval: 4000 });

  const [busyId, setBusyId] = useState<number | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [receiptFor, setReceiptFor] = useState<number | null>(null);

  if (auth.data && !user) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="glass rounded-3xl p-10 text-center">
          <LogIn className="mx-auto h-12 w-12 text-emerald-400" />
          <h2 className="font-display mt-4 text-2xl font-bold text-slate-50">Connexion agent requise</h2>
          <p className="mt-2 text-slate-400">Connectez-vous avec votre compte agent de guichet.</p>
          <Link href="/login" className="mt-6 inline-block rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 px-6 py-3 font-bold text-slate-950">
            Se connecter
          </Link>
        </div>
      </div>
    );
  }

  if (auth.data && user && !isAgent) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="glass rounded-3xl p-10 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-rose-400" />
          <h2 className="font-display mt-4 text-2xl font-bold text-slate-50">Accès réservé aux agents de guichet</h2>
          <p className="mt-2 text-slate-400">Cette page est réservée aux agents affectés à un parking.</p>
          <Link href="/carte" className="mt-6 inline-block rounded-xl bg-white/10 px-6 py-3 text-sm text-slate-200">
            Retour à la carte
          </Link>
        </div>
      </div>
    );
  }

  async function confirmCash(reservationId: number) {
    setBusyId(reservationId);
    setNote(null);
    try {
      await postJSON(`/api/agent/reservations/${reservationId}`, { action: "confirm_cash" }, "PATCH");
      await overview.mutate();
      setNote({ ok: true, text: "Encaissement confirmé — reçu généré et place libérée." });
      setReceiptFor(reservationId);
    } catch (e) {
      setNote({ ok: false, text: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  const lot = overview.data?.lot;
  const st = lot?.stats;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 lg:px-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
            <MapPin className="h-3.5 w-3.5" /> Guichet · {overview.data?.agent.email ?? "…"}
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-slate-50 lg:text-3xl">
            Poste <span className="text-gradient">agent</span>
          </h1>
          <p className="mt-1 text-[13px] text-slate-500">
            {lot ? `${lot.name} · ${lot.address} · ${lot.openHour}h–${lot.closeHour}h · ${formatDA(lot.hourlyRate)}/h` : "Chargement du parking affecté…"}
          </p>
        </div>
        {st && (
          <div className="num-tick flex flex-wrap gap-2 text-[11px]">
            <span className="rounded-full bg-emerald-400/10 px-3 py-1.5 text-emerald-300 ring-1 ring-emerald-400/25">
              {st.assignable} libres
            </span>
            <span className="rounded-full bg-rose-400/10 px-3 py-1.5 text-rose-300 ring-1 ring-rose-400/25">
              {st.occupied} occupées
            </span>
            <span className="rounded-full bg-amber-400/10 px-3 py-1.5 text-amber-300 ring-1 ring-amber-400/25">
              {st.reserved} réservées
            </span>
          </div>
        )}
      </header>

      {note && (
        <p className={cx(
          "mb-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-[13px]",
          note.ok ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-rose-400/30 bg-rose-500/10 text-rose-200",
        )}>
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {note.text}
        </p>
      )}

      {/* KPI */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="glass rounded-2xl p-4">
          <Clock4 className="h-5 w-5 text-amber-300" />
          <p className="num-tick font-display mt-2 text-2xl font-bold text-slate-50">{overview.data?.stats.pendingCount ?? 0}</p>
          <p className="text-[11px] text-slate-400">Demandes en attente</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <Banknote className="h-5 w-5 text-amber-300" />
          <p className="num-tick font-display mt-2 text-2xl font-bold text-amber-200">{formatDA(overview.data?.stats.pendingTotal ?? 0)}</p>
          <p className="text-[11px] text-slate-400">Espèces à encaisser</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <Landmark className="h-5 w-5 text-emerald-300" />
          <p className="num-tick font-display mt-2 text-2xl font-bold text-emerald-300">{formatDA(overview.data?.stats.confirmedTotal ?? 0)}</p>
          <p className="text-[11px] text-slate-400">Encaissé par vous (dernières opérations)</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Demandes en attente */}
        <section>
          <h2 className="mb-2 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
            Demandes de paiement en espèces
          </h2>
          {overview.isLoading ? (
            <div className="glass grid h-40 place-items-center rounded-2xl">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
            </div>
          ) : (overview.data?.pendingCash.length ?? 0) === 0 ? (
            <div className="glass rounded-2xl p-8 text-center">
              <Wallet className="mx-auto h-9 w-9 text-slate-600" />
              <p className="font-display mt-3 text-[15px] font-bold text-slate-300">Aucune demande en attente</p>
              <p className="mt-1 text-[12px] text-slate-500">
                Les clients qui choisissent « Espèces » apparaissent ici. Vous seul confirmez leur paiement.
              </p>
            </div>
          ) : (
            <AnimatePresence>
              {overview.data?.pendingCash.map((p) => (
                <motion.article
                  key={p.paymentId}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  className="glass relative mb-3 overflow-hidden rounded-2xl p-4"
                >
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-amber-400 to-orange-400" />
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-slate-50">{p.clientName}</h3>
                        <span className="num-tick rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-slate-300 ring-1 ring-white/10">{p.plate}</span>
                      </div>
                      <p className="num-tick mt-1 text-[12px] text-slate-400">
                        Code <b className="font-mono text-emerald-300">{p.code}</b> · place <b className="text-slate-200">{p.spotCode}</b> · zone {p.zone} ·{" "}
                        {p.durationMin >= 60 ? `${Math.floor(p.durationMin / 60)} h${p.durationMin % 60 ? ` ${p.durationMin % 60} min` : ""}` : `${p.durationMin} min`}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Arrivée {since(p.checkedInAt)} · demande {since(p.requestedAt)} · réf. {p.reference}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num-tick font-display text-2xl font-bold text-amber-300">{formatDA(p.amount)}</p>
                      <p className="text-[10px] uppercase tracking-widest text-slate-500">à encaisser</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => void confirmCash(p.reservationId)}
                      disabled={busyId !== null}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 px-4 py-2.5 font-display text-[13px] font-bold text-slate-950 transition-transform hover:scale-[1.02] disabled:opacity-50"
                    >
                      {busyId === p.reservationId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Banknote className="h-4 w-4" />}
                      Encaisser {formatDA(p.amount)} et confirmer
                    </button>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          )}
        </section>

        {/* Transactions récentes */}
        <aside>
          <h2 className="mb-2 font-display text-xs font-semibold uppercase tracking-widest text-slate-400">
            Dernières transactions du parking
          </h2>
          <div className="glass rounded-2xl p-4">
            {(overview.data?.recent.length ?? 0) === 0 ? (
              <p className="py-6 text-center text-[12px] text-slate-500">Aucune transaction pour l&apos;instant.</p>
            ) : (
              <div className="divide-y divide-white/5">
                {overview.data?.recent.map((p) => (
                  <div key={p.paymentId} className="py-2.5 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200">{p.clientName}</span>
                      <span className="num-tick font-semibold text-slate-200">{formatDA(p.amount)}</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                      <span className={cx(
                        "rounded-full px-1.5 py-0.5 font-semibold uppercase",
                        p.status === "success" ? "bg-emerald-400/10 text-emerald-300"
                          : p.status === "pending" ? "bg-amber-400/10 text-amber-300"
                            : "bg-rose-400/10 text-rose-300",
                      )}>
                        {p.method}
                      </span>
                      <span className="font-mono text-slate-600">{p.code}</span>
                      {p.cashier && <span>· {p.cashier}</span>}
                      {p.status === "success" && (
                        <button
                          onClick={() => setReceiptFor(p.reservationId)}
                          className="ml-auto flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5 text-cyan-300 hover:bg-white/10"
                        >
                          <ReceiptText className="h-3 w-3" /> Reçu
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <ReceiptDialog
        open={receiptFor !== null}
        reservationId={receiptFor}
        onClose={() => setReceiptFor(null)}
      />
    </div>
  );
}
