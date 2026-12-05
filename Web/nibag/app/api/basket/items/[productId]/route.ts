import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getBasket } from "@/lib/basket";

//attends les paramètres de l'URL, puis prends productId
type Params = { params: Promise<{ productId: string }> };

// modif un article -> change la quantité d'un article du panier
export async function PATCH(req: Request, { params }: Params) {
  // on lit le cookie de session.
  //    si pas connecté erreur 401
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  // on lit le produit dans l'url et la nouvelle quantité envoyée par le navigateur
  const { productId } = await params;
  const { quantity } = await req.json().catch(() => ({}));

  // la quantité doit être un nombre entier d'au moins 1, sinon erreur 400
  if (!Number.isInteger(quantity) || quantity < 1) {
    return NextResponse.json({ error: "Quantité invalide" }, { status: 400 });
  }

  // on cherche le stock du produit, s'il existe pas erreur 404
  const product = await db.query(
    "SELECT stock::int AS stock FROM flowshopper_catalog WHERE id = $1",
    [productId],
  );
  if (product.rows.length === 0) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }
  const stock = product.rows[0].stock;

  // si pas assez de stock erreur 409
  if (quantity > stock) {
    return NextResponse.json({ error: "Stock insuffisant", stock }, { status: 409 });
  }

  // on remplace la quantité dans le panier
  const result = await db.query(
    "UPDATE cart_items SET quantity = $3, updated_at = now() WHERE user_id = $1 AND product_id = $2",
    [session.userId, productId, quantity],
  );

  // aucune ligne modifiée = l'article n'était pas dans le panier, erreur 404
  if (result.rowCount === 0) {
    return NextResponse.json({ error: "Article pas dans le panier" }, { status: 404 });
  }

  // on renvoie le panier à jour en json
  const basket = await getBasket(session.userId);
  return NextResponse.json(basket);
}




// delete un article -> enlève l'article du panier
export async function DELETE(_req: Request, { params }: Params) {
  // on lit le cookie de session.
  //    si pas connecté erreur 401
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  // on lit le produit dans l'url
  const { productId } = await params;

  // on supprime l'article du panier
  await db.query(
    "DELETE FROM cart_items WHERE user_id = $1 AND product_id = $2",
    [session.userId, productId],
  );

  // on renvoie le panier à jour en json
  const basket = await getBasket(session.userId);
  return NextResponse.json(basket);
}
