"use client";

/**
 * Reçu officiel de paiement (carte ou espèces encaissées au guichet).
 * Affiché à l'écran et imprimable (window.print → feuille propre grâce à
 * la règle @media print de globals.css).
 */
import { AnimatePresence, motion } from "framer-motion";
import useSWR from "swr";
import { CheckCircle2, Loader2, Printer, ReceiptText, X } from "lucide-react";
import { formatDA, type PaymentMethod } from "@/lib/pricing";
import { fetcher } from "@/lib/client";

export interface ReceiptData {
  reservationId: number;
  code: string;
  reference: string;
  amount: number;
  minutesParked: number;
  rushApplied: boolean;
  method: PaymentMethod;
  card: string | null;
  lotName: string;
  spotCode: string;
  zone: string;
  clientName: string;
  plate: string;
  cashier: string | null;
  paidAt: string;
}

const METHOD_LABEL: Record<PaymentMethod, string> = {
  cib: "Carte CIB (SATIM)",
  edahabia: "Carte Edahabia (SATIM)",
  especes: "Espèces — guichet",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("fr-DZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ReceiptSheet({ receipt }: { receipt: ReceiptData }) {
  return (
    <div className="print-receipt rounded-2xl border border-white/10 bg-[#0b1324] p-5 text-slate-200">
      <div className="flex items-start justify-between gap-3 border-b border-dashed border-white/15 pb-3">
        <div>
          <p className="font-display text-lg font-extrabold tracking-tight text-emerald-300">SmartPark</p>
          <p className="text-[11px] text-slate-400">Tizi-Ouzou · Reçu de stationnement</p>
        </div>
        <div className="text-right">
          <p className="font-display text-[11px] font-bold uppercase tracking-widest text-slate-400">Reçu N°</p>
          <p className="num-tick font-mono text-[13px] text-cyan-300">{receipt.reference}</p>
        </div>
      </div>

      <div className="num-tick mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
        <p><span className="text-slate-500">Date : </span>{formatDate(receipt.paidAt)}</p>
        <p><span className="text-slate-500">Réservation : </span><b>{receipt.code}</b></p>
        <p><span className="text-slate-500">Client : </span>{receipt.clientName}</p>
        <p><span className="text-slate-500">Véhicule : </span>{receipt.plate}</p>
        <p><span className="text-slate-500">Parking : </span>{receipt.lotName}</p>
        <p><span className="text-slate-500">Place : </span><b>{receipt.spotCode}</b> · zone {receipt.zone}</p>
        <p><span className="text-slate-500">Durée : </span>{receipt.minutesParked} min</p>
        <p><span className="text-slate-500">Mode : </span>{METHOD_LABEL[receipt.method]}</p>
        {receipt.card && <p className="col-span-2"><span className="text-slate-500">Carte : </span>{receipt.card}</p>}
        <p className="col-span-2">
          <span className="text-slate-500">Encaissé par : </span>
          {receipt.cashier ?? (receipt.method === "especes" ? "Agent du parking" : "Passerelle SATIM (automatique)")}
        </p>
      </div>

      <div className="num-tick mt-3 space-y-1 border-t border-dashed border-white/15 pt-3 text-[12px]">
        {receipt.rushApplied && (
          <p className="flex justify-between text-amber-300">
            <span>Majoration heure de pointe</span>
            <span>+25 %</span>
          </p>
        )}
        {receipt.method !== "especes" && (
          <p className="flex justify-between text-emerald-300">
            <span>Remise e-paiement</span>
            <span>−5 %</span>
          </p>
        )}
        <p className="flex items-center justify-between font-display text-base font-bold text-slate-50">
          <span>Total payé</span>
          <span>{formatDA(receipt.amount)}</span>
        </p>
      </div>

      <p className="mt-3 border-t border-dashed border-white/15 pt-2 text-center text-[10px] text-slate-500">
        Merci de votre confiance — SmartPark Tizi-Ouzou · Reçu généré automatiquement
      </p>
    </div>
  );
}

interface Props {
  open: boolean;
  reservationId: number | null;
  onClose: () => void;
}

export default function ReceiptDialog({ open, reservationId, onClose }: Props) {
  const { data, isLoading, error } = useSWR<{ receipt: ReceiptData }>(
    open && reservationId ? `/api/reservations/${reservationId}/receipt` : null,
    fetcher,
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="flex items-center gap-2 font-display text-sm font-bold text-slate-100">
                <ReceiptText className="h-4 w-4 text-emerald-300" /> Reçu de paiement
              </p>
              <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:text-slate-100" aria-label="Fermer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {isLoading && (
              <div className="glass grid h-64 place-items-center rounded-2xl">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
              </div>
            )}
            {error && (
              <p className="glass rounded-2xl p-5 text-[13px] text-rose-200">
                {(error as Error).message || "Reçu indisponible."}
              </p>
            )}
            {data?.receipt && (
              <>
                <ReceiptSheet receipt={data.receipt} />
                <div className="no-print mt-3 flex gap-2">
                  <button
                    onClick={() => window.print()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-500 py-3 font-display text-sm font-bold text-slate-950 transition-transform hover:scale-[1.02]"
                  >
                    <Printer className="h-4 w-4" /> Imprimer / PDF
                  </button>
                  <button
                    onClick={onClose}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10"
                  >
                    Fermer
                  </button>
                </div>
                <p className="no-print mt-2 flex items-center justify-center gap-1.5 text-[11px] text-emerald-300/80">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Paiement confirmé — reçu disponible à tout moment
                </p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
