import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// exemple -> GET /api/products?q=baguette&category=Food&page=1&limit=20
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q") ?? "";
  const category = sp.get("category");
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const limit = Math.min(100, Number(sp.get("limit")) || 20);

  const where = `WHERE ($1 = '' OR name ILIKE '%' || $1 || '%') AND ($2::text IS NULL OR category = $2)`;

  const [items, count] = await Promise.all([
    db.query(`SELECT * FROM flowshopper_catalog ${where} ORDER BY name LIMIT $3 OFFSET $4`, [
      q, category, limit, (page - 1) * limit,
    ]),
    db.query(`SELECT count(*)::int AS total FROM flowshopper_catalog ${where}`, [q, category]),
  ]);

  const total = count.rows[0].total;
  return NextResponse.json({ items: items.rows, total, page, pages: Math.ceil(total / limit) });
}
