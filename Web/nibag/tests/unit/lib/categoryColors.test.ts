import { describe, expect, it } from "vitest";
import { colorOf } from "@/lib/categoryColors";

describe("colorOf", () => {
  const categories = ["Baby", "Food", "Pet"];

  it("donne une couleur différente par rayon", () => {
    expect(colorOf("Baby", categories)).not.toEqual(colorOf("Food", categories));
  });

  it("donne toujours la même couleur au même rayon", () => {
    expect(colorOf("Pet", categories)).toEqual(colorOf("Pet", categories));
  });

  it("utilise la 1re couleur pour un rayon inconnu", () => {
    expect(colorOf("Inconnu", categories)).toEqual(colorOf("Baby", categories));
  });

  it("reboucle sur la palette quand il y a beaucoup de rayons", () => {
    const many = Array.from({ length: 10 }, (_, i) => `R${i}`);
    expect(colorOf("R7", many)).toEqual(colorOf("R0", many));
  });
});
