import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/products/<le produit>
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { rows } = await db.query("SELECT * FROM flowshopper_catalog WHERE id = $1", [id]);

  if (!rows[0]) return NextResponse.json({ error: "Produit introuvable" }, { status: 404 });
  return NextResponse.json(rows[0]);
}
