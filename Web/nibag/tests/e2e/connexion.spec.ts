import { expect, test } from "@playwright/test";
import { expectAccessible } from "./a11y";

test.describe("Connexion", () => {
  test("un villageois legacy se connecte avec son identifiant seul", async ({ page }) => {
    await page.goto("/login");
    await expectAccessible(page);

    await page.getByLabel(/identifiant villageois/).fill("V-0322");
    await expect(page.getByLabel("Mot de passe")).toBeHidden(); // pas de mot de passe pour un identifiant
    await page.getByRole("button", { name: "Se connecter" }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByText("Compte legacy V-0322")).toBeVisible();
  });

  test("identifiant inconnu : message d'erreur", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/identifiant villageois/).fill("V-9999");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await expect(page.getByText("Identifiant ou mot de passe incorrect")).toBeVisible();
  });
});
