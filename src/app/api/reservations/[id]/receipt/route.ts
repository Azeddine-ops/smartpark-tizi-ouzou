/**
 * GET /api/reservations/[id]/receipt — reçu officiel d'une réservation payée.
 * Accessible au propriétaire, à un administrateur et à l'agent du parking.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { reservations } from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { getCurrentUser } from "@/lib/auth";
import { buildReceipt } from "@/lib/cashier";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const resId = Number(id);
  if (!Number.isFinite(resId)) {
    return Response.json({ error: "Identifiant invalide" }, { status: 400 });
  }

  const rows = await db
    .select({ userId: reservations.userId, lotId: reservations.lotId, status: reservations.status })
    .from(reservations)
    .where(eq(reservations.id, resId))
    .limit(1);
  const r = rows[0];
  if (!r) return Response.json({ error: "Réservation introuvable" }, { status: 404 });

  const allowed =
    user.role === "admin" ||
    r.userId === user.id ||
    (user.role === "agent" && user.assignedLotId === r.lotId);
  if (!allowed) return Response.json({ error: "Accès refusé" }, { status: 403 });

  if (r.status !== "completed") {
    return Response.json({ error: "Le reçu n'est disponible qu'après paiement confirmé." }, { status: 409 });
  }

  const receipt = await buildReceipt(resId);
  if (!receipt) return Response.json({ error: "Paiement introuvable" }, { status: 404 });
  return Response.json({ receipt });
}
