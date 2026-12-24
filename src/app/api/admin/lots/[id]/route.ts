/** PATCH /api/admin/lots/[id] — l'admin règle le tarif et les horaires d'un parking. */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, parkingLots } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const lotId = Number(id);
  if (!Number.isFinite(lotId)) return Response.json({ error: "Identifiant invalide" }, { status: 400 });

  let body: { hourlyRate?: number; openHour?: number; closeHour?: number };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Requête illisible" }, { status: 400 });
  }

  const rows = await db.select().from(parkingLots).where(eq(parkingLots.id, lotId)).limit(1);
  if (!rows[0]) return Response.json({ error: "Parking introuvable" }, { status: 404 });
  const lot = rows[0];

  const hourlyRate = body.hourlyRate !== undefined ? Number(body.hourlyRate) : lot.hourlyRate;
  const openHour = body.openHour !== undefined ? Math.round(Number(body.openHour)) : lot.openHour;
  const closeHour = body.closeHour !== undefined ? Math.round(Number(body.closeHour)) : lot.closeHour;

  if (!Number.isFinite(hourlyRate) || hourlyRate < 5 || hourlyRate > 500) {
    return Response.json({ error: "Tarif horaire invalide (5 à 500 DA)." }, { status: 400 });
  }
  if (!Number.isFinite(openHour) || !Number.isFinite(closeHour) || openHour < 0 || closeHour > 24 || openHour >= closeHour) {
    return Response.json({ error: "Horaires invalides (ouverture < fermeture, entre 0 et 24)." }, { status: 400 });
  }

  await db
    .update(parkingLots)
    .set({ hourlyRate: Math.round(hourlyRate), openHour, closeHour })
    .where(eq(parkingLots.id, lotId));
  await db.insert(auditEvents).values({
    kind: "admin.lot_update",
    lotId,
    message: `Admin a mis à jour ${lot.name} : ${Math.round(hourlyRate)} DA/h, ${openHour}h–${closeHour}h.`,
  });

  return Response.json({
    ok: true,
    lot: { id: lotId, hourlyRate: Math.round(hourlyRate), openHour, closeHour },
  });
}
