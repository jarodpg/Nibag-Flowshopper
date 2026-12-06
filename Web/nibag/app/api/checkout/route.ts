import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getBasket } from "@/lib/basket";
import { getStripe } from "@/lib/stripe";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const basket = await getBasket(session.userId);
  if (basket.items.length === 0) return NextResponse.json({ error: "Panier vide" }, { status: 400 });
  if (basket.items.some((item) => item.quantity > item.stock)) {
    return NextResponse.json({ error: "Stock insuffisant pour un article du panier" }, { status: 409 });
  }

  const origin = new URL(req.url).origin;
  try {
    const checkout = await getStripe().checkout.sessions.create({
      mode: "payment",
      client_reference_id: session.userId,
      line_items: basket.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: "eur",
          unit_amount: item.price,
          product_data: { name: item.name, metadata: { product_id: item.id } },
        },
      })),
      success_url: `${origin}/commande/{CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/panier`,
    });
    return NextResponse.json({ url: checkout.url });
  } catch (error) {
    console.error("Erreur Stripe :", error);
    return NextResponse.json({ error: "Le paiement est indisponible, réessayez plus tard" }, { status: 502 });
  }
}
