import { expect, test } from "@playwright/test";
import { expectAccessible } from "./a11y";

test.describe("Catalogue", () => {
  test("accueil : rayons, puis un rayon", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Nos rayons" })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("main").getByRole("button", { name: /Food/ }).click();
    await expect(page).toHaveURL(/category=Food/);
    await expect(page.getByRole("heading", { name: "Food" })).toBeVisible();
  });

  test("recherche → fiche produit", async ({ page }) => {
    await page.goto("/");
    await page.getByPlaceholder(/Rechercher/).fill("baguette");
    await page.getByRole("button", { name: "Rechercher" }).click();

    await expect(page.getByText("2 produits")).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("link", { name: /Coral Bay Gourmet Baguette/ }).click();
    await expect(page).toHaveURL(/\/produit\/FS-0001/);
    await expect(page.getByRole("heading", { name: /Coral Bay Gourmet Baguette/ })).toBeVisible();
    await expect(page.getByText(/En stock/)).toBeVisible();
    await expectAccessible(page);
  });

  test("changer de format sur la fiche produit", async ({ page }) => {
    await page.goto("/produit/FS-0080");
    const other = page.locator('a[href="/produit/FS-0081"]');
    await expect(page.locator("[aria-current]")).toHaveAttribute("href", "/produit/FS-0080");
    await other.click();
    await expect(page).toHaveURL(/\/produit\/FS-0081/);
  });

  test("produit en rupture de stock", async ({ page }) => {
    await page.goto("/produit/FS-0014");
    await expect(page.getByRole("button", { name: "Rupture de stock" })).toBeDisabled();
  });
});
