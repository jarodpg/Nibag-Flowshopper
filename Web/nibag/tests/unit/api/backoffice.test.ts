import { beforeEach, describe, expect, it, vi } from "vitest";
import { asAdmin, dbMock, params, request, result, sessionMock } from "../helpers";

vi.mock("@/lib/db", () => ({ db: dbMock }));
vi.mock("@/lib/session", () => sessionMock);

const orders = await import("@/app/api/bo/orders/route");
const order = await import("@/app/api/bo/orders/[id]/route");
const products = await import("@/app/api/bo/products/route");
const product = await import("@/app/api/bo/products/[id]/route");
const users = await import("@/app/api/bo/users/route");
const user = await import("@/app/api/bo/users/[id]/route");
const stats = await import("@/app/api/bo/stats/route");

// Requête PATCH avec un corps JSON (ou texte brut invalide)
const patch = (body: unknown) =>
  new Request("http://localhost/x", { method: "PATCH", body: typeof body === "string" ? body : JSON.stringify(body) });

beforeEach(() => vi.resetAllMocks());

describe("toutes les routes /api/bo refusent un non-admin", () => {
  const calls: [string, () => Promise<Response>][] = [
    ["orders", () => orders.GET(request("/x"))],
    ["orders/[id]", () => order.GET(request("/x"), params("O-1"))],
    ["products", () => products.GET(request("/x"))],
    ["products/[id] GET", () => product.GET(request("/x"), params("FS-0001"))],
    ["products/[id] PATCH", () => product.PATCH(patch({ stock: 1 }), params("FS-0001"))],
    ["users", () => users.GET(request("/x"))],
    ["users/[id] GET", () => user.GET(request("/x"), params("V-0001"))],
    ["users/[id] PATCH", () => user.PATCH(patch({ role: "admin" }), params("V-0001"))],
    ["stats", () => stats.GET()],
  ];

  it.each(calls)("%s : 401 sans session", async (_, call) => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await call()).status).toBe(401);
    expect(dbMock.query).not.toHaveBeenCalled();
  });

  it.each(calls)("%s : 403 pour un villageois", async (_, call) => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0001" });
    dbMock.query.mockResolvedValue(result([{ role: "villageois" }]));
    expect((await call()).status).toBe(403);
    expect(dbMock.query).toHaveBeenCalledTimes(1); // seulement la vérification admin
  });
});

describe("listes paginées", () => {
  it("orders : tri autorisé + total", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([{ order_id: "O-1" }])).mockResolvedValueOnce(result([{ count: 421220 }]));
    const res = await orders.GET(request("/x?_start=10&_end=20&_sort=quantity&_order=asc"));
    expect(res.headers.get("X-Total-Count")).toBe("421220");
    expect(dbMock.query.mock.calls[1][0]).toContain("ORDER BY quantity ASC");
    expect(dbMock.query.mock.calls[1][1]).toEqual([10, 10]);
  });

  it("orders : 500 si la base ne répond pas", async () => {
    asAdmin();
    dbMock.query.mockRejectedValue(new Error("base arrêtée"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await orders.GET(request("/x"))).status).toBe(500);
  });

  it("products : recherche ?q= et tri A→Z par défaut", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([{ count: 2 }]));
    await products.GET(request("/x?q=baguette"));
    expect(dbMock.query.mock.calls[1][0]).toContain("ORDER BY name ASC");
    expect(dbMock.query.mock.calls[1][1][0]).toBe("baguette");
  });

  it("users : pseudonymisés, ni mot de passe ni email ni nom", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([{ count: 0 }]));
    await users.GET(request("/x"));
    expect(dbMock.query.mock.calls[1][0]).not.toContain("password_hash");
    expect(dbMock.query.mock.calls[1][0]).not.toMatch(/email|first_name|last_name/);
    expect(dbMock.query.mock.calls[1][0]).toContain("NULLS LAST");
  });
});

describe("GET /api/bo/orders/[id]", () => {
  it("regroupe les lignes et calcule le total", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(
      result([
        { order_id: "O-1", user_id: "V-1", order_number: 3, order_date: "2026-01-01", product_id: "A", name: "Pain", quantity: 2, price_bells: 100 },
        { order_id: "O-1", user_id: "V-1", order_number: 3, order_date: "2026-01-01", product_id: "B", name: "Lait", quantity: 1, price_bells: 50 },
      ]),
    );
    const body = await (await order.GET(request("/x"), params("O-1"))).json();
    expect(body).toMatchObject({ id: "O-1", user_id: "V-1", total: 250 });
    expect(body.items).toHaveLength(2);
  });

  it("404 pour une commande inconnue", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([]));
    expect((await order.GET(request("/x"), params("O-0"))).status).toBe(404);
  });
});

describe("PATCH /api/bo/products/[id]", () => {
  it.each([
    [{ stock: -3 }, "stock"],
    [{ stock: 1.5 }, "stock"],
    [{ price_bells: "abc" }, "price_bells"],
    [{ description: 42 }, "description"],
    [{ description: "x".repeat(5001) }, "description"],
  ])("400 pour %j", async (body, field) => {
    asAdmin();
    const res = await product.PATCH(patch(body), params("FS-0001"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain(field);
  });

  it("400 pour un JSON invalide", async () => {
    asAdmin();
    expect((await product.PATCH(patch("pas du json"), params("FS-0001"))).status).toBe(400);
  });

  it("ne modifie que prix, stock et description (les autres champs sont ignorés)", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([{ id: "FS-0001", stock: 5 }]));
    const res = await product.PATCH(patch({ stock: 5, name: "Piraté", category: "X" }), params("FS-0001"));
    expect(res.status).toBe(200);
    const [sql, values] = dbMock.query.mock.calls[1];
    expect(sql).not.toContain("name");
    expect(values).toEqual(["FS-0001", null, 5, null]);
  });

  it("404 pour un produit inconnu", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([]));
    expect((await product.PATCH(patch({ stock: 1 }), params("FS-9999"))).status).toBe(404);
  });

  it("GET renvoie le produit, ou 404", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([{ id: "FS-0001" }]));
    expect((await product.GET(request("/x"), params("FS-0001"))).status).toBe(200);
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([]));
    expect((await product.GET(request("/x"), params("FS-9999"))).status).toBe(404);
  });
});

describe("/api/bo/users/[id]", () => {
  it("GET renvoie le villageois avec ses achats, ou 404", async () => {
    asAdmin();
    dbMock.query
      .mockResolvedValueOnce(result([{ id: "V-0001" }]))
      .mockResolvedValueOnce(result([{ order_id: "O-1", items: 3, total: 300 }]))
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(result([{ id: 1, type: "reco_shown" }]));
    const res = await user.GET(request("/x"), params("V-0001"));
    expect(await res.json()).toEqual({
      id: "V-0001",
      purchases: [{ order_id: "O-1", items: 3, total: 300 }],
      consents: null,
      events: [{ id: 1, type: "reco_shown" }],
    });
    expect(dbMock.query.mock.calls[2][1]).toEqual(["V-0001"]);
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([]));
    expect((await user.GET(request("/x"), params("V-9999"))).status).toBe(404);
  });

  it("400 si le rôle n'existe pas", async () => {
    asAdmin();
    expect((await user.PATCH(patch({ role: "chef" }), params("V-0001"))).status).toBe(400);
  });

  it("interdit de se retirer ses propres droits", async () => {
    asAdmin("admin-1");
    const res = await user.PATCH(patch({ role: "villageois" }), params("admin-1"));
    expect(res.status).toBe(400);
    expect(dbMock.query).toHaveBeenCalledTimes(1); // aucune modification en base
  });

  it("donne les droits admin à un autre compte", async () => {
    asAdmin("admin-1");
    dbMock.query.mockResolvedValueOnce(result([{ id: "V-0001", role: "admin" }]));
    expect((await user.PATCH(patch({ role: "admin" }), params("V-0001"))).status).toBe(200);
    expect(dbMock.query.mock.calls[1][1]).toEqual(["V-0001", "admin"]);
  });

  it("404 pour un compte inconnu", async () => {
    asAdmin("admin-1");
    dbMock.query.mockResolvedValueOnce(result([]));
    expect((await user.PATCH(patch({ role: "admin" }), params("V-9999"))).status).toBe(404);
  });
});

describe("rôle analyste", () => {
  const asAnalyst = () => {
    sessionMock.getSession.mockResolvedValue({ userId: "analyste-1" });
    dbMock.query.mockResolvedValueOnce(result([{ role: "analyste" }]));
  };

  it("voit les statistiques, les commandes et les produits", async () => {
    for (const call of [() => orders.GET(request("/x")), () => products.GET(request("/x"))]) {
      asAnalyst();
      dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([{ count: 0 }]));
      expect((await call()).status).toBe(200);
    }
  });

  it("ne voit pas les données des villageois et ne modifie rien", async () => {
    for (const call of [
      () => users.GET(request("/x")),
      () => user.GET(request("/x"), params("V-0001")),
      () => product.PATCH(patch({ stock: 1 }), params("FS-0001")),
    ]) {
      asAnalyst();
      expect((await call()).status).toBe(403);
    }
  });
});

describe("GET /api/bo/stats", () => {
  it("rassemble tous les KPI", async () => {
    asAdmin();
    dbMock.query
      .mockResolvedValueOnce(result([{ orders: 10, revenue: 500 }]))
      .mockResolvedValueOnce(result([{ customers: 3 }]))
      .mockResolvedValueOnce(result([{ month: "2026-01", orders: 10, revenue: 500 }]))
      .mockResolvedValueOnce(result([{ id: "FS-0001", name: "Pain", sold: 7 }]))
      .mockResolvedValueOnce(result([{ id: "FS-0002", name: "Lait", category: "Food", stock: 0 }]))
      .mockResolvedValueOnce(result([{ id: "FS-0003", name: "Sel", sold: 0 }]));
    expect(await (await stats.GET()).json()).toEqual({
      orders: 10,
      revenue: 500,
      customers: 3,
      byMonth: [{ month: "2026-01", orders: 10, revenue: 500 }],
      topProducts: [{ id: "FS-0001", name: "Pain", sold: 7 }],
      worstProducts: [{ id: "FS-0003", name: "Sel", sold: 0 }],
      lowStock: [{ id: "FS-0002", name: "Lait", category: "Food", stock: 0 }],
      lowStockThreshold: 10,
    });
  });
});
