import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

const RECO_API_URL = process.env.RECO_API_URL;

export async function GET(request: NextRequest) {
    const productId = request.nextUrl.searchParams.get("product_id");
    if (!productId) return NextResponse.json({ items: [] });


    // on recupere le user connecte
    let allergens = "";
    const session = await getSession();
    if (session) {
        const { rows } = await db.query("SELECT declared_allergens FROM flowshopper_users WHERE user_id = $1",
        [session.userId],
        );
        allergens = rows[0]?.declared_allergens ?? "";
    }

    // on appelle l'api de l'ia
    try {
        const res = await fetch(
          `${RECO_API_URL}/recommendations/similar/${encodeURIComponent(productId)}?allergens=${encodeURIComponent(allergens)}`,
          { signal: AbortSignal.timeout(2000), cache: "no-store" },
        );
        if (!res.ok) return NextResponse.json({ items: [] });
        return NextResponse.json(await res.json());
    } catch {
        return NextResponse.json({ items: [] });
    }
}