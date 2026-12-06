// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Header from "@/components/Header";
import { router } from "../../setup";

// Réponse de /api/auth/me
const me = (user: object | null) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: !!user, json: async () => ({ user }) }));

afterEach(() => vi.unstubAllGlobals());

describe("Header", () => {
  it("propose de se connecter si personne n'est connecté", async () => {
    me(null);
    render(<Header categories={["Food"]} activeCategory="" />);
    expect(await screen.findByText("Se connecter")).toBeTruthy();
  });

  it("affiche le prénom de l'utilisateur connecté", async () => {
    me({ id: "u1", firstName: "Louis" });
    render(<Header categories={[]} activeCategory="" />);
    expect(await screen.findByText("Louis")).toBeTruthy();
  });

  it("affiche « Compte legacy » pour un villageois sans prénom", async () => {
    me({ id: "V-0322", firstName: null });
    render(<Header categories={[]} activeCategory="" />);
    expect(await screen.findByText("Compte legacy V-0322")).toBeTruthy();
  });

  it("lance la recherche", async () => {
    me(null);
    render(<Header categories={[]} activeCategory="" />);
    fireEvent.change(screen.getByPlaceholderText(/Rechercher/), { target: { value: "lait" } });
    fireEvent.click(screen.getByText("Rechercher"));
    expect(router.push).toHaveBeenCalledWith("/?q=lait");
  });

  it("met en avant le rayon actif", () => {
    me(null);
    render(<Header categories={["Food", "Pet"]} activeCategory="Pet" />);
    expect(screen.getByText("Pet").className).toContain("underline");
    expect(screen.getByText("Food").getAttribute("href")).toBe("/?category=Food");
  });
});
