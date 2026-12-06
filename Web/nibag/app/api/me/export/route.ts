import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { collectMyData } from "@/lib/mydata";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const data = await collectMyData(session.userId);
  if (!data) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });
  return new NextResponse(JSON.stringify({ exported_at: new Date().toISOString(), ...data }, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="mes-donnees-nibag.json"',
    },
  });
}
