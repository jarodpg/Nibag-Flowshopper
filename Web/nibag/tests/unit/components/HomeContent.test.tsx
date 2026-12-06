// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import HomeContent from "@/components/HomeContent";
import { searchParams } from "../../setup";

// Répond aux appels du site selon l'adresse demandée
const api = vi.fn(async (url: string) => {
  const data = url.startsWith("/api/categories")
    ? ["Baby", "Food"]
    : url.startsWith("/api/products")
      ? { items: [{ id: "FS-0001", name: "Baguette", category: "Food", price_bells: 173 }], total: 1, pages: 1 }
      : { user: null };
  return { ok: !url.startsWith("/api/auth"), json: async () => data };
});

afterEach(() => {
  vi.unstubAllGlobals();
  searchParams.value = new URLSearchParams();
});

describe("HomeContent", () => {
  it("accueil : bandeau, rayons et avantages", async () => {
    vi.stubGlobal("fetch", api);
    render(<HomeContent />);
    expect(await screen.findByText("Nos rayons")).toBeTruthy();
    expect(await screen.findByRole("button", { name: /Food/ })).toBeTruthy();
  });

  it("recherche : affiche les résultats demandés à l'API", async () => {
    vi.stubGlobal("fetch", api);
    searchParams.value = new URLSearchParams({ q: "baguette", page: "1" });
    render(<HomeContent />);
    expect(await screen.findByText("Baguette")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Résultats pour « baguette »" })).toBeTruthy();
    expect(api).toHaveBeenCalledWith("/api/products?q=baguette&page=1");
  });

  it("rayon : le titre est le nom du rayon", async () => {
    vi.stubGlobal("fetch", api);
    searchParams.value = new URLSearchParams({ category: "Food" });
    render(<HomeContent />);
    expect(await screen.findByRole("heading", { name: "Food" })).toBeTruthy();
  });
});
