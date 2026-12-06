import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, STAFF } from "@/lib/admin";

// En dessous de ce stock, le produit apparaît dans les alertes
const LOW_STOCK = 10;

// Lignes de commande avec le prix du produit (pour le chiffre d'affaires)
const SALES = "flowshopper_orders o JOIN flowshopper_catalog c ON c.id = o.product_id";

// GET /api/bo/stats -> tous les KPI du tableau de bord
export async function GET() {
  const denied = await requireAdmin(STAFF);
  if (denied) return denied;

  const [totals, customers, byMonth, topProducts, lowStock, worstProducts] = await Promise.all([
    db.query(
      `SELECT count(DISTINCT o.order_id)::int AS orders, coalesce(sum(o.quantity * c.price_bells), 0)::float8 AS revenue
       FROM ${SALES}`
    ),
    db.query("SELECT count(*)::int AS customers FROM flowshopper_users"),
    db.query(
      `SELECT to_char(o.order_date, 'YYYY-MM') AS month, count(DISTINCT o.order_id)::int AS orders,
         sum(o.quantity * c.price_bells)::float8 AS revenue
       FROM ${SALES} GROUP BY 1 ORDER BY 1`
    ),
    db.query(
      `SELECT c.id, c.name, sum(o.quantity)::int AS sold
       FROM ${SALES} GROUP BY c.id, c.name ORDER BY sold DESC LIMIT 10`
    ),
    db.query(
      "SELECT id, name, category, stock FROM flowshopper_catalog WHERE stock < $1 ORDER BY stock, name",
      [LOW_STOCK]
    ),
    db.query(
      `SELECT c.id, c.name, coalesce(sum(o.quantity), 0)::int AS sold
       FROM flowshopper_catalog c LEFT JOIN flowshopper_orders o ON o.product_id = c.id
       GROUP BY c.id, c.name ORDER BY sold, c.name LIMIT 10`
    ),
  ]);

  return NextResponse.json({
    orders: totals.rows[0].orders,
    revenue: totals.rows[0].revenue, // en clochettes
    customers: customers.rows[0].customers,
    byMonth: byMonth.rows,
    topProducts: topProducts.rows,
    worstProducts: worstProducts.rows,
    lowStock: lowStock.rows,
    lowStockThreshold: LOW_STOCK,
  });
}
