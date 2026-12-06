// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Avantages from "@/components/Avantages";
import CategoryGrid from "@/components/CategoryGrid";
import Hero from "@/components/Hero";
import Pagination from "@/components/Pagination";
import Price from "@/components/Price";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import ProductList from "@/components/ProductList";

const color = ["#fff", "#000"];
const pain = { id: "FS-0001", name: "Baguette", category: "Food", price_bells: 173 };

describe("Price", () => {
  it("affiche le prix avec une clochette lisible par un lecteur d'écran", () => {
    render(<Price value="173" />);
    expect(screen.getByText("173")).toBeTruthy();
    expect(screen.getByLabelText("clochettes")).toBeTruthy();
  });
});

describe("ProductImage", () => {
  it("affiche l'image du produit, nommée avec son id", () => {
    render(<ProductImage id="FS-0001" name="Baguette" color={color} />);
    expect(screen.getByAltText("Baguette").getAttribute("src")).toContain("FS-0001.webp");
  });

  it("affiche l'initiale si l'image manque", () => {
    render(<ProductImage id="FS-9999" name="Baguette" color={color} big />);
    fireEvent.error(screen.getByAltText("Baguette"));
    expect(screen.queryByAltText("Baguette")).toBeNull();
    expect(screen.getByText("B")).toBeTruthy();
  });
});

describe("ProductCard", () => {
  it("mène à la fiche du produit", () => {
    render(<ProductCard product={pain} color={color} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/produit/FS-0001");
    expect(screen.getByText("Baguette")).toBeTruthy();
  });
});

describe("ProductList", () => {
  it("affiche le titre, le nombre et les produits", () => {
    render(<ProductList title="Food" total={1} items={[pain]} categories={["Food"]} />);
    expect(screen.getByRole("heading", { name: "Food" })).toBeTruthy();
    expect(screen.getByText("1 produits")).toBeTruthy();
    expect(screen.getByText("Baguette")).toBeTruthy();
  });

  it("propose de revenir à l'accueil quand rien ne correspond", () => {
    render(<ProductList title="Résultats" total={0} items={[]} categories={[]} />);
    expect(screen.getByText("Aucun produit ne correspond.")).toBeTruthy();
  });
});

describe("Pagination", () => {
  it("n'apparaît pas s'il n'y a qu'une page", () => {
    const { container } = render(<Pagination page={1} pages={1} onChange={() => {}} />);
    expect(container.innerHTML).toBe("");
  });

  it("change de page et désactive les boutons aux extrémités", () => {
    const onChange = vi.fn();
    render(<Pagination page={1} pages={3} onChange={onChange} />);
    expect(screen.getByText("← Précédent").hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByText("Suivant →"));
    expect(onChange).toHaveBeenCalledWith(2);
    expect(screen.getByText("Page 1 / 3")).toBeTruthy();
  });
});

describe("CategoryGrid", () => {
  it("affiche une tuile par rayon avec son image, cliquable", () => {
    const onCategory = vi.fn();
    render(<CategoryGrid categories={["Personal Care"]} onCategory={onCategory} />);
    const tile = screen.getByRole("button", { name: /Personal Care/ });
    expect(tile.querySelector("img")?.getAttribute("src")).toContain("personal-care.webp");
    fireEvent.click(tile);
    expect(onCategory).toHaveBeenCalledWith("Personal Care");
  });

  it("affiche les 2 premières lettres si l'image manque", () => {
    render(<CategoryGrid categories={["Pet"]} onCategory={() => {}} />);
    fireEvent.error(screen.getByRole("button").querySelector("img")!);
    expect(screen.getByText("Pe")).toBeTruthy();
  });
});

describe("Hero et Avantages", () => {
  it("le bandeau mène à tous les produits et au 1er rayon", () => {
    const onAll = vi.fn();
    const onCategory = vi.fn();
    render(<Hero firstCategory="Baby" onAllProducts={onAll} onCategory={onCategory} />);
    fireEvent.click(screen.getByText("Voir tous les produits"));
    fireEvent.click(screen.getByText("Baby"));
    expect(onAll).toHaveBeenCalled();
    expect(onCategory).toHaveBeenCalledWith("Baby");
  });

  it("affiche les 3 avantages", () => {
    render(<Avantages />);
    expect(screen.getByText("Drive gratuit")).toBeTruthy();
  });
});
