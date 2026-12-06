import { beforeEach, describe, expect, it, vi } from "vitest";
import { dbMock, request, result, sessionMock } from "../helpers";
import { parsePreferences, split } from "@/lib/preferences";

const recoMock = { eraseVillager: vi.fn() };
vi.mock("@/lib/db", () => ({ db: dbMock }));
vi.mock("@/lib/session", () => sessionMock);
vi.mock("@/lib/reco", () => recoMock);

const preferences = (await import("@/app/api/auth/preferences/route")).POST;
const consents = (await import("@/app/api/me/consents/route")).PUT;
const me = await import("@/app/api/me/route");
const exportData = (await import("@/app/api/me/export/route")).GET;

const put = (body: unknown) => new Request("http://localhost/x", { method: "PUT", body: JSON.stringify(body) });
const client = { query: vi.fn(), release: vi.fn() };
const asVillager = () => sessionMock.getSession.mockResolvedValue({ userId: "V-0001" });

beforeEach(() => {
  vi.resetAllMocks();
  dbMock.connect.mockResolvedValue(client);
  client.query.mockResolvedValue(result([]));
});

describe("préférences déclarées", () => {
  it("n'accepte que des listes de valeurs connues", () => {
    expect(parsePreferences({ diets: ["vegan", "vegan"], allergens: ["mustard"], categories: [] })).toEqual({
      diets: ["vegan"],
      allergens: ["mustard"],
      categories: [],
    });
    expect(parsePreferences({ diets: ["inconnu"], allergens: [], categories: [] })).toBeNull();
    expect(parsePreferences({ diets: "vegan", allergens: [], categories: [] })).toBeNull();
    expect(parsePreferences(null)).toBeNull();
    expect(split("gluten|milk")).toEqual(["gluten", "milk"]);
    expect(split(null)).toEqual([]);
  });

  it("refuse un visiteur non connecté et un corps invalide", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await preferences(request("/x", {}))).status).toBe(401);
    asVillager();
    expect((await preferences(request("/x", { diets: "vegan" }))).status).toBe(400);
    expect(dbMock.query).not.toHaveBeenCalled();
  });

  it("enregistre les choix, et rien quand rien n'est coché", async () => {
    asVillager();
    dbMock.query.mockResolvedValue(result([]));
    await preferences(request("/x", { diets: ["vegan"], allergens: ["gluten", "milk"], categories: [] }));
    expect(dbMock.query.mock.calls[0][1]).toEqual(["V-0001", "vegan", "gluten|milk", null]);
  });
});

describe("PUT /api/me/consents", () => {
  it("refuse un visiteur non connecté et des valeurs non booléennes", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await consents(put({ personalization: true, analytics: true }))).status).toBe(401);
    asVillager();
    expect((await consents(put({ personalization: "oui", analytics: true }))).status).toBe(400);
  });

  it("enregistre un premier choix sans rien effacer", async () => {
    asVillager();
    dbMock.query.mockResolvedValue(result([]));
    const res = await consents(put({ personalization: true, analytics: false }));
    expect(await res.json()).toEqual({ personalization: true, analytics: false, recoErased: null });
    expect(dbMock.query).toHaveBeenCalledTimes(2);
    expect(recoMock.eraseVillager).not.toHaveBeenCalled();
  });

  it("retirer la personnalisation efface ses événements ici et dans le système de recommandation", async () => {
    asVillager();
    dbMock.query.mockResolvedValueOnce(result([{ personalization: true, analytics: true }])).mockResolvedValue(result([]));
    recoMock.eraseVillager.mockResolvedValue(false);
    const res = await consents(put({ personalization: false, analytics: true }));
    const deleted = dbMock.query.mock.calls[2];
    expect(deleted[0]).toContain("DELETE FROM events");
    expect(deleted[1][1]).toContain("reco_clicked");
    expect(deleted[1][1]).not.toContain("feature_used");
    expect(recoMock.eraseVillager).toHaveBeenCalledWith("V-0001");
    expect((await res.json()).recoErased).toBe(false);
  });

  it("retirer les statistiques n'efface que les événements d'usage", async () => {
    asVillager();
    dbMock.query.mockResolvedValueOnce(result([{ personalization: true, analytics: true }])).mockResolvedValue(result([]));
    await consents(put({ personalization: true, analytics: false }));
    expect(dbMock.query.mock.calls[2][1][1]).toEqual(["feature_used"]);
    expect(recoMock.eraseVillager).not.toHaveBeenCalled();
  });
});

describe("/api/me", () => {
  const data = () =>
    dbMock.query
      .mockResolvedValueOnce(result([{ user_id: "V-0001", email: null }]))
      .mockResolvedValueOnce(result([{ personalization: true, analytics: false }]))
      .mockResolvedValueOnce(result([{ product_id: "FS-0001", quantity: 1 }]))
      .mockResolvedValueOnce(result([{ order_id: "O-1" }, { order_id: "O-1" }, { order_id: "O-2" }]))
      .mockResolvedValueOnce(result([{ type: "reco_shown" }]));

  it("401 sans session, 404 si le compte n'existe plus", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await me.GET()).status).toBe(401);
    expect((await me.DELETE()).status).toBe(401);
    expect((await exportData()).status).toBe(401);
    asVillager();
    dbMock.query.mockResolvedValue(result([]));
    expect((await me.GET()).status).toBe(404);
    expect((await exportData()).status).toBe(404);
  });

  it("GET résume le compte, les consentements et les données", async () => {
    asVillager();
    data();
    expect(await (await me.GET()).json()).toEqual({
      account: { user_id: "V-0001", email: null },
      consents: { personalization: true, analytics: false },
      counts: { cart: 1, orders: 2, events: 1 },
    });
  });

  it("l'export renvoie toutes les données en pièce jointe", async () => {
    asVillager();
    data();
    const res = await exportData();
    expect(res.headers.get("Content-Disposition")).toContain("mes-donnees-nibag.json");
    const body = await res.json();
    expect(body.orders).toHaveLength(3);
    expect(body.events).toEqual([{ type: "reco_shown" }]);
  });

  it("DELETE efface tout en une transaction, prévient l'IA et déconnecte", async () => {
    asVillager();
    recoMock.eraseVillager.mockResolvedValue(true);
    const res = await me.DELETE();
    expect(await res.json()).toEqual({ deleted: true, recoErased: true });
    const tables = client.query.mock.calls.map(([sql]) => String(sql).match(/DELETE FROM (\w+)/)?.[1]).filter(Boolean);
    expect(tables).toEqual(["events", "consents", "cart_items", "flowshopper_users"]);
    expect(client.query).toHaveBeenLastCalledWith("COMMIT");
    expect(sessionMock.deleteSession).toHaveBeenCalled();
  });

  it("DELETE n'efface rien si la base échoue", async () => {
    asVillager();
    client.query.mockImplementation(async (sql: string) => {
      if (sql.includes("cart_items")) throw new Error("db");
      return result([]);
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await me.DELETE()).status).toBe(500);
    expect(client.query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(sessionMock.deleteSession).not.toHaveBeenCalled();
    expect(recoMock.eraseVillager).not.toHaveBeenCalled();
  });
});
