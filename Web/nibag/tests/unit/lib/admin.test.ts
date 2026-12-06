import { beforeEach, describe, expect, it, vi } from "vitest";
import { dbMock, request, result, sessionMock } from "../helpers";

vi.mock("@/lib/db", () => ({ db: dbMock }));
vi.mock("@/lib/session", () => sessionMock);

const { listParams, listResponse, requireAdmin, STAFF } = await import("@/lib/admin");

beforeEach(() => vi.resetAllMocks());

describe("listParams", () => {
  const sortable = ["name", "stock"];

  it("donne 10 lignes triées par la 1re colonne par défaut", () => {
    expect(listParams(request("/x"), sortable)).toEqual({ start: 0, limit: 10, sort: "name", order: "DESC", q: "" });
  });

  it("lit la pagination, le tri et la recherche de Refine", () => {
    const p = listParams(request("/x?_start=20&_end=30&_sort=stock&_order=asc&q=lait"), sortable);
    expect(p).toEqual({ start: 20, limit: 10, sort: "stock", order: "ASC", q: "lait" });
  });

  it("limite à 100 lignes par page", () => {
    expect(listParams(request("/x?_start=0&_end=5000"), sortable).limit).toBe(100);
  });

  it("refuse une colonne de tri inconnue (injection SQL)", () => {
    const p = listParams(request("/x?_sort=1;DROP%20TABLE%20x&_order=bad"), sortable, "ASC");
    expect(p.sort).toBe("name");
    expect(p.order).toBe("ASC");
  });

  it("ignore un début négatif ou invalide", () => {
    expect(listParams(request("/x?_start=-5"), sortable).start).toBe(0);
    expect(listParams(request("/x?_start=abc"), sortable).start).toBe(0);
  });
});

describe("listResponse", () => {
  it("renvoie les lignes et le total pour Refine", async () => {
    const res = listResponse([{ id: 1 }], 42);
    expect(res.headers.get("X-Total-Count")).toBe("42");
    expect(res.headers.get("Access-Control-Expose-Headers")).toBe("X-Total-Count");
    expect(await res.json()).toEqual([{ id: 1 }]);
  });
});

describe("requireAdmin", () => {
  it("401 sans session", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await requireAdmin())?.status).toBe(401);
  });

  it("403 pour un utilisateur non admin", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0001" });
    dbMock.query.mockResolvedValue(result([{ role: "villageois" }]));
    expect((await requireAdmin())?.status).toBe(403);
  });

  it("403 si l'utilisateur n'existe plus", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "supprime" });
    dbMock.query.mockResolvedValue(result([]));
    expect((await requireAdmin())?.status).toBe(403);
  });

  it("un analyste n'accède qu'aux routes ouvertes au personnel", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "analyste-1" });
    dbMock.query.mockResolvedValue(result([{ role: "analyste" }]));
    expect((await requireAdmin())?.status).toBe(403);
    expect(await requireAdmin(STAFF)).toBeNull();
  });

  it("null (accès autorisé) pour un admin", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "admin-1" });
    dbMock.query.mockResolvedValue(result([{ role: "admin" }]));
    expect(await requireAdmin()).toBeNull();
    expect(dbMock.query).toHaveBeenCalledWith(expect.stringContaining("role"), ["admin-1"]);
  });
});
