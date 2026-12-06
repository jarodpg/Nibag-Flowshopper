import { afterEach, describe, expect, it, vi } from "vitest";
import { notifyOutOfStock } from "@/lib/reco";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("notifyOutOfStock", () => {
  it("envoie les produits en rupture au système de recommandation", async () => {
    vi.stubEnv("RECO_API_URL", "http://reco:8000");
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    await notifyOutOfStock(["FS-0001"]);
    expect(fetchMock).toHaveBeenCalledWith("http://reco:8000/stock/out", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ product_ids: ["FS-0001"] }),
    }));
  });

  it("ne fait rien sans produit ou sans service configuré", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("RECO_API_URL", "");
    await notifyOutOfStock(["FS-0001"]);
    vi.stubEnv("RECO_API_URL", "http://reco:8000");
    await notifyOutOfStock([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ne bloque pas la commande si le service ne répond pas", async () => {
    vi.stubEnv("RECO_API_URL", "http://reco:8000");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(notifyOutOfStock(["FS-0001"])).resolves.toBeUndefined();
  });
});

describe("recoStatus", () => {
  it("indique si le service répond", async () => {
    const { recoStatus } = await import("@/lib/reco");
    vi.stubEnv("RECO_API_URL", "");
    expect(await recoStatus()).toBe("non configuré");
    vi.stubEnv("RECO_API_URL", "http://ai:8000");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}")));
    expect(await recoStatus()).toBe("disponible");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    expect(await recoStatus()).toBe("erreur HTTP 500");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    expect(await recoStatus()).toBe("injoignable");
  });
});

describe("eraseVillager", () => {
  it("demande au système de recommandation d'effacer le villageois", async () => {
    const { eraseVillager } = await import("@/lib/reco");
    vi.stubEnv("RECO_API_URL", "");
    expect(await eraseVillager("V-0001")).toBe(false);
    vi.stubEnv("RECO_API_URL", "http://ai:8000");
    const fetchMock = vi.fn(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    expect(await eraseVillager("V-0001")).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith("http://ai:8000/users/V-0001", expect.objectContaining({ method: "DELETE" }));
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    expect(await eraseVillager("V-0001")).toBe(false);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("down"); }));
    expect(await eraseVillager("V-0001")).toBe(false);
  });
});
