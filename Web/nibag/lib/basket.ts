import { db } from "@/lib/db";

// lit le panier d'un utilisateur : articles + nombre d'articles + prix total.
// cest utilisé par toutes les routes /api/basket pour renvoyer le panier à jour.
export async function getBasket(userId: string) {
  // on va récupérer les produits du panier de l'utilisateur ainsi que leurs infos
  const { rows } = await db.query(
    `SELECT c.id,
            c.name,
            c.brand,
            c.price_bells::int AS price,
            c.stock::int       AS stock,
            ci.quantity
     FROM cart_items ci
     JOIN flowshopper_catalog c ON c.id = ci.product_id
     WHERE ci.user_id = $1
     ORDER BY ci.added_at`,
    [userId],
  );

  // calcule le nombre d'articles et le prix total
  let count = 0;
  let total = 0;
  for (const item of rows) {
    count += item.quantity;
    total += item.price * item.quantity;
  }

  return { items: rows, count, total };
}
