import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";

/**
 * Téléchargement direct de l'image d'accueil brute.
 * Force le navigateur à télécharger le fichier au lieu de l'ouvrir.
 */
export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "public", "images", "hero.jpg");
    const file = await readFile(filePath);
    return new Response(file, {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Disposition": 'attachment; filename="smartpark-hero.jpg"',
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "Image introuvable" }, { status: 404 });
  }
}
