import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

// enregistre les préférences de l'utilisateur pour les modèles d'ia
export async function POST(req: Request) {
  // si pas connecté erreur 401
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  const { diets, allergens, categories } = await req.json();

  // dans la db les valeurs sont séparées par des | donc on ajt
  await db.query(
    `UPDATE flowshopper_users
     SET declared_diets = $2, declared_allergens = $3, favorite_categories = $4
     WHERE user_id = $1`,
    [session.userId, diets.join("|"), allergens.join("|"), categories.join("|")],
  );

  return NextResponse.json({ ok: true });
}
