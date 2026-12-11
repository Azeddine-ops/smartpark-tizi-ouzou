import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, parkingSpots, reservations } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Admin can force-complete (terminate) any reservation */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const resId = Number(id);
  const body = await req.json().catch(() => ({}));
  const action = (body as { action?: string }).action;

  const rows = await db.select().from(reservations).where(eq(reservations.id, resId)).limit(1);
  if (!rows[0]) return Response.json({ error: "Réservation introuvable" }, { status: 404 });
  const r = rows[0];

  if (action === "complete") {
    if (r.status !== "pending" && r.status !== "active") {
      return Response.json({ error: "Réservation déjà clôturée" }, { status: 409 });
    }
    const now = new Date();
    await db.update(reservations).set({ status: "completed", completedAt: now }).where(eq(reservations.id, r.id));
    await db.execute(sql`
      UPDATE parking_spots SET status = CASE WHEN sensor_ok THEN 'free' ELSE 'maintenance' END, updated_at = now()
      WHERE id = ${r.spotId} AND status IN ('reserved','occupied')
    `);
    await db.insert(auditEvents).values({
      kind: "admin.complete",
      userId: r.userId,
      lotId: r.lotId,
      message: `Admin a clôturé la réservation ${r.code} — place libérée.`,
    });
    return Response.json({ ok: true, status: "completed" });
  }

  if (action === "cancel") {
    if (r.status !== "pending" && r.status !== "active") {
      return Response.json({ error: "Réservation déjà clôturée" }, { status: 409 });
    }
    await db.update(reservations).set({ status: "cancelled" }).where(eq(reservations.id, r.id));
    await db.execute(sql`
      UPDATE parking_spots SET status = CASE WHEN sensor_ok THEN 'free' ELSE 'maintenance' END, updated_at = now()
      WHERE id = ${r.spotId} AND status IN ('reserved','occupied')
    `);
    await db.insert(auditEvents).values({
      kind: "admin.cancel",
      userId: r.userId,
      lotId: r.lotId,
      message: `Admin a annulé la réservation ${r.code}.`,
    });
    return Response.json({ ok: true, status: "cancelled" });
  }

  return Response.json({ error: "Action inconnue (complete|cancel)" }, { status: 400 });
}
