import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { clampTrust } from "@/lib/reliability";

export const dynamic = "force-dynamic";

/** PATCH : l'admin ajuste le score de confiance (réhabilitation / restriction). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const userId = Number(id);
  if (!Number.isFinite(userId)) return Response.json({ error: "Identifiant invalide" }, { status: 400 });

  let body: { trustScore?: number; delta?: number };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Requête illisible" }, { status: 400 });
  }

  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!rows[0]) return Response.json({ error: "Utilisateur introuvable" }, { status: 404 });
  const u = rows[0];

  let next: number;
  if (body.trustScore !== undefined) next = clampTrust(Math.round(Number(body.trustScore)));
  else if (body.delta !== undefined) next = clampTrust(u.trustScore + Math.round(Number(body.delta)));
  else return Response.json({ error: "Indiquez trustScore ou delta." }, { status: 400 });
  if (!Number.isFinite(next)) return Response.json({ error: "Valeur invalide" }, { status: 400 });

  await db.update(users).set({ trustScore: next }).where(eq(users.id, userId));
  await db.insert(auditEvents).values({
    kind: "admin.trust_update",
    userId,
    message: `Admin a ajusté le score de ${u.name} : ${u.trustScore} → ${next}/100.`,
  });
  return Response.json({ ok: true, userId, trustScore: next });
}

/** DELETE : l'admin supprime un compte client (et ses données). */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const userId = Number(id);

  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!rows[0]) return Response.json({ error: "Utilisateur introuvable" }, { status: 404 });
  if (rows[0].role !== "client") {
    return Response.json({ error: "Suppression réservée aux comptes clients (utilisez l'onglet Agents)." }, { status: 403 });
  }

  // Free all their active spots
  await db.execute(sql`
    UPDATE parking_spots SET status = 'free', updated_at = now()
    WHERE id IN (SELECT spot_id FROM reservations WHERE user_id = ${userId} AND status IN ('pending','active','awaiting_cash'))
  `);
  await db.execute(sql`UPDATE reservations SET status = 'cancelled' WHERE user_id = ${userId} AND status IN ('pending','active','awaiting_cash')`);
  await db.execute(sql`DELETE FROM payments WHERE reservation_id IN (SELECT id FROM reservations WHERE user_id = ${userId})`);
  await db.execute(sql`DELETE FROM reservations WHERE user_id = ${userId}`);
  await db.execute(sql`DELETE FROM audit_events WHERE user_id = ${userId}`);
  await db.delete(users).where(eq(users.id, userId));

  await db.insert(auditEvents).values({
    kind: "admin.delete_user",
    message: `Admin a supprimé le compte de ${rows[0].name} (${rows[0].email}).`,
  });

  return Response.json({ ok: true });
}
