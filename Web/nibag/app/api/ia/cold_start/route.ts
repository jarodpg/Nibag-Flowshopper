import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

const RECO_API_URL = process.env.RECO_API_URL;

// eslint-disable-next-line complexity -- 4 cas à traiter : visiteur, villageois avec historique, nouveau villageois, IA indisponible
export async function GET() {
    // on recupere le user connecte
    const session = await getSession();
    if (!session) return NextResponse.json({ items: [] });   // si il est pas co alors pas de recommendation

    // on verifie qu'il a pas de commande si c'est el ca son affiche sinon on renvoie rien
    const { rows: commandes } = await db.query(
        "SELECT 1 FROM flowshopper_orders WHERE user_id = $1 LIMIT 1",
        [session.userId],
    );
    if (commandes.length > 0) return NextResponse.json({ items: [] });


    // on prend ses allergies
    const { rows } = await db.query( "SELECT declared_allergens, declared_diets, favorite_categories FROM flowshopper_users WHERE user_id = $1",
        [session.userId],
        );
    const allergens = rows[0]?.declared_allergens ?? ""; 
    const diets = rows[0]?.declared_diets ?? ""; 
    const categories = rows[0]?.favorite_categories ?? "";  

    // on appelle l'api de l'ia
    try {
        const res = await fetch(
            `${RECO_API_URL}/recommendations/coldStart?diets=${encodeURIComponent(diets)}&allergens=${encodeURIComponent(allergens)}&categories=${encodeURIComponent(categories)}`,
            { signal: AbortSignal.timeout(2000), cache: "no-store" },
        );
    if (!res.ok) return NextResponse.json({ items: [] });
        return NextResponse.json(await res.json());
    } catch {
        return NextResponse.json({ items: [] });          
    }
}