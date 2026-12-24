/** GET /api/admin/payments — journal des paiements (carte, espèces, en attente). */
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { parkingLots, parkingSpots, payments, reservations, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const rows = await db
    .select({
      id: payments.id,
      reservationId: payments.reservationId,
      method: payments.method,
      amount: payments.amount,
      status: payments.status,
      reference: payments.reference,
      cardLast4: payments.cardLast4,
      agentId: payments.agentId,
      confirmedAt: payments.confirmedAt,
      createdAt: payments.createdAt,
      code: reservations.code,
      lotName: parkingLots.name,
      spotCode: parkingSpots.code,
      clientName: users.name,
      plate: users.plate,
    })
    .from(payments)
    .innerJoin(reservations, eq(payments.reservationId, reservations.id))
    .innerJoin(parkingLots, eq(reservations.lotId, parkingLots.id))
    .innerJoin(parkingSpots, eq(reservations.spotId, parkingSpots.id))
    .innerJoin(users, eq(reservations.userId, users.id))
    .orderBy(desc(payments.createdAt))
    .limit(100);

  const agentIds = Array.from(new Set(rows.map((r) => r.agentId).filter((v): v is number => !!v)));
  const agentMap = new Map<number, string>();
  if (agentIds.length) {
    const agents = await db.select({ id: users.id, name: users.name }).from(users);
    for (const a of agents) if (agentIds.includes(a.id)) agentMap.set(a.id, a.name);
  }

  return Response.json({
    payments: rows.map((p) => ({ ...p, cashier: p.agentId ? agentMap.get(p.agentId) ?? null : null })),
  });
}
