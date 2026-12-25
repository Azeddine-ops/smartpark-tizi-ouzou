import { SignJWT, jwtVerify } from "jose";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

const COOKIE_NAME = "sp_session";

/**
 * Secret de signature des sessions.
 * - JWT_SECRET est utilisé s'il est défini (recommandé en production).
 * - Sinon, un secret stable est dérivé de DATABASE_URL : la connexion
 *   fonctionne sur Vercel sans variable supplémentaire.
 * - En développement sans DATABASE_URL, un secret local est utilisé.
 */
function getSecret(): Uint8Array {
  const raw = process.env.JWT_SECRET;
  if (raw) return new TextEncoder().encode(raw);
  const dbUrl = process.env.DATABASE_URL;
  if (dbUrl) {
    return new Uint8Array(createHash("sha256").update(`smartpark-session:${dbUrl}`).digest());
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET is required in production");
  }
  return new TextEncoder().encode("dev-only-smartpark-secret-change-me");
}

export interface SessionPayload {
  userId: number;
}

export async function encrypt(payload: SessionPayload) {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getSecret());
}

export async function decrypt(input: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(input, getSecret(), { algorithms: ["HS256"] });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function createSession(userId: number) {
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const session = await encrypt({ userId });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, session, {
    expires,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", { expires: new Date(0), path: "/" });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const session = cookieStore.get(COOKIE_NAME)?.value;
  if (!session) return null;
  return await decrypt(session);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;
  const rows = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  return rows[0] || null;
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export async function requireAgent() {
  const user = await getCurrentUser();
  if (!user || user.role !== "agent") return null;
  return user;
}
