/**
 * PATCH /api/admin/spots/[id] — maintenance terrain d'une place :
 *  - sensorOk false  : capteur déclaré en panne, place retirée du service ;
 *  - sensorOk true   : capteur remis en service, place libérée si elle était
 *                      en maintenance ;
 *  - maintenance true/false : mise en maintenance manuelle (place libre uniquement).
 */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, parkingSpots } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const spotId = Number(id);
  if (!Number.isFinite(spotId)) return Response.json({ error: "Identifiant invalide" }, { status: 400 });

  let body: { sensorOk?: boolean; maintenance?: boolean; reason?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Requête illisible" }, { status: 400 });
  }

  const rows = await db.select().from(parkingSpots).where(eq(parkingSpots.id, spotId)).limit(1);
  if (!rows[0]) return Response.json({ error: "Place introuvable" }, { status: 404 });
  const s = rows[0];
  const now = new Date();

  if (s.status === "reserved" || s.status === "occupied") {
    return Response.json(
      { error: "Place réservée ou occupée : attendez sa libération avant toute intervention." },
      { status: 409 },
    );
  }

  let sensorOk = s.sensorOk;
  let status = s.status;
  let faultReason = s.sensorFaultReason;

  if (body.sensorOk === false) {
    sensorOk = false;
    faultReason = body.reason?.trim() || "Panne signalée par l'administration";
    if (status === "free") status = "maintenance";
  } else if (body.sensorOk === true) {
    sensorOk = true;
    faultReason = null;
    if (status === "maintenance") status = "free";
  }

  if (body.maintenance === true) {
    if (status !== "free") {
      return Response.json({ error: "Seule une place libre peut être mise en maintenance." }, { status: 409 });
    }
    status = "maintenance";
  } else if (body.maintenance === false && status === "maintenance" && sensorOk) {
    status = "free";
  }

  await db
    .update(parkingSpots)
    .set({
      sensorOk,
      status,
      sensorFaultReason: faultReason,
      lastHeartbeat: sensorOk ? now : s.lastHeartbeat,
      updatedAt: now,
    })
    .where(eq(parkingSpots.id, spotId));

  await db.insert(auditEvents).values({
    kind: sensorOk ? "sensor.heal" : "sensor.fault",
    lotId: s.lotId,
    message: sensorOk
      ? `Admin : place ${s.code} remise en service (capteur opérationnel, statut ${status}).`
      : `Admin : place ${s.code} retirée du service — ${faultReason}.`,
    meta: { spotId },
  });

  return Response.json({ ok: true, spot: { id: spotId, sensorOk, status, faultReason } });
}
