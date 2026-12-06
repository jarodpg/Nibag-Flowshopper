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
