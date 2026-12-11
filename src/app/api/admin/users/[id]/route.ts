import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Admin can delete a client account */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const userId = Number(id);

  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!rows[0]) return Response.json({ error: "Utilisateur introuvable" }, { status: 404 });
  if (rows[0].role === "admin") return Response.json({ error: "Impossible de supprimer un administrateur" }, { status: 403 });

  // Free all their active spots
  await db.execute(sql`
    UPDATE parking_spots SET status = 'free', updated_at = now()
    WHERE id IN (SELECT spot_id FROM reservations WHERE user_id = ${userId} AND status IN ('pending','active'))
  `);
  await db.execute(sql`UPDATE reservations SET status = 'cancelled' WHERE user_id = ${userId} AND status IN ('pending','active')`);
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
