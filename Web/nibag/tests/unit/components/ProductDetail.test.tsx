// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ProductDetail, { type ProductFull } from "@/components/ProductDetail";

const product: ProductFull = {
  id: "FS-0001",
  name: "Coral Bay Baguette 1 piece",
  brand: "Coral Bay",
  category: "Food",
  subcategory: "Bakery",
  size: "1",
  unit: "piece",
  price_bells: 173,
  unit_price_bells: 173,
  unit_price_basis: "piece",
  stock: 59,
  description: "Une longue baguette dorée.",
  labels: ["Vegan", "Local"],
  allergens: "gluten",
  nutriscore: "a",
  energy_kcal: 250,
  fat_g: 1,
  sugars_g: 2,
  salt_g: 1.2,
  protein_g: 8,
};
const color = ["#fff", "#000"];

describe("ProductDetail", () => {
  it("affiche toutes les infos du produit", () => {
    render(<ProductDetail product={product} formats={[]} color={color} />);
    expect(screen.getByRole("heading", { name: product.name })).toBeTruthy();
    expect(screen.getByText("Une longue baguette dorée.")).toBeTruthy();
    expect(screen.getByText("gluten")).toBeTruthy();
    expect(screen.getByText("Vegan, Local")).toBeTruthy();
    expect(screen.getByText("En stock (59)")).toBeTruthy();
  });

  it("signale une rupture de stock", () => {
    render(<ProductDetail product={{ ...product, stock: 0 }} formats={[]} color={color} />);
   
    expect(screen.getAllByText("Rupture de stock")).toHaveLength(2);
    expect(screen.getByRole("button", { name: /Rupture de stock/ }).hasAttribute("disabled")).toBe(true);
  });

  it("propose les autres formats, le format affiché étant marqué", () => {
    const formats = [
      { id: "FS-0001", size: "1", unit: "piece", price_bells: 173 },
      { id: "FS-0002", size: "2", unit: "piece", price_bells: 300 },
    ];
    render(<ProductDetail product={product} formats={formats} color={color} />);
    const current = document.querySelector("[aria-current]");
    expect(current?.getAttribute("href")).toBe("/produit/FS-0001");
    expect(document.querySelector('a[href="/produit/FS-0002"]')).toBeTruthy();
  });

  it("n'affiche pas le choix du format s'il n'y en a qu'un", () => {
    render(<ProductDetail product={product} formats={[]} color={color} />);
    expect(document.querySelector("[aria-current]")).toBeNull();
  });
});
