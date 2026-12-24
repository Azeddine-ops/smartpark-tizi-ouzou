/**
 * Encaissement des paiements en espèces au guichet.
 *
 * Règle métier : le client ne confirme JAMAIS lui-même un paiement en espèces.
 * Il envoie une demande (réservation `awaiting_cash` + paiement `pending`) ;
 * seul l'agent du parking concerné (ou un administrateur) encaisse et confirme.
 * La confirmation génère le reçu officiel et libère la place.
 */
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  auditEvents,
  parkingLots,
  parkingSpots,
  payments,
  reservations,
  users,
} from "@/db/schema";
import { trustDeltaForEvent } from "@/lib/reliability";
import type { PaymentMethod } from "@/lib/pricing";

export interface CashReceipt {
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

export type ConfirmResult =
  | { ok: true; receipt: CashReceipt }
  | { ok: false; status: number; error: string };

/**
 * Confirme l'encaissement espèces d'une réservation en attente.
 * Transactionnel : paiement + réservation + place + audit sont atomiques.
 */
export async function confirmCashPayment(
  reservationId: number,
  actor: { id: number; name: string; role: string; assignedLotId?: number | null },
): Promise<ConfirmResult> {
  const rows = await db
    .select({
      reservation: reservations,
      lot: parkingLots,
      spot: parkingSpots,
      client: users,
    })
    .from(reservations)
    .innerJoin(parkingLots, eq(reservations.lotId, parkingLots.id))
    .innerJoin(parkingSpots, eq(reservations.spotId, parkingSpots.id))
    .innerJoin(users, eq(reservations.userId, users.id))
    .where(eq(reservations.id, reservationId))
    .limit(1);
  const row = rows[0];
  if (!row) return { ok: false, status: 404, error: "Réservation introuvable" };

  const { reservation: r, lot, spot, client } = row;

  // Seul l'agent affecté au parking (ou un admin) peut encaisser.
  const isAdmin = actor.role === "admin";
  const isLotAgent = actor.role === "agent" && actor.assignedLotId === r.lotId;
  if (!isAdmin && !isLotAgent) {
    return {
      ok: false,
      status: 403,
      error: "Seul l'agent du parking concerné peut confirmer ce paiement en espèces.",
    };
  }

  if (r.status !== "awaiting_cash") {
    return {
      ok: false,
      status: 409,
      error: "Aucun paiement en espèces en attente pour cette réservation.",
    };
  }

  const pending = await db
    .select()
    .from(payments)
    .where(and(eq(payments.reservationId, r.id), eq(payments.status, "pending")))
    .orderBy(desc(payments.createdAt))
    .limit(1);
  const p = pending[0];
  if (!p) {
    return { ok: false, status: 409, error: "Demande de paiement introuvable." };
  }

  const now = new Date();
  const minutesParked = Math.max(
    1,
    Math.ceil((now.getTime() - new Date(r.checkedInAt ?? r.createdAt).getTime()) / 60_000),
  );

  await db.transaction(async (tx) => {
    await tx
      .update(payments)
      .set({ status: "success", agentId: actor.id, confirmedAt: now })
      .where(eq(payments.id, p.id));
    await tx
      .update(reservations)
      .set({
        status: "completed",
        amountFinal: p.amount,
        paymentMethod: "especes",
        completedAt: now,
      })
      .where(eq(reservations.id, r.id));
    await tx.execute(sql`
      UPDATE parking_spots SET status = CASE WHEN sensor_ok THEN 'free' ELSE 'maintenance' END, updated_at = now()
      WHERE id = ${r.spotId}
    `);
    await tx.insert(auditEvents).values({
      kind: "payment.cash_confirmed",
      userId: r.userId,
      lotId: r.lotId,
      message: `Paiement espèces ${p.amount} DA encaissé par ${actor.name} pour ${r.code} — réf. ${p.reference}. Place ${spot.code} libérée.`,
      meta: { reservationId: r.id, paymentId: p.id, agentId: actor.id, minutesParked },
    });
  });

  await db.execute(sql`
    UPDATE users SET trust_score = GREATEST(0, LEAST(100, trust_score + ${trustDeltaForEvent("completed")}))
    WHERE id = ${r.userId}
  `);

  return {
    ok: true,
    receipt: {
      reservationId: r.id,
      code: r.code,
      reference: p.reference,
      amount: p.amount,
      minutesParked,
      rushApplied: r.rushApplied,
      method: "especes",
      card: null,
      lotName: lot.name,
      spotCode: spot.code,
      zone: spot.zone,
      clientName: client.name,
      plate: client.plate,
      cashier: actor.name,
      paidAt: now.toISOString(),
    },
  };
}

/** Construit le reçu d'une réservation payée (carte ou espèces). */
export async function buildReceipt(reservationId: number): Promise<CashReceipt | null> {
  const rows = await db
    .select({
      reservation: reservations,
      lot: parkingLots,
      spot: parkingSpots,
      client: users,
    })
    .from(reservations)
    .innerJoin(parkingLots, eq(reservations.lotId, parkingLots.id))
    .innerJoin(parkingSpots, eq(reservations.spotId, parkingSpots.id))
    .innerJoin(users, eq(reservations.userId, users.id))
    .where(eq(reservations.id, reservationId))
    .limit(1);
  const row = rows[0];
  if (!row || row.reservation.status !== "completed") return null;

  const paid = await db
    .select()
    .from(payments)
    .where(and(eq(payments.reservationId, reservationId), eq(payments.status, "success")))
    .orderBy(desc(payments.createdAt))
    .limit(1);
  const p = paid[0];
  if (!p) return null;

  let cashier: string | null = null;
  if (p.agentId) {
    const ag = await db
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, p.agentId))
      .limit(1);
    cashier = ag[0]?.name ?? null;
  }

  const { reservation: r, lot, spot, client } = row;
  const end = r.completedAt ?? p.createdAt;
  const minutesParked = Math.max(
    1,
    Math.ceil((new Date(end).getTime() - new Date(r.checkedInAt ?? r.createdAt).getTime()) / 60_000),
  );

  return {
    reservationId: r.id,
    code: r.code,
    reference: p.reference,
    amount: p.amount,
    minutesParked,
    rushApplied: r.rushApplied,
    method: p.method,
    card: p.cardLast4 ? `•••• •••• •••• ${p.cardLast4}` : null,
    lotName: lot.name,
    spotCode: spot.code,
    zone: spot.zone,
    clientName: client.name,
    plate: client.plate,
    cashier,
    paidAt: new Date(p.createdAt).toISOString(),
  };
}
