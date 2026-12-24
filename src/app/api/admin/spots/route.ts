/** GET /api/admin/spots?lotId= — surveillance des capteurs d'un parking. */
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { parkingLots, parkingSpots } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { sensorHealth } from "@/lib/reliability";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const url = new URL(req.url);
  const lotId = Number(url.searchParams.get("lotId"));
  if (!Number.isFinite(lotId)) return Response.json({ error: "Parking requis" }, { status: 400 });

  const lot = await db.select({ id: parkingLots.id, name: parkingLots.name }).from(parkingLots).where(eq(parkingLots.id, lotId)).limit(1);
  if (!lot[0]) return Response.json({ error: "Parking introuvable" }, { status: 404 });

  const spots = await db
    .select()
    .from(parkingSpots)
    .where(eq(parkingSpots.lotId, lotId))
    .orderBy(asc(parkingSpots.code));

  const now = new Date();
  return Response.json({
    lot: lot[0],
    spots: spots.map((s) => ({
      id: s.id,
      code: s.code,
      zone: s.zone,
      status: s.status,
      sensorOk: s.sensorOk,
      faultReason: s.sensorFaultReason,
      health: sensorHealth(s, now),
      lastHeartbeat: s.lastHeartbeat,
    })),
  });
}
