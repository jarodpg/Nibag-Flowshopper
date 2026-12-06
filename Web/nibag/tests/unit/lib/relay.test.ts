import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dbMock, result } from "../helpers";

vi.mock("@/lib/db", () => ({ db: dbMock }));
const { purgeOldEvents, relayEvents } = await import("@/lib/relay");

const client = { query: vi.fn(), release: vi.fn() };
const pending = [{ id: 1, type: "reco_shown" }, { id: 2, type: "feature_used" }];
const update = () => client.query.mock.calls.filter(([sql]) => String(sql).startsWith("UPDATE")).at(-1)?.[1];

beforeEach(() => {
  vi.resetAllMocks();
  dbMock.connect.mockResolvedValue(client);
  client.query.mockImplementation(async (sql: string) => (sql.startsWith("SELECT") ? result(pending) : result([])));
  vi.stubEnv("RECO_API_URL", "http://ai:8000");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("relayEvents", () => {
  it("envoie les événements en attente par lot et les marque envoyés", async () => {
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await relayEvents();
    expect(fetchMock).toHaveBeenCalledWith("http://ai:8000/events", expect.objectContaining({ body: JSON.stringify({ events: pending }) }));
    expect(update()).toEqual([[1, 2], "sent", null]);
    expect(client.query).toHaveBeenLastCalledWith("COMMIT");
  });

  it("marque rejetés les événements refusés par le service", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 422 })));
    await relayEvents();
    expect(update()).toEqual([[1, 2], "rejected", "refusé par le service (HTTP 422)"]);
  });

  it("marque échoués les événements si la route manque ou si le service est injoignable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    await relayEvents();
    expect(update()).toEqual([[1, 2], "failed", "HTTP 404"]);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    await relayEvents();
    expect(update()).toEqual([[1, 2], "failed", "service de recommandation injoignable"]);
  });

  it("ne fait rien sans service configuré ou sans événement en attente", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("RECO_API_URL", "");
    await relayEvents();
    expect(dbMock.connect).not.toHaveBeenCalled();
    vi.stubEnv("RECO_API_URL", "http://ai:8000");
    client.query.mockImplementation(async () => result([]));
    await relayEvents();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("annule et libère la connexion si la base échoue", async () => {
    client.query.mockImplementation(async (sql: string) => {
      if (sql.startsWith("SELECT")) throw new Error("db");
      return result([]);
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    await relayEvents();
    expect(client.query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(client.release).toHaveBeenCalled();
  });
});

describe("purgeOldEvents", () => {
  it("efface les événements plus vieux que la durée de conservation", async () => {
    dbMock.query.mockResolvedValue(result([]));
    await purgeOldEvents();
    expect(dbMock.query).toHaveBeenCalledWith(expect.stringContaining("DELETE FROM events"), ["13 months"]);
  });
});
