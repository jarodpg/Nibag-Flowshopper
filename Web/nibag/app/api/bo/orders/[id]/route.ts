import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, STAFF } from "@/lib/admin";

// GET /api/bo/orders/<order_id> -> info sur une commande avec tous les produits
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(STAFF);
  if (denied) return denied;

  const { id } = await params;
  const { rows } = await db.query(
    `SELECT o.order_id, o.user_id, o.order_number, o.order_date, o.product_id, o.quantity, c.name, c.price_bells
     FROM flowshopper_orders o LEFT JOIN flowshopper_catalog c ON c.id = o.product_id
     WHERE o.order_id = $1 ORDER BY c.name`,
    [id]
  );
  if (!rows[0]) return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });

  const { order_id, user_id, order_number, order_date } = rows[0];
  const items = rows.map(({ product_id, name, quantity, price_bells }) => ({ product_id, name, quantity, price_bells }));
  const total = items.reduce((sum, i) => sum + i.quantity * (i.price_bells ?? 0), 0);
  return NextResponse.json({ id: order_id, order_id, user_id, order_number, order_date, total, items });
}
