import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { listParams, listResponse, requireAdmin, STAFF } from "@/lib/admin";

// GET /api/bo/orders?_start=0&_end=10&_sort=order_date&_order=desc

export async function GET(req: Request) {
  const denied = await requireAdmin(STAFF);
  if (denied) return denied;

  const { start, limit, sort, order } = listParams(req, ["order_date", "order_number", "quantity"]);

  try {
    const [{ rows }, total] = await Promise.all([
      db.query(
        `SELECT order_id, user_id, order_number, order_date, product_id, quantity FROM flowshopper_orders
         ORDER BY ${sort} ${order}, order_id, product_id LIMIT $1 OFFSET $2`,
        [limit, start]
      ),
      db.query("SELECT count(*) FROM flowshopper_orders"),
    ]);
    return listResponse(rows, total.rows[0].count);
  } catch (error) {
    console.error("Erreur GET /api/bo/orders :", error);
    return NextResponse.json({ error: "Erreur base de données" }, { status: 500 });
  }
}
