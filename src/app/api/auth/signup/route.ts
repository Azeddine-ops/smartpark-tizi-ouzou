import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const { name, email, password, plate, phone } = await req.json();
    if (!name || !email || !password || !plate) {
      return Response.json({ error: "Tous les champs obligatoires doivent être remplis" }, { status: 400 });
    }
    if (password.length < 6) {
      return Response.json({ error: "Le mot de passe doit contenir au moins 6 caractères" }, { status: 400 });
    }
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return Response.json({ error: "Cet email est déjà utilisé" }, { status: 409 });
    }
    const hashed = await bcrypt.hash(password, 10);
    const [user] = await db
      .insert(users)
      .values({ name, email, password: hashed, plate, phone: phone || null, role: "client" })
      .returning();
    await createSession(user.id);
    return Response.json({
      success: true,
      user: { id: user.id, name: user.name, role: user.role },
    });
  } catch {
    return Response.json({ error: "Erreur serveur (email ou plaque déjà utilisés ?)" }, { status: 500 });
  }
}
