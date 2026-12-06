import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { TYPES_BY_CONSENT, type Consent } from "@/lib/events";
import { eraseVillager } from "@/lib/reco";

export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Non connecté" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (typeof body?.personalization !== "boolean" || typeof body?.analytics !== "boolean") {
    return NextResponse.json({ error: "personalization et analytics doivent être true ou false" }, { status: 400 });
  }
  const next: Consent = { personalization: body.personalization, analytics: body.analytics };

  const { rows } = await db.query("SELECT personalization, analytics FROM consents WHERE user_id = $1", [session.userId]);
  const previous: Consent = rows[0] ?? { personalization: false, analytics: false };
  const withdrawn = (Object.keys(TYPES_BY_CONSENT) as (keyof Consent)[]).filter((key) => previous[key] && !next[key]);

  await db.query(
    `INSERT INTO consents (user_id, personalization, analytics) VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO UPDATE SET personalization = $2, analytics = $3, updated_at = now()`,
    [session.userId, next.personalization, next.analytics]
  );
  if (withdrawn.length > 0) {
    await db.query("DELETE FROM events WHERE user_id = $1 AND type = ANY($2)", [
      session.userId,
      withdrawn.flatMap((key) => TYPES_BY_CONSENT[key]),
    ]);
  }
  const recoErased = withdrawn.includes("personalization") ? await eraseVillager(session.userId) : null;

  return NextResponse.json({ ...next, recoErased });
}
