import { getCurrentUser } from "@/lib/auth";
import { ensureSeeded } from "@/db/seed";
import { MIN_TRUST_SCORE } from "@/lib/reliability";

export const dynamic = "force-dynamic";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return Response.json({ user: null });
  return Response.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      plate: user.plate,
      phone: user.phone,
      trustScore: user.trustScore,
      assignedLotId: user.assignedLotId,
      // Un compte sous le seuil de confiance ne peut plus créer de réservation.
      restricted: user.trustScore < MIN_TRUST_SCORE,
      minTrustScore: MIN_TRUST_SCORE,
    },
  });
}
