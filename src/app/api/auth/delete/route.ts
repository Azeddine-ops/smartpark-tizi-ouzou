import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, users } from "@/db/schema";
import { getCurrentUser, logout } from "@/lib/auth";

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Non connecté" }, { status: 401 });

  await db.execute(sql`
    UPDATE parking_spots SET status = 'free', updated_at = now()
    WHERE id IN (SELECT spot_id FROM reservations WHERE user_id = ${user.id} AND status IN ('pending','active'))
  `);
  await db.execute(sql`UPDATE reservations SET status = 'cancelled' WHERE user_id = ${user.id} AND status IN ('pending','active')`);
  await db.execute(sql`DELETE FROM payments WHERE reservation_id IN (SELECT id FROM reservations WHERE user_id = ${user.id})`);
  await db.execute(sql`DELETE FROM reservations WHERE user_id = ${user.id}`);
  await db.execute(sql`DELETE FROM audit_events WHERE user_id = ${user.id}`);
  await db.delete(users).where(eq(users.id, user.id));

  await db.insert(auditEvents).values({
    kind: "user.self_delete",
    message: `${user.name} a supprimé son propre compte.`,
  });

  await logout();
  return Response.json({ ok: true });
}
