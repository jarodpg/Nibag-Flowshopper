import { db } from "@/lib/db";
import { NextResponse } from "next/server";

// GET /api/categories -> liste des catégories du catalogue
export async function GET() {
  const { rows } = await db.query("SELECT DISTINCT category FROM flowshopper_catalog ORDER BY category");
  return NextResponse.json(rows.map((r) => r.category));
}
