import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

// GET /api/auth/me -> l'utilisateur connecté, ou 401
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ user: null }, { status: 401 });

  const { rows } = await db.query(
    `SELECT u.user_id, u.email, u.first_name, u.last_name, u.declared_diets, u.declared_allergens, u.favorite_categories, u.role,
       c.personalization, c.analytics
     FROM flowshopper_users u LEFT JOIN consents c ON c.user_id = u.user_id WHERE u.user_id = $1`,
    [session.userId],
  );
  const user = rows[0];
  if (!user) return NextResponse.json({ user: null }, { status: 401 });

  return NextResponse.json({
    user: { id: user.user_id, email: user.email, firstName: user.first_name, lastName: user.last_name, declaredDiets: user.declared_diets, declaredAllergens: user.declared_allergens, favoriteCategories: user.favorite_categories, isAdmin: user.role !== "villageois", role: user.role, consents: user.personalization === null ? null : { personalization: user.personalization, analytics: user.analytics } },
  });
}
