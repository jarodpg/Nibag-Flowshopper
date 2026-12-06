import { beforeEach, describe, expect, it, vi } from "vitest";
import { asAdmin, dbMock, request, result, sessionMock } from "../helpers";
import { contractError, requiredConsent } from "@/lib/events";

vi.mock("@/lib/db", () => ({ db: dbMock }));
vi.mock("@/lib/session", () => sessionMock);
const relayMock = { relayEvents: vi.fn(), purgeOldEvents: vi.fn() };
vi.mock("@/lib/relay", () => relayMock);
vi.mock("@/lib/reco", () => ({ recoStatus: async () => "disponible" }));
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (task: () => unknown) => task(),
}));

const collect = (await import("@/app/api/events/route")).POST;
const flow = (await import("@/app/api/bo/events/route")).GET;
const usage = (await import("@/app/api/bo/usage/route")).GET;

const shown = { type: "reco_shown", feature: "similar", product_id: "FS-0001" };
const used = { type: "feature_used", feature: "search" };
const batch = (events: unknown[], extra = {}) => request("/api/events", { session_id: "s1", events, ...extra });
const inserted = () => JSON.parse(dbMock.query.mock.calls[1][1][3]);

beforeEach(() => vi.resetAllMocks());

describe("contrat des événements", () => {
  it("associe chaque type au consentement qu'il demande", () => {
    expect(requiredConsent("reco_clicked")).toBe("personalization");
    expect(requiredConsent("product_viewed")).toBe("personalization");
    expect(requiredConsent("feature_used")).toBe("analytics");
    expect(requiredConsent("inconnu")).toBeNull();
  });

  it("explique pourquoi un événement ne respecte pas le contrat", () => {
    expect(contractError(shown)).toBeNull();
    expect(contractError(used)).toBeNull();
    expect(contractError({ type: "hack" })).toMatch(/type inconnu/);
    expect(contractError({ ...shown, feature: "autre" })).toMatch(/recommandation inconnue/);
    expect(contractError({ type: "reco_shown", feature: "similar" })).toBe("product_id manquant");
    expect(contractError({ type: "feature_used", feature: "autre" })).toMatch(/site inconnue/);
    expect(contractError({ type: "added_to_cart" })).toBe("product_id manquant");
  });
});

describe("POST /api/events", () => {
  it("400 sans session_id ou sans événements", async () => {
    expect((await collect(request("/api/events", { events: [shown] }))).status).toBe(400);
    expect((await collect(batch([]))).status).toBe(400);
  });

  it("n'enregistre rien pour un visiteur non connecté", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect(await (await collect(batch([shown]))).json()).toEqual({ stored: 0, skipped: 1 });
    expect(dbMock.query).not.toHaveBeenCalled();
  });

  it("n'enregistre aucun événement sans le consentement correspondant", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0001" });
    dbMock.query.mockResolvedValueOnce(result([]));
    expect(await (await collect(batch([shown, used]))).json()).toEqual({ stored: 0, skipped: 2 });
    expect(dbMock.query).toHaveBeenCalledTimes(1);
    expect(relayMock.relayEvents).not.toHaveBeenCalled();
  });

  it("sépare personnalisation et analytique", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0001" });
    dbMock.query.mockResolvedValueOnce(result([{ personalization: false, analytics: true }]));
    expect(await (await collect(batch([shown, used]))).json()).toEqual({ stored: 1, skipped: 1 });
    expect(inserted()).toEqual([{ type: "feature_used", feature: "search", product_id: null, status: "pending", error: null }]);
    expect(relayMock.purgeOldEvents).toHaveBeenCalled();
    expect(relayMock.relayEvents).toHaveBeenCalled();
  });

  it("garde les événements hors contrat comme rejetés, avec leur raison, et marque les sessions simulées", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0001" });
    dbMock.query.mockResolvedValueOnce(result([{ personalization: true, analytics: true }]));
    await collect(batch([shown, { type: "reco_shown", feature: "similar" }], { simulated: true }));
    expect(dbMock.query.mock.calls[1][1].slice(0, 3)).toEqual(["V-0001", "s1", true]);
    expect(inserted().map((e: { status: string; error: string }) => [e.status, e.error])).toEqual([
      ["pending", null],
      ["rejected", "product_id manquant"],
    ]);
  });
});

describe("back office : flux et usage", () => {
  it("filtre le flux par statut et exclut les sessions simulées", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([{ count: 0 }]));
    const res = await flow(request("/x?status=rejected&real=true&_start=0&_end=20"));
    expect(res.headers.get("X-Total-Count")).toBe("0");
    expect(dbMock.query.mock.calls[1][1]).toEqual(["rejected", true, 20, 0]);
  });

  it("ignore un statut inconnu", async () => {
    asAdmin();
    dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([{ count: 0 }]));
    await flow(request("/x?status=drop"));
    expect(dbMock.query.mock.calls[1][1][0]).toBe("");
  });

  it("rassemble l'usage des recommandations et des fonctionnalités", async () => {
    asAdmin();
    dbMock.query
      .mockResolvedValueOnce(result([{ status: "sent", count: 4 }]))
      .mockResolvedValueOnce(result([{ feature: "similar", shown: 3, clicked: 1, added: 1, dismissed: 0 }]))
      .mockResolvedValueOnce(result([{ feature: "search", uses: 0, villagers: 0 }]));
    const res = await usage(request("/x?real=true"));
    expect(await res.json()).toEqual({
      service: "disponible",
      flow: [{ status: "sent", count: 4 }],
      reco: [{ feature: "similar", shown: 3, clicked: 1, added: 1, dismissed: 0 }],
      store: [{ feature: "search", uses: 0, villagers: 0 }],
    });
    expect(dbMock.query.mock.calls[1][1]).toEqual([true]);
  });
});
