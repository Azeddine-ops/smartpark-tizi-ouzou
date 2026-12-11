import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";

export async function POST(req: Request) {
  try {
    await ensureSeeded();
    const { email, password } = await req.json();
    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return Response.json({ error: "Email ou mot de passe incorrect" }, { status: 401 });
    }
    await createSession(user.id);
    return Response.json({
      success: true,
      user: { id: user.id, name: user.name, role: user.role },
    });
  } catch {
    return Response.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
