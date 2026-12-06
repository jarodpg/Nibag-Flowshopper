import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";

export const STAFF = ["analyste", "admin"];

// À appeler au début de chaque route /api/bo/* :
//   const denied = await requireAdmin(); if (denied) return denied;
// Renvoie une réponse d'erreur (401 ou 403) si le rôle n'est pas autorisé, sinon null.
// le rôle est relu en base à chaque requête : retirer les droits a un effet immédiat.
export async function requireAdmin(roles: string[] = ["admin"]) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Non connecté" }, { status: 401 });
  }

  const { rows } = await db.query("SELECT role FROM flowshopper_users WHERE user_id = $1", [session.userId]);
  if (!roles.includes(rows[0]?.role)) {
    return NextResponse.json({ error: "Accès interdit" }, { status: 403 });
  }

  return null;
}

// Pagination et tri envoyés par Refine (simple-rest) : ?_start=0&_end=10&_sort=name&_order=asc
// Le nom de colonne ne peut pas passer en paramètre $1 : on n'accepte que ceux de la liste "sortable".
// Sans tri demandé : première colonne de "sortable", dans l'ordre defaultOrder.
export function listParams(req: Request, sortable: string[], defaultOrder: "ASC" | "DESC" = "DESC") {
  const params = new URL(req.url).searchParams;
  const start = Math.max(0, Number(params.get("_start")) || 0);
  const limit = Math.min(100, Math.max(1, (Number(params.get("_end")) || 10) - start)); // 100 lignes max
  const sort = sortable.includes(params.get("_sort") ?? "") ? params.get("_sort") : sortable[0];
  const order = { asc: "ASC", desc: "DESC" }[params.get("_order") ?? ""] ?? defaultOrder;
  const q = params.get("q") ?? ""; // recherche texte
  return { start, limit, sort, order, q };
}

// Réponse d'une liste : les lignes + le total pour la pagination de Refine
export function listResponse(rows: unknown[], total: number | string) {
  return NextResponse.json(rows, {
    headers: { "X-Total-Count": String(total), "Access-Control-Expose-Headers": "X-Total-Count" },
  });
}
