import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { db } from "@/lib/db";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const { id } = await params;
  const { rowCount } = await db.query(
    "SELECT 1 FROM flowshopper_orders WHERE order_id = $1 AND user_id = $2 LIMIT 1",
    [id, session.userId],
  );
  return NextResponse.json({ confirmed: rowCount === 1 });
}
