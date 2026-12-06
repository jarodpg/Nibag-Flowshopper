import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Vide le DOM après chaque test de composant
afterEach(cleanup);


export const router = { push: vi.fn(), replace: vi.fn() };
export const searchParams = { value: new URLSearchParams() };

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => searchParams.value,
  useParams: () => ({}),
}));

export const cart = {
  value: { items: [], count: 0, total: 0 },
  add: vi.fn(async () => null),
  setQty: vi.fn(async () => null),
  remove: vi.fn(async () => null),
  refresh: vi.fn(),
};

vi.mock("@/components/CartContext", () => ({
  CartProvider: ({ children }: { children: React.ReactNode }) => children,
  useCart: () => ({ cart: cart.value, add: cart.add, setQty: cart.setQty, remove: cart.remove, refresh: cart.refresh }),
}));
