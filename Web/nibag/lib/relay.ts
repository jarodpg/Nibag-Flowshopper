import { db } from "@/lib/db";

const BATCH = 200;
const RETENTION = "13 months";

type Row = { id: number };

async function send(base: string, events: Row[]): Promise<{ status: string; error: string | null }> {
  try {
    const res = await fetch(`${base}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events }),
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) return { status: "sent", error: null };
    if (res.status === 400 || res.status === 422) return { status: "rejected", error: `refusé par le service (HTTP ${res.status})` };
    return { status: "failed", error: `HTTP ${res.status}` };
  } catch {
    return { status: "failed", error: "service de recommandation injoignable" };
  }
}

export async function purgeOldEvents() {
  await db.query("DELETE FROM events WHERE created_at < now() - $1::interval", [RETENTION]);
}

export async function relayEvents() {
  const base = process.env.RECO_API_URL;
  if (!base) return;
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      `SELECT id, user_id, session_id, type, feature, product_id, simulated, created_at FROM events
       WHERE status IN ('pending', 'failed') ORDER BY id LIMIT $1 FOR UPDATE SKIP LOCKED`,
      [BATCH]
    );
    if (rows.length > 0) {
      const { status, error } = await send(base, rows);
      await client.query("UPDATE events SET status = $2, error = $3 WHERE id = ANY($1)", [
        rows.map((row: Row) => row.id),
        status,
        error,
      ]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Envoi des événements au service de recommandation :", error);
  } finally {
    client.release();
  }
}
