import { db } from "@/lib/db";
import { listParams, listResponse, requireAdmin, STAFF } from "@/lib/admin";

// GET /api/bo/products?q=baguette&_start=0&_end=10&_sort=stock&_order=asc
export async function GET(req: Request) {
  const denied = await requireAdmin(STAFF);
  if (denied) return denied;

  const { start, limit, sort, order, q } = listParams(req, ["name", "category", "price_bells", "stock"], "ASC");
  const where = "WHERE $1 = '' OR name ILIKE '%' || $1 || '%' OR brand ILIKE '%' || $1 || '%' OR id = $1";

  const [{ rows }, total] = await Promise.all([
    db.query(
      `SELECT id, name, brand, category, subcategory, size, unit, price_bells, stock FROM flowshopper_catalog
       ${where} ORDER BY ${sort} ${order}, id LIMIT $2 OFFSET $3`,
      [q, limit, start]
    ),
    db.query(`SELECT count(*) FROM flowshopper_catalog ${where}`, [q]),
  ]);
  return listResponse(rows, total.rows[0].count);
}
