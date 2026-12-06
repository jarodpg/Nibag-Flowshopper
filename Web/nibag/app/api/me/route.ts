import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { deleteSession, getSession } from "@/lib/session";
import { collectMyData } from "@/lib/mydata";
import { eraseVillager } from "@/lib/reco";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const data = await collectMyData(session.userId);
  if (!data) return NextResponse.json({ error: "Compte introuvable" }, { status: 404 });
  return NextResponse.json({
    account: data.account,
    consents: data.consents,
    counts: {
      cart: data.cart.length,
      orders: new Set(data.orders.map((o) => o.order_id)).size,
      events: data.events.length,
    },
  });
}

export async function DELETE() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    for (const table of ["events", "consents", "cart_items", "flowshopper_users"]) {
      await client.query(`DELETE FROM ${table} WHERE user_id = $1`, [session.userId]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Effacement du compte :", error);
    return NextResponse.json({ error: "L'effacement a échoué, rien n'a été supprimé" }, { status: 500 });
  } finally {
    client.release();
  }

  const recoErased = await eraseVillager(session.userId);
  await deleteSession();
  return NextResponse.json({ deleted: true, recoErased });
}
