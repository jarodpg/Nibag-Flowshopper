import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getBasket } from "@/lib/basket";

// get le panier -> le panier de l'utilisateur connecté
export async function GET() {
  // on lit le cookie de session.
  //    si pas connecté erreur 401
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  // on récupère le panier dans lib/basket.ts et on le renvoie en json
  const basket = await getBasket(session.userId);
  return NextResponse.json(basket);
}
