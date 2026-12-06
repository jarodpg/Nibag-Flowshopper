import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { parsePreferences } from "@/lib/preferences";

// enregistre les préférences déclarées par l'utilisateur pour les modèles d'ia
export async function POST(req: Request) {
  // si pas connecté erreur 401
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  const prefs = parsePreferences(await req.json().catch(() => null));
  if (!prefs) return NextResponse.json({ error: "Préférences invalides" }, { status: 400 });

  // dans la db les valeurs sont séparées par des | (null si rien n'est déclaré)
  const join = (values: string[]) => (values.length ? values.join("|") : null);
  await db.query(
    `UPDATE flowshopper_users
     SET declared_diets = $2, declared_allergens = $3, favorite_categories = $4
     WHERE user_id = $1`,
    [session.userId, join(prefs.diets), join(prefs.allergens), join(prefs.categories)],
  );

  return NextResponse.json({ ok: true });
}
