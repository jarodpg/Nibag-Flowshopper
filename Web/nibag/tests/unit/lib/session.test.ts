import { beforeEach, describe, expect, it, vi } from "vitest";

// Faux magasin de cookies de Next
const jar = new Map<string, { value: string; options?: Record<string, unknown> }>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, options?: Record<string, unknown>) => jar.set(name, { value, options }),
    delete: (name: string) => jar.delete(name),
  }),
}));

process.env.SESSION_SECRET = "secret-de-test-secret-de-test-123";
const { createSession, deleteSession, getSession } = await import("@/lib/session");

beforeEach(() => jar.clear());

describe("session", () => {
  it("crée une session lisible ensuite", async () => {
    await createSession("V-0322");
    expect(await getSession()).toEqual({ userId: "V-0322" });
    expect(jar.get("session")?.options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });

  it("cookie de 30 jours avec « rester connecté », de session sinon", async () => {
    await createSession("a", true);
    expect(jar.get("session")?.options?.maxAge).toBe(60 * 60 * 24 * 30);
    await createSession("a", false);
    expect(jar.get("session")?.options?.maxAge).toBeUndefined();
  });

  it("null sans cookie", async () => {
    expect(await getSession()).toBeNull();
  });

  it("null avec un jeton falsifié", async () => {
    jar.set("session", { value: "faux.jeton.signe" });
    expect(await getSession()).toBeNull();
  });

  it("déconnexion : supprime le cookie", async () => {
    await createSession("a");
    await deleteSession();
    expect(await getSession()).toBeNull();
  });
});
