import Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dbMock, params, request, result, sessionMock } from "../helpers";

const SECRET = "whsec_test";
const realStripe = new Stripe("sk_test_unit");
const stripeMock = {
  webhooks: realStripe.webhooks,
  checkout: { sessions: { create: vi.fn(), retrieve: vi.fn() } },
  refunds: { create: vi.fn() },
};
const recoMock = { notifyOutOfStock: vi.fn() };
const client = { query: vi.fn(), release: vi.fn() };

vi.mock("@/lib/db", () => ({ db: dbMock }));
vi.mock("@/lib/session", () => sessionMock);
vi.mock("@/lib/stripe", () => ({ getStripe: () => stripeMock }));
vi.mock("@/lib/reco", () => recoMock);

const checkout = (await import("@/app/api/checkout/route")).POST;
const webhook = (await import("@/app/api/webhooks/stripe/route")).POST;
const getOrder = (await import("@/app/api/orders/[id]/route")).GET;

const events = new Set<string>();
const stock = new Map<string, number>();
const purchases: unknown[][] = [];

client.query.mockImplementation(async (sql: string, values: unknown[] = []) => {
  if (sql.includes("INSERT INTO stripe_events")) {
    if (events.has(values[0] as string)) return result([]);
    events.add(values[0] as string);
    return result([{}]);
  }
  if (sql.includes("MAX(order_number)")) return result([{ next: 4 }]);
  if (sql.includes("UPDATE flowshopper_catalog")) {
    const [id, quantity] = values as [string, number];
    const left = (stock.get(id) ?? 0) - quantity;
    if (left < 0) return result([]);
    stock.set(id, left);
    return result([{ stock: left }]);
  }
  if (sql.includes("INSERT INTO flowshopper_orders")) purchases.push(values);
  return result([]);
});

function send(type: string, object: object, secret = SECRET) {
  const payload = JSON.stringify({ id: "evt_1", type, object: "event", data: { object } });
  return webhook(new Request("http://localhost/api/webhooks/stripe", {
    method: "POST",
    body: payload,
    headers: { "stripe-signature": realStripe.webhooks.generateTestHeaderString({ payload, secret }) },
  }));
}

const completed = () => send("checkout.session.completed", { id: "cs_1", payment_status: "paid" });
const line = { id: "FS-0001", name: "Baguette", price: 173, stock: 5, quantity: 2 };

beforeEach(() => {
  vi.clearAllMocks();
  sessionMock.getSession.mockReset();
  dbMock.query.mockReset();
  process.env.STRIPE_WEBHOOK_SECRET = SECRET;
  events.clear();
  stock.clear();
  stock.set("FS-0001", 5);
  purchases.length = 0;
  dbMock.connect.mockResolvedValue(client);
  stripeMock.checkout.sessions.retrieve.mockResolvedValue({
    id: "cs_1",
    client_reference_id: "V-0322",
    payment_intent: "pi_1",
    line_items: { data: [{ quantity: 2, price: { product: { metadata: { product_id: "FS-0001" } } } }] },
  });
});

describe("POST /api/checkout", () => {
  it("refuse un visiteur non connecté", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await checkout(request("/api/checkout", {}))).status).toBe(401);
  });

  it("refuse un panier vide ou au-delà du stock", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0322" });
    dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([{ ...line, stock: 1 }]));
    expect((await checkout(request("/api/checkout", {}))).status).toBe(400);
    expect((await checkout(request("/api/checkout", {}))).status).toBe(409);
  });

  it("crée la session Stripe à partir du panier", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0322" });
    dbMock.query.mockResolvedValue(result([line]));
    stripeMock.checkout.sessions.create.mockResolvedValue({ url: "https://checkout.stripe.com/c/cs_1" });

    const res = await checkout(request("/api/checkout", {}));
    expect(await res.json()).toEqual({ url: "https://checkout.stripe.com/c/cs_1" });
    expect(stripeMock.checkout.sessions.create).toHaveBeenCalledWith(expect.objectContaining({
      mode: "payment",
      client_reference_id: "V-0322",
      line_items: [{
        quantity: 2,
        price_data: { currency: "eur", unit_amount: 173, product_data: { name: "Baguette", metadata: { product_id: "FS-0001" } } },
      }],
    }));
  });

  it("répond 502 si Stripe est indisponible", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0322" });
    dbMock.query.mockResolvedValue(result([line]));
    stripeMock.checkout.sessions.create.mockRejectedValue(new Error("réseau"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await checkout(request("/api/checkout", {}))).status).toBe(502);
  });
});

describe("POST /api/webhooks/stripe", () => {
  it("rejette une signature invalide", async () => {
    const res = await send("checkout.session.completed", { id: "cs_1", payment_status: "paid" }, "whsec_autre");
    expect(res.status).toBe(400);
    expect(client.query).not.toHaveBeenCalled();
  });

  it("confirme la commande : stock décrémenté, achat enregistré, panier vidé", async () => {
    expect((await completed()).status).toBe(200);
    expect(stock.get("FS-0001")).toBe(3);
    expect(purchases).toEqual([["cs_1", "V-0322", 4, "FS-0001", 2]]);
    expect(client.query).toHaveBeenCalledWith("DELETE FROM cart_items WHERE user_id = $1", ["V-0322"]);
    expect(client.query).toHaveBeenLastCalledWith("COMMIT");
  });

  it("ne traite qu'une fois un événement reçu deux fois", async () => {
    await completed();
    await completed();
    expect(stock.get("FS-0001")).toBe(3);
    expect(purchases).toHaveLength(1);
  });

  it("prévient le système de recommandation d'une rupture", async () => {
    stock.set("FS-0001", 2);
    await completed();
    expect(recoMock.notifyOutOfStock).toHaveBeenCalledWith(["FS-0001"]);
  });

  it("rembourse et annule tout si le stock ne suffit plus", async () => {
    stock.set("FS-0001", 1);
    expect((await completed()).status).toBe(200);
    expect(client.query).toHaveBeenLastCalledWith("ROLLBACK");
    expect(stripeMock.refunds.create).toHaveBeenCalledWith({ payment_intent: "pi_1" }, { idempotencyKey: "refund-cs_1" });
  });

  it("ignore une session non payée et les autres événements", async () => {
    await send("checkout.session.completed", { id: "cs_1", payment_status: "unpaid" });
    await send("checkout.session.expired", { id: "cs_1" });
    expect(stripeMock.checkout.sessions.retrieve).not.toHaveBeenCalled();
  });

  it("laisse remonter une erreur de base pour que Stripe renvoie l'événement", async () => {
    dbMock.connect.mockRejectedValue(new Error("db"));
    await expect(completed()).rejects.toThrow("db");
  });
});

describe("GET /api/orders/[id]", () => {
  it("refuse un visiteur non connecté", async () => {
    sessionMock.getSession.mockResolvedValue(null);
    expect((await getOrder(request("/api/orders/cs_1"), params("cs_1"))).status).toBe(401);
  });

  it("indique si la commande du villageois est confirmée", async () => {
    sessionMock.getSession.mockResolvedValue({ userId: "V-0322" });
    dbMock.query.mockResolvedValueOnce(result([])).mockResolvedValueOnce(result([{}]));
    expect(await (await getOrder(request("/api/orders/cs_1"), params("cs_1"))).json()).toEqual({ confirmed: false });
    expect(await (await getOrder(request("/api/orders/cs_1"), params("cs_1"))).json()).toEqual({ confirmed: true });
    expect(dbMock.query).toHaveBeenCalledWith(expect.stringContaining("user_id = $2"), ["cs_1", "V-0322"]);
  });
});
