import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./a11y";

// Le back office est prévu pour l'équipe de Nook, sur ordinateur
test.skip(({ isMobile }) => isMobile, "back office testé sur ordinateur uniquement");

async function login(page: Page, id: string, password?: string) {
  await page.goto("/login");
  await page.getByLabel(/identifiant villageois/).fill(id);
  if (password) await page.getByLabel("Mot de passe").fill(password);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL("/");
}

test.describe("Back office", () => {
  test("refusé sans connexion : retour à l'accueil", async ({ page }) => {
    await page.goto("/backoffice");
    await expect(page).toHaveURL("/");
  });

  test("refusé à un villageois", async ({ page }) => {
    await login(page, "V-0001");
    await page.goto("/backoffice");
    await expect(page).toHaveURL("/");
  });

  test("un admin voit les statistiques et modifie un stock", async ({ page }) => {
    await login(page, "admin@nibag.test", "admin1234");

    await page.goto("/backoffice");
    await expect(page.getByText("Commandes").first()).toBeVisible();
    await expect(page.getByText(/Alertes : stock inférieur à 10/)).toBeVisible();

    // Modifier le stock de FS-0001, puis remettre la valeur d'origine
    await page.goto("/backoffice/products/edit/FS-0001");
    const stock = page.getByLabel("Stock");
    await expect(stock).not.toHaveValue("");
    const before = await stock.inputValue();
    for (const value of ["7", before]) {
      await stock.fill(value);
      await page.getByRole("button", { name: /Save|Enregistrer/ }).click();
      await expect(page).toHaveURL(/\/backoffice\/products$/);
      await page.goto("/backoffice/products/edit/FS-0001");
      await expect(stock).toHaveValue(value);
    }
  });

  test("toutes les vues du back-office sont accessibles", async ({ page }) => {
    await login(page, "admin@nibag.test", "admin1234");
    const views = [
      ["/backoffice", /Alertes : stock inférieur à 10/],
      ["/backoffice/products", "Coral Bay Gourmet Baguette 1 piece"],
      ["/backoffice/orders", "Commandes"],
      ["/backoffice/users", "V-0322"],
      ["/backoffice/users/show/V-0322", "Consentements"],
      ["/backoffice/events", "Flux de données vers le système de recommandation"],
      ["/backoffice/usage", "Recommandations : utilisation par fonctionnalité"],
    ] as const;
    for (const [path, text] of views) {
      await page.goto(path);
      await expect(page.getByText(text).first()).toBeVisible();
      await expectAccessible(page);
    }
  });
});
