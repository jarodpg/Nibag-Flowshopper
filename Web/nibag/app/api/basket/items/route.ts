import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { getBasket } from "@/lib/basket";

// post un article -> ajoute l'article au panier ou augmente sa quantité
export async function POST(req: Request) {
  // on lit le cookie de session.
  //    si pas connecté erreur 401
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  // on lit le produit et la quantité envoyés par le navigateur1 par défaut 
  const { productId, quantity = 1 } = await req.json().catch(() => ({} )  );

  // la quantité doit être un nombre entier d'au moins 1, sinon erreur 400
  if (!Number.isInteger(quantity) || quantity < 1) {
    return NextResponse.json({ error: "Quantité invalide" }, { status: 400 });
  }

  // on cherche le produit et son stock, s'il existe pas erreur 404
  const product = await db.query(
    "SELECT stock::int AS stock FROM flowshopper_catalog WHERE id = $1",
    [productId],
  );
  if (product.rows.length === 0) {
    return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  }
  const stock = product.rows[0].stock;

  // on regarde combien il en a déjà dans son panier
  const inCart = await db.query(
    'SELECT quantity FROM cart_items WHERE user_id = $1 AND product_id = $2',
    [session.userId, productId],
  );
  let alreadyInCart;
  if (inCart.rows.length > 0) {
    alreadyInCart = inCart.rows[0].quantity;
  } else {
    alreadyInCart = 0;
  }

  // si pas assez de stock erreur 409
  if (alreadyInCart + quantity > stock) {
    return NextResponse.json({ error: "Stock insuffisant", stock }, { status: 409 });
  }

  // on ajoute l'article au panier
  //    s'il y est déjà, on augmente juste sa quantité
  await db.query(
    `INSERT INTO cart_items (user_id, product_id, quantity)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, product_id)
     DO UPDATE SET quantity   = cart_items.quantity + EXCLUDED.quantity,
                   updated_at = now()`,
    [session.userId, productId, quantity],
  );

  // on renvoie le panier à jour en json
  const basket = await getBasket(session.userId);
  return NextResponse.json(basket);
}
