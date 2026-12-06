import { db } from "@/lib/db";
import { listParams, listResponse, requireAdmin, STAFF } from "@/lib/admin";

const STATUSES = ["pending", "sent", "rejected", "failed"];

export async function GET(req: Request) {
  const denied = await requireAdmin(STAFF);
  if (denied) return denied;

  const { start, limit, order } = listParams(req, ["created_at"]);
  const params = new URL(req.url).searchParams;
  const status = STATUSES.includes(params.get("status") ?? "") ? params.get("status") : "";
  const real = params.get("real") === "true";
  const where = "WHERE ($1 = '' OR status = $1) AND (NOT $2 OR NOT simulated)";

  const [{ rows }, total] = await Promise.all([
    db.query(
      `SELECT id, created_at, user_id, session_id, type, feature, product_id, simulated, status, error
       FROM events ${where} ORDER BY created_at ${order}, id LIMIT $3 OFFSET $4`,
      [status, real, limit, start]
    ),
    db.query(`SELECT count(*) FROM events ${where}`, [status, real]),
  ]);
  return listResponse(rows, total.rows[0].count);
}
