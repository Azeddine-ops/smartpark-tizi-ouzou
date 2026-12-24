import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const { email, password } = await req.json();
    const cleanEmail = String(email ?? "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      return Response.json({ error: "Email et mot de passe requis" }, { status: 400 });
    }
    // Comparaison insensible à la casse sur l'email.
    const rows = await db
      .select()
      .from(users)
      .where(sql`lower(${users.email}) = ${cleanEmail}`)
      .limit(1);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      return Response.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
    }
    await createSession(user.id);
    return Response.json({
      success: true,
      user: { id: user.id, name: user.name, role: user.role },
    });
  } catch (e) {
    console.error("[auth/login]", e);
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
