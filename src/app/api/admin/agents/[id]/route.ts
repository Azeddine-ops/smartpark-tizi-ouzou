/** PATCH / DELETE /api/admin/agents/[id] — réaffecter ou supprimer un agent. */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { auditEvents, parkingLots, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const agentId = Number(id);
  const body = await req.json().catch(() => ({}));
  const lotId = Number((body as { lotId?: number }).lotId);
  if (!Number.isFinite(agentId) || !Number.isFinite(lotId)) {
    return Response.json({ error: "Identifiant ou parking invalide" }, { status: 400 });
  }

  const rows = await db.select().from(users).where(eq(users.id, agentId)).limit(1);
  if (!rows[0] || rows[0].role !== "agent") {
    return Response.json({ error: "Agent introuvable" }, { status: 404 });
  }
  const lot = await db.select({ id: parkingLots.id, name: parkingLots.name }).from(parkingLots).where(eq(parkingLots.id, lotId)).limit(1);
  if (!lot[0]) return Response.json({ error: "Parking introuvable" }, { status: 404 });

  await db.update(users).set({ assignedLotId: lotId }).where(eq(users.id, agentId));
  await db.insert(auditEvents).values({
    kind: "admin.agent_update",
    lotId,
    message: `Admin a réaffecté l'agent ${rows[0].name} au ${lot[0].name}.`,
  });
  return Response.json({ ok: true, agentId, lotId });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const { id } = await ctx.params;
  const agentId = Number(id);
  if (!Number.isFinite(agentId)) return Response.json({ error: "Identifiant invalide" }, { status: 400 });

  const rows = await db.select().from(users).where(eq(users.id, agentId)).limit(1);
  if (!rows[0] || rows[0].role !== "agent") {
    return Response.json({ error: "Agent introuvable" }, { status: 404 });
  }
  await db.delete(users).where(eq(users.id, agentId));
  await db.insert(auditEvents).values({
    kind: "admin.agent_delete",
    message: `Admin a supprimé l'agent ${rows[0].name} (${rows[0].email}).`,
  });
  return Response.json({ ok: true });
}
