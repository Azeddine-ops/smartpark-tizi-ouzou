import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { parkingLots, parkingSpots, reservations, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const rows = await db
    .select({
      id: reservations.id,
      code: reservations.code,
      status: reservations.status,
      durationMin: reservations.durationMin,
      amountEstimated: reservations.amountEstimated,
      amountFinal: reservations.amountFinal,
      paymentMethod: reservations.paymentMethod,
      createdAt: reservations.createdAt,
      completedAt: reservations.completedAt,
      lotName: parkingLots.name,
      spotCode: parkingSpots.code,
      userName: users.name,
      userEmail: users.email,
      userPlate: users.plate,
      userId: users.id,
    })
    .from(reservations)
    .innerJoin(parkingLots, eq(reservations.lotId, parkingLots.id))
    .innerJoin(parkingSpots, eq(reservations.spotId, parkingSpots.id))
    .innerJoin(users, eq(reservations.userId, users.id))
    .orderBy(desc(reservations.createdAt))
    .limit(100);

  return Response.json({ reservations: rows });
}
