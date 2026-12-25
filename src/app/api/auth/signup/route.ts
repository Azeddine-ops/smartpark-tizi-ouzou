import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { normalizePlate, validateSignup } from "@/lib/signup-validation";

export const dynamic = "force-dynamic";

/** Code PostgreSQL d'une violation de contrainte d'unicité (23505). */
function isUniqueViolation(e: unknown): boolean {
  const err = e as { code?: string; cause?: { code?: string; constraint?: string } };
  return err?.code === "23505" || err?.cause?.code === "23505";
}

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const { name, email, password, plate, phone } = await req.json();
    if (!name || !email || !password || !plate) {
      return Response.json({ error: "Tous les champs obligatoires doivent être remplis" }, { status: 400 });
    }
    const check = validateSignup({ name: String(name), email: String(email), password: String(password), plate: String(plate), phone: phone ? String(phone) : "" });
    if (!check.ok) {
      return Response.json({ error: check.error }, { status: 400 });
    }
    const cleanName = String(name).trim().replace(/\s+/g, " ");
    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPlate = normalizePlate(String(plate));
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${cleanEmail}`)
      .limit(1);
    if (existing.length > 0) {
      return Response.json({ error: "Cet email est déjà utilisé" }, { status: 409 });
    }
    const plateTaken = await db.select({ id: users.id }).from(users).where(eq(users.plate, cleanPlate)).limit(1);
    if (plateTaken.length > 0) {
      return Response.json({ error: "Cette plaque est déjà utilisée" }, { status: 409 });
    }
    const hashed = await bcrypt.hash(String(password), 10);
    const [user] = await db
      .insert(users)
      .values({
        name: cleanName,
        email: cleanEmail,
        password: hashed,
        plate: cleanPlate,
        phone: phone ? String(phone) : null,
        role: "client",
      })
      .returning();
    await createSession(user.id);
    return Response.json({
      success: true,
      user: { id: user.id, name: user.name, role: user.role },
    });
  } catch (e) {
    if (isUniqueViolation(e)) {
      return Response.json({ error: "Cet email ou cette plaque est déjà utilisé(e)" }, { status: 409 });
    }
    console.error("[auth/signup]", e);
    const msg = e instanceof Error ? e.message : "";
    if (msg.includes("JWT_SECRET")) {
      return Response.json(
        { error: "Configuration serveur incomplète : la variable JWT_SECRET est manquante." },
        { status: 500 },
      );
    }
    return Response.json(
      { error: "Erreur serveur : base de données ou schéma indisponible. Réessayez dans un instant." },
      { status: 500 },
    );
  }
}
