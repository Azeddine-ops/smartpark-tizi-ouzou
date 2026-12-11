import { sql } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) {
    return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });
  }

  // 1. Annule toutes les réservations non terminées
  await db.execute(sql`UPDATE reservations SET status = 'cancelled' WHERE status IN ('pending', 'active')`);

  // 2. Vide les paiements et l'historique des réservations terminées simulées
  await db.execute(sql`DELETE FROM payments`);
  await db.execute(sql`DELETE FROM reservations`);

  // 3. Remet toutes les places en état libre et capteur OK
  await db.execute(sql`
    UPDATE parking_spots
    SET status = 'free',
        sensor_ok = true,
        sensor_fault_reason = NULL,
        last_heartbeat = now(),
        updated_at = now()
  `);

  // 4. Remet les scores des comptes démo à une valeur propre (sans toucher aux admins)
  await db.execute(sql`
    UPDATE users
    SET trust_score = CASE
      WHEN role = 'admin' THEN 100
      ELSE 80
    END
  `);

  // 5. Réinitialise les snapshots et la simulation
  await db.execute(sql`DELETE FROM snapshots`);
  await db.execute(sql`DELETE FROM sim_state`);
  await db.execute(sql`
    INSERT INTO snapshots (tick, free, occupied, reserved, maintenance, defective, revenue, created_at)
    SELECT 1, COUNT(*), 0, 0, 0, 0, 0, now() FROM parking_spots
  `);
  await db.execute(sql`INSERT INTO sim_state (tick, rush_mode, last_tick_at) VALUES (1, 'auto', now())`);

  // 6. Journalise
  await db.insert(auditEvents).values({
    kind: 'system.reset',
    userId: admin.id,
    message: `Réinitialisation du système par l'administrateur ${admin.name} : toutes les places sont libres.`
  });

  return Response.json({ ok: true, message: 'Système remis à 310/310 places libres.' });
}
