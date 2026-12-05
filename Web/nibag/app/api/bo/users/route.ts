import { db } from "@/lib/db";
import { listParams, listResponse, requireAdmin } from "@/lib/admin";

// liste des utilisateurs avec recherche
const COLUMNS = "user_id AS id, email, first_name, last_name, declared_diets, declared_allergens, favorite_categories, is_admin";

// GET /api/bo/users?q=louis&_start=0&_end=10&_sort=email&_order=asc
export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { start, limit, sort, order, q } = listParams(req, ["user_id", "email", "last_name", "first_name", "is_admin"], "ASC");
  const where = `WHERE $1 = '' OR user_id = $1 OR email ILIKE '%' || $1 || '%'
    OR first_name ILIKE '%' || $1 || '%' OR last_name ILIKE '%' || $1 || '%'`;

  const [{ rows }, total] = await Promise.all([
    db.query(
      `SELECT ${COLUMNS} FROM flowshopper_users ${where} ORDER BY ${sort} ${order} NULLS LAST, user_id LIMIT $2 OFFSET $3`,
      [q, limit, start]
    ),
    db.query(`SELECT count(*) FROM flowshopper_users ${where}`, [q]),
  ]);
  return listResponse(rows, total.rows[0].count);
}
