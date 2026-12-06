import { vi } from "vitest";

// Faux résultat de db.query : { rows, rowCount }
export const result = (rows: object[] = []) => ({ rows, rowCount: rows.length });

// Requête HTTP pour appeler une route API directement
export const request = (url: string, body?: unknown) =>
  new Request(`http://localhost${url}`, {
    method: body === undefined ? "GET" : "POST",
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });

// Paramètres de route dynamique ([id]) tels que Next les passe
export const params = (id: string) => ({ params: Promise.resolve({ id }) });

// Mocks partagés de la base et de la session (à utiliser avec vi.mock dans chaque fichier)
export const dbMock = { query: vi.fn(), connect: vi.fn() };
export const sessionMock = {
  getSession: vi.fn(),
  createSession: vi.fn(),
  deleteSession: vi.fn(),
};

// Session admin : 1er appel = getSession, 1re requête = vérification is_admin
export const asAdmin = (userId = "admin-1") => {
  sessionMock.getSession.mockResolvedValue({ userId });
  dbMock.query.mockResolvedValueOnce(result([{ is_admin: true }]));
};
