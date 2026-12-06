import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dbMock, request, result, sessionMock } from "../helpers";

vi.mock("@/lib/db", () => ({ db: dbMock }));
vi.mock("@/lib/session", () => sessionMock);

const login = (await import("@/app/api/auth/login/route")).POST;
const register = (await import("@/app/api/auth/register/route")).POST;
const logout = (await import("@/app/api/auth/logout/route")).POST;
const me = (await import("@/app/api/auth/me/route")).GET;

const hash = bcrypt.hashSync("motdepasse", 4);
beforeEach(() => vi.resetAllMocks());

describe("POST /api/auth/login", () => {
  it("connecte un villageois legacy avec son identifiant seul", async () => {
    dbMock.query.mockResolvedValue(result([{ user_id: "V-0322", password_hash: null, role: "villageois" }]));
    const res = await login(request("/api/auth/login", { email: " v-0322 " }));
    expect(res.status).toBe(200);
    expect(dbMock.query).toHaveBeenCalledWith(expect.stringContaining("user_id = $1"), ["V-0322"]);
    expect(sessionMock.createSession).toHaveBeenCalledWith("V-0322", true);
  });

  it("refuse un identifiant inconnu", async () => {
    dbMock.query.mockResolvedValue(result([]));
    expect((await login(request("/api/auth/login", { email: "V-9999" }))).status).toBe(401);
  });

  it("exige le mot de passe d'un admin, même avec un identifiant", async () => {
    dbMock.query.mockResolvedValue(result([{ user_id: "V-0001", password_hash: null, role: "admin" }]));
    expect((await login(request("/api/auth/login", { email: "V-0001" }))).status).toBe(401);
  });

  it("connecte avec email + bon mot de passe", async () => {
    dbMock.query.mockResolvedValue(result([{ user_id: "u1", email: "a@b.fr", password_hash: hash }]));
    const res = await login(request("/api/auth/login", { email: "A@B.fr", password: "motdepasse", remember: false }));
    expect(res.status).toBe(200);
    expect(dbMock.query).toHaveBeenCalledWith(expect.stringContaining("email = $1"), ["a@b.fr"]);
    expect(sessionMock.createSession).toHaveBeenCalledWith("u1", false);
  });

  it("refuse un mauvais mot de passe, avec le même message qu'un compte inconnu", async () => {
    dbMock.query.mockResolvedValue(result([{ user_id: "u1", password_hash: hash }]));
    const res = await login(request("/api/auth/login", { email: "a@b.fr", password: "faux" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Identifiant ou mot de passe incorrect" });
  });
});

describe("POST /api/auth/register", () => {
  it("refuse un mot de passe trop court", async () => {
    const res = await register(request("/api/auth/register", { email: "a@b.fr", password: "court" }));
    expect(res.status).toBe(400);
  });

  it("refuse un email déjà utilisé", async () => {
    dbMock.query.mockResolvedValue(result([{}]));
    const res = await register(request("/api/auth/register", { email: "a@b.fr", password: "12345678" }));
    expect(res.status).toBe(409);
  });

  it("crée le compte avec un mot de passe chiffré et ouvre la session", async () => {
    dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([]));
    const res = await register(
      request("/api/auth/register", { email: " New@B.fr ", password: "12345678", firstName: "Tom" }),
    );
    expect(res.status).toBe(201);
    const values = dbMock.query.mock.calls[1][1];
    expect(values[1]).toBe("new@b.fr");
    expect(values[2]).not.toBe("12345678"); // jamais le mot de passe en clair
    expect(await bcrypt.compare("12345678", values[2])).toBe(true);
    expect(sessionMock.createSession).toHaveBeenCalledWith(values[0]);
  });
});

describe("POST /api/auth/logout", () => {
  it("supprime la session", async () => {
    const res = await logout();
    expect(res.status).toBe(200);
    expect(sessionMock.deleteSession).toHaveBeenCalled();
  });
});

describe("GET /api/auth/me", () => {
  it("401 sans session", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await me()).status).toBe(401);
  });

  it("401 si le compte n'existe plus", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "x" });
    dbMock.query.mockResolvedValue(result([]));
    expect((await me()).status).toBe(401);
  });

  it("renvoie l'utilisateur connecté, sans son mot de passe", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0322" });
    dbMock.query.mockResolvedValue(
      result([{ user_id: "V-0322", email: null, first_name: null, declared_allergens: "gluten", role: "villageois" }]),
    );
    const { user } = await (await me()).json();
    expect(user).toMatchObject({ id: "V-0322", declaredAllergens: "gluten", isAdmin: false, role: "villageois" });
    expect(JSON.stringify(user)).not.toContain("password");
  });
});
