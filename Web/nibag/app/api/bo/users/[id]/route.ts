import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { requireAdmin } from "@/lib/admin";

// liste des colonnes à renvoyer pour un utilisateur
const COLUMNS = "user_id AS id, declared_diets, declared_allergens, favorite_categories, is_admin";

// GET /api/bo/users/<user_id> -> le client
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM flowshopper_users WHERE user_id = $1`, [id]);
  if (!rows[0]) return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
  const purchases = await db.query(
    `SELECT o.order_id, o.order_number, o.order_date, sum(o.quantity)::int AS items,
       sum(o.quantity * c.price_bells)::float8 AS total
     FROM flowshopper_orders o JOIN flowshopper_catalog c ON c.id = o.product_id
     WHERE o.user_id = $1
     GROUP BY o.order_id, o.order_number, o.order_date ORDER BY o.order_date DESC`,
    [id]
  );
  return NextResponse.json({ ...rows[0], purchases: purchases.rows });
}

// PATCH /api/bo/users/<user_id>  { is_admin: true | false }
// Seul is_admin est modifiable
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (typeof body?.is_admin !== "boolean") {
    return NextResponse.json({ error: "is_admin doit être true ou false" }, { status: 400 });
  }

  const session = await getSession();
  if (id === session?.userId && !body.is_admin) {
    return NextResponse.json({ error: "Impossible de retirer vos propres droits admin" }, { status: 400 });
  }

  const { rows } = await db.query(
    `UPDATE flowshopper_users SET is_admin = $2 WHERE user_id = $1 RETURNING ${COLUMNS}`,
    [id, body.is_admin]
  );
  if (!rows[0]) return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 });
  return NextResponse.json(rows[0]);
}
