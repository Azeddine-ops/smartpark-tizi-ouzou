/**
 * /api/admin/agents — gestion des agents de guichet (un agent par parking).
 * GET  : liste des agents avec leur parking affecté.
 * POST : création d'un agent (nom, email, mot de passe, parking).
 */
import { asc, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db } from "@/db";
import { auditEvents, parkingLots, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      assignedLotId: users.assignedLotId,
      lotName: parkingLots.name,
      createdAt: users.createdAt,
    })
    .from(users)
    .leftJoin(parkingLots, eq(users.assignedLotId, parkingLots.id))
    .where(eq(users.role, "agent"))
    .orderBy(asc(users.id));

  return Response.json({ agents: rows });
}

export async function POST(req: Request) {
  await ensureSeeded();
  const admin = await requireAdmin();
  if (!admin) return Response.json({ error: "Accès réservé aux administrateurs" }, { status: 403 });

  let body: { name?: string; email?: string; password?: string; lotId?: number; phone?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Requête illisible" }, { status: 400 });
  }
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const lotId = Number(body.lotId);

  if (!name || !email || !password || !Number.isFinite(lotId)) {
    return Response.json({ error: "Nom, email, mot de passe et parking sont obligatoires." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Adresse email invalide." }, { status: 400 });
  }
  if (password.length < 6) {
    return Response.json({ error: "Le mot de passe doit contenir au moins 6 caractères." }, { status: 400 });
  }

  const lot = await db.select({ id: parkingLots.id, name: parkingLots.name }).from(parkingLots).where(eq(parkingLots.id, lotId)).limit(1);
  if (!lot[0]) return Response.json({ error: "Parking introuvable" }, { status: 404 });

  const exists = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (exists.length) return Response.json({ error: "Cet email est déjà utilisé." }, { status: 409 });

  const hashed = await bcrypt.hash(password, 10);
  const plate = `AGENT-${lotId}-${Date.now().toString(36).toUpperCase()}`;
  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      password: hashed,
      role: "agent",
      plate,
      phone: body.phone ? String(body.phone) : null,
      trustScore: 100,
      assignedLotId: lotId,
    })
    .returning();

  await db.insert(auditEvents).values({
    kind: "admin.agent_create",
    lotId,
    message: `Admin a créé l'agent ${name} (${email}) pour le ${lot[0].name}.`,
  });

  return Response.json(
    {
      agent: {
        id: created.id,
        name: created.name,
        email: created.email,
        assignedLotId: created.assignedLotId,
        lotName: lot[0].name,
      },
    },
    { status: 201 },
  );
}
