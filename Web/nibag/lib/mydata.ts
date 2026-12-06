import { db } from "@/lib/db";

export async function collectMyData(userId: string) {
  const [account, consents, cart, orders, events] = await Promise.all([
    db.query(
      `SELECT user_id, email, first_name, last_name, declared_diets, declared_allergens, favorite_categories
       FROM flowshopper_users WHERE user_id = $1`,
      [userId]
    ),
    db.query("SELECT personalization, analytics, updated_at FROM consents WHERE user_id = $1", [userId]),
    db.query("SELECT product_id, quantity, added_at FROM cart_items WHERE user_id = $1 ORDER BY added_at", [userId]),
    db.query(
      `SELECT order_id, order_number, order_date, product_id, quantity FROM flowshopper_orders
       WHERE user_id = $1 ORDER BY order_date DESC, order_id`,
      [userId]
    ),
    db.query(
      `SELECT created_at, type, feature, product_id, status FROM events
       WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    ),
  ]);
  if (!account.rows[0]) return null;
  return {
    account: account.rows[0],
    consents: consents.rows[0] ?? null,
    cart: cart.rows,
    orders: orders.rows,
    events: events.rows,
  };
}
