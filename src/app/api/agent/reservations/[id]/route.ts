/**
 * PATCH /api/agent/reservations/[id] — actions du guichet.
 *
 *  - action "confirm_cash" : l'agent du parking encaisse les espèces et
 *    confirme le paiement ; reçu généré, place libérée.
 *
 * Le client ne peut pas appeler cette route utilement : elle exige le rôle
 * « agent » ET l'affectation au parking de la réservation.
 */
import { requireAgent } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { confirmCashPayment } from "@/lib/cashier";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await ensureSeeded();
  const agent = await requireAgent();
  if (!agent) {
    return Response.json({ error: "Accès réservé aux agents de guichet" }, { status: 403 });
  }

  const { id } = await ctx.params;
  const resId = Number(id);
  if (!Number.isFinite(resId)) {
    return Response.json({ error: "Identifiant invalide" }, { status: 400 });
  }

  let body: { action?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Requête illisible" }, { status: 400 });
  }

  if (body.action !== "confirm_cash") {
    return Response.json({ error: "Action inconnue (confirm_cash)" }, { status: 400 });
  }

  const result = await confirmCashPayment(resId, {
    id: agent.id,
    name: agent.name,
    role: agent.role,
    assignedLotId: agent.assignedLotId,
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true, status: "completed", receipt: result.receipt });
}
