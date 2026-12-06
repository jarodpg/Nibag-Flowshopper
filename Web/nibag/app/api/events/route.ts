import { after, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { purgeOldEvents, relayEvents } from "@/lib/relay";
import { contractError, requiredConsent, type Consent, type IncomingEvent } from "@/lib/events";

const MAX_BATCH = 100;

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const events: IncomingEvent[] = Array.isArray(body?.events) ? body.events.slice(0, MAX_BATCH) : [];
  if (typeof body?.session_id !== "string" || events.length === 0) {
    return NextResponse.json({ error: "session_id et events sont obligatoires" }, { status: 400 });
  }

  const session = await getSession();
  if (!session) return NextResponse.json({ stored: 0, skipped: events.length });

  const { rows } = await db.query("SELECT personalization, analytics FROM consents WHERE user_id = $1", [session.userId]);
  const consent: Consent = rows[0] ?? { personalization: false, analytics: false };

  const allowed = events.filter((event) => {
    const needed = requiredConsent(event.type);
    return needed === null || consent[needed];
  });
  const records = allowed.map((event) => {
    const error = contractError(event);
    return {
      type: String(event.type),
      feature: typeof event.feature === "string" ? event.feature : null,
      product_id: typeof event.product_id === "string" ? event.product_id : null,
      status: error ? "rejected" : "pending",
      error,
    };
  });

  if (records.length > 0) {
    await db.query(
      `INSERT INTO events (user_id, session_id, simulated, type, feature, product_id, status, error)
       SELECT $1, $2, $3, e.type, e.feature, e.product_id, e.status, e.error
       FROM jsonb_to_recordset($4) AS e(type text, feature text, product_id text, status text, error text)`,
      [session.userId, body.session_id, body.simulated === true, JSON.stringify(records)]
    );
    after(async () => {
      await purgeOldEvents();
      await relayEvents();
    });
  }
  return NextResponse.json({ stored: records.length, skipped: events.length - records.length });
}
