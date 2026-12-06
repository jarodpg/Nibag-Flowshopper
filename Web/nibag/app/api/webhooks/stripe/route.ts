import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { notifyOutOfStock } from "@/lib/reco";

class OutOfStock extends Error {}

async function fulfill(eventId: string, session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id;
  const items = (session.line_items?.data ?? []).map((line) => ({
    id: (line.price?.product as Stripe.Product).metadata.product_id,
    quantity: line.quantity ?? 0,
  }));
  const outOfStock: string[] = [];
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const { rowCount } = await client.query(
      "INSERT INTO stripe_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING",
      [eventId],
    );
    if (rowCount === 1) {
      const { rows } = await client.query(
        "SELECT COALESCE(MAX(order_number), 0) + 1 AS next FROM flowshopper_orders WHERE user_id = $1",
        [userId],
      );
      for (const item of items) {
        const updated = await client.query(
          "UPDATE flowshopper_catalog SET stock = stock - $2 WHERE id = $1 AND stock >= $2 RETURNING stock::int",
          [item.id, item.quantity],
        );
        if (updated.rowCount === 0) throw new OutOfStock();
        if (updated.rows[0].stock === 0) outOfStock.push(item.id);
        await client.query(
          `INSERT INTO flowshopper_orders (order_id, user_id, order_number, order_date, product_id, quantity)
           VALUES ($1, $2, $3, current_date, $4, $5)`,
          [session.id, userId, rows[0].next, item.id, item.quantity],
        );
      }
      await client.query("DELETE FROM cart_items WHERE user_id = $1", [userId]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  await notifyOutOfStock(outOfStock);
}

export async function POST(req: Request) {
  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") ?? "",
      process.env.STRIPE_WEBHOOK_SECRET ?? "",
    );
  } catch {
    return NextResponse.json({ error: "Signature invalide" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" && event.data.object.payment_status === "paid") {
    const session = await stripe.checkout.sessions.retrieve(event.data.object.id, {
      expand: ["line_items.data.price.product"],
    });
    try {
      await fulfill(event.id, session);
    } catch (error) {
      if (!(error instanceof OutOfStock)) throw error;
      await stripe.refunds.create(
        { payment_intent: session.payment_intent as string },
        { idempotencyKey: `refund-${session.id}` },
      );
    }
  }
  return NextResponse.json({ received: true });
}
