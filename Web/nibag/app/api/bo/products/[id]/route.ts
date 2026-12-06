import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, STAFF } from "@/lib/admin";

// GET /api/bo/products/<id> -> le produit
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(STAFF);
  if (denied) return denied;

  const { id } = await params;
  const { rows } = await db.query("SELECT * FROM flowshopper_catalog WHERE id = $1", [id]);
  if (!rows[0]) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  return NextResponse.json(rows[0]);
}

const isCount = (v: unknown) => Number.isInteger(v) && (v as number) >= 0;

// PATCH /api/bo/products/<id>  { price_bells?, stock?, description? }
// modiifcation d'un produit (prix, stock, description)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }

  const { price_bells = null, stock = null, description = null } = body;
  if (price_bells !== null && !isCount(price_bells)) {
    return NextResponse.json({ error: "price_bells doit être un entier ≥ 0" }, { status: 400 });
  }
  if (stock !== null && !isCount(stock)) {
    return NextResponse.json({ error: "stock doit être un entier ≥ 0" }, { status: 400 });
  }
  if (description !== null && (typeof description !== "string" || description.length > 5000)) {
    return NextResponse.json({ error: "description invalide (5000 caractères max)" }, { status: 400 });
  }

  // COALESCE : un champ absent (null) garde sa valeur actuelle
  const { rows } = await db.query(
    `UPDATE flowshopper_catalog SET
       price_bells = COALESCE($2, price_bells),
       stock = COALESCE($3, stock),
       description = COALESCE($4, description)
     WHERE id = $1 RETURNING *`,
    [id, price_bells, stock, description]
  );
  if (!rows[0]) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  return NextResponse.json(rows[0]);
}
