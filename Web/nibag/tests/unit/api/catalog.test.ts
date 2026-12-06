import { beforeEach, describe, expect, it, vi } from "vitest";
import { dbMock, params, request, result, sessionMock } from "../helpers";

vi.mock("@/lib/db", () => ({ db: dbMock }));
vi.mock("@/lib/session", () => sessionMock);

const products = (await import("@/app/api/products/route")).GET;
const product = (await import("@/app/api/products/[id]/route")).GET;
const categories = (await import("@/app/api/categories/route")).GET;
const basket = (await import("@/app/api/basket/route")).GET;

beforeEach(() => vi.resetAllMocks());

describe("GET /api/products", () => {
  it("cherche, filtre par rayon et pagine", async () => {
    dbMock.query.mockResolvedValueOnce(result([{ id: "FS-0001" }])).mockResolvedValueOnce(result([{ total: 45 }]));
    const res = await products(request("/api/products?q=lait&category=Food&page=2&limit=20"));
    expect(await res.json()).toEqual({ items: [{ id: "FS-0001" }], total: 45, page: 2, pages: 3 });
    expect(dbMock.query.mock.calls[0][1]).toEqual(["lait", "Food", 20, 20]);
  });

  it("valeurs par défaut : page 1, 20 produits, pas plus de 100", async () => {
    dbMock.query.mockResolvedValue(result([{ total: 0 }]));
    await products(request("/api/products?limit=999"));
    expect(dbMock.query.mock.calls[0][1]).toEqual(["", null, 100, 0]);
  });
});

describe("GET /api/products/[id]", () => {
  it("renvoie le produit", async () => {
    dbMock.query.mockResolvedValue(result([{ id: "FS-0001" }]));
    expect(await (await product(request("/x"), params("FS-0001"))).json()).toEqual({ id: "FS-0001" });
  });

  it("404 pour un produit inconnu", async () => {
    dbMock.query.mockResolvedValue(result([]));
    expect((await product(request("/x"), params("FS-9999"))).status).toBe(404);
  });
});

describe("GET /api/categories", () => {
  it("renvoie la liste des rayons", async () => {
    dbMock.query.mockResolvedValue(result([{ category: "Baby" }, { category: "Food" }]));
    expect(await (await categories()).json()).toEqual(["Baby", "Food"]);
  });
});

describe("GET /api/basket", () => {
  it("401 sans session", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await basket()).status).toBe(401);
  });
});
