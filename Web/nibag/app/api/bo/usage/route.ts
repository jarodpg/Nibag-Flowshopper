import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin, STAFF } from "@/lib/admin";
import { RECO_FEATURES, STORE_FEATURES } from "@/lib/events";
import { recoStatus } from "@/lib/reco";

export async function GET(req: Request) {
  const denied = await requireAdmin(STAFF);
  if (denied) return denied;

  const real = new URL(req.url).searchParams.get("real") === "true";
  const [flow, reco, store, service] = await Promise.all([
    db.query("SELECT status, count(*)::int AS count FROM events WHERE NOT $1 OR NOT simulated GROUP BY status", [real]),
    db.query(
      `SELECT f AS feature,
         count(*) FILTER (WHERE e.type = 'reco_shown')::int AS shown,
         count(*) FILTER (WHERE e.type = 'reco_clicked')::int AS clicked,
         count(*) FILTER (WHERE e.type = 'reco_added')::int AS added,
         count(*) FILTER (WHERE e.type = 'reco_dismissed')::int AS dismissed
       FROM unnest($1::text[]) AS f
       LEFT JOIN events e ON e.feature = f AND e.type LIKE 'reco_%' AND (NOT $2 OR NOT e.simulated)
       GROUP BY f ORDER BY array_position($1::text[], f)`,
      [RECO_FEATURES, real]
    ),
    db.query(
      `SELECT f AS feature, count(e.id)::int AS uses, count(DISTINCT e.user_id)::int AS villagers
       FROM unnest($1::text[]) AS f
       LEFT JOIN events e ON e.feature = f AND e.type = 'feature_used' AND (NOT $2 OR NOT e.simulated)
       GROUP BY f ORDER BY array_position($1::text[], f)`,
      [STORE_FEATURES, real]
    ),
    recoStatus(),
  ]);

  return NextResponse.json({ service, flow: flow.rows, reco: reco.rows, store: store.rows });
}
