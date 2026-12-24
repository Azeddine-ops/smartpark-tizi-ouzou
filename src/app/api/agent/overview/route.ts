/**
 * GET /api/agent/overview — poste de guichet de l'agent du parking.
 * Retourne uniquement le parking affecté : demandes d'encaissement en
 * attente, transactions récentes et occupation du parc.
 */
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  parkingLots,
  parkingSpots,
  payments,
  reservations,
  users,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { requireAgent } from "@/lib/auth";
import { lotStatsById } from "@/lib/server";
import { sweepExpired } from "@/lib/simulation";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const agent = await requireAgent();
  if (!agent) return Response.json({ error: "Accès réservé aux agents de guichet" }, { status: 403 });
  if (!agent.assignedLotId) {
    return Response.json({ error: "Aucun parking affecté à ce compte agent" }, { status: 400 });
  }
  await sweepExpired();

  const lotRows = await db
    .select()
    .from(parkingLots)
    .where(eq(parkingLots.id, agent.assignedLotId))
    .limit(1);
  const lot = lotRows[0];
  if (!lot) return Response.json({ error: "Parking introuvable" }, { status: 404 });

  const statsMap = await lotStatsById();
  const stats = statsMap.get(lot.id) ?? {
    total: 0,
    free: 0,
    occupied: 0,
    reserved: 0,
    maintenance: 0,
    defective: 0,
    assignable: 0,
  };

  // Demandes de paiement espèces en attente de confirmation
  const cashRows = await db
    .select({
      reservationId: reservations.id,
      paymentId: payments.id,
      reference: payments.reference,
      amount: payments.amount,
      requestedAt: payments.createdAt,
      code: reservations.code,
      durationMin: reservations.durationMin,
      checkedInAt: reservations.checkedInAt,
      spotCode: parkingSpots.code,
      zone: parkingSpots.zone,
      clientName: users.name,
      plate: users.plate,
      phone: users.phone,
      userId: users.id,
    })
    .from(reservations)
    .innerJoin(payments, eq(payments.reservationId, reservations.id))
    .innerJoin(parkingSpots, eq(reservations.spotId, parkingSpots.id))
    .innerJoin(users, eq(reservations.userId, users.id))
    .where(
      and(
        eq(reservations.lotId, lot.id),
        eq(reservations.status, "awaiting_cash"),
        eq(payments.status, "pending"),
      ),
    )
    .orderBy(desc(payments.createdAt));

  // Derniers paiements encaissés / validés dans ce parking
  const recent = await db
    .select({
      paymentId: payments.id,
      reservationId: reservations.id,
      reference: payments.reference,
      method: payments.method,
      amount: payments.amount,
      status: payments.status,
      createdAt: payments.createdAt,
      confirmedAt: payments.confirmedAt,
      code: reservations.code,
      spotCode: parkingSpots.code,
      clientName: users.name,
      plate: users.plate,
      agentId: payments.agentId,
    })
    .from(payments)
    .innerJoin(reservations, eq(payments.reservationId, reservations.id))
    .innerJoin(parkingSpots, eq(reservations.spotId, parkingSpots.id))
    .innerJoin(users, eq(reservations.userId, users.id))
    .where(eq(reservations.lotId, lot.id))
    .orderBy(desc(payments.createdAt))
    .limit(25);

  const agentIds = Array.from(new Set(recent.map((p) => p.agentId).filter((v): v is number => !!v)));
  const agentNames = new Map<number, string>();
  if (agentIds.length) {
    const ags = await db.select({ id: users.id, name: users.name }).from(users);
    for (const a of ags) if (agentIds.includes(a.id)) agentNames.set(a.id, a.name);
  }

  const confirmedToday = recent
    .filter((p) => p.method === "especes" && p.status === "success" && p.agentId === agent.id)
    .reduce((a, p) => a + p.amount, 0);

  return Response.json({
    agent: { id: agent.id, name: agent.name, email: agent.email },
    lot: {
      id: lot.id,
      name: lot.name,
      address: lot.address,
      hourlyRate: lot.hourlyRate,
      openHour: lot.openHour,
      closeHour: lot.closeHour,
      stats,
    },
    pendingCash: cashRows,
    recent: recent.map((p) => ({ ...p, cashier: p.agentId ? agentNames.get(p.agentId) ?? null : null })),
    stats: {
      pendingCount: cashRows.length,
      pendingTotal: cashRows.reduce((a, p) => a + p.amount, 0),
      confirmedTotal: confirmedToday,
    },
    serverTime: new Date().toISOString(),
  });
}
