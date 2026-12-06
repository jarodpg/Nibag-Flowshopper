import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./a11y";

async function newVillager(page: Page) {
  const email = `rgpd-${Date.now()}-${Math.random().toString(36).slice(2)}@nibag.test`;
  const res = await page.request.post("/api/auth/register", {
    data: { email, password: "motdepasse1!", firstName: "Test" },
  });
  expect(res.status()).toBe(201);
}

test.describe("RGPD", () => {
  test("politique de confidentialité et inscription accessibles", async ({ page }) => {
    await page.goto("/confidentialite");
    await expectAccessible(page);
    await expect(page.getByRole("link", { name: "« Mes données »" })).toHaveAttribute("href", "/mes-donnees");

    await page.goto("/register");
    await expectAccessible(page);
    await expect(page.getByRole("link", { name: "confidentialité" })).toHaveAttribute("href", "/confidentialite");
  });

  test("première visite : rien n'est coché, refuser est aussi simple qu'accepter", async ({ page }) => {
    await newVillager(page);
    await page.goto("/");

    const dialog = page.getByRole("dialog", { name: "Bienvenue sur nibag" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("checkbox", { name: /Suggestions personnalisées/ })).not.toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: /Statistiques d'utilisation/ })).not.toBeChecked();
    await expectAccessible(page);

    await dialog.getByRole("button", { name: "Continuer sans rien partager" }).click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await page.getByRole("button", { name: /Test/ }).click();
    await expect(page.getByRole("link", { name: "Mes données" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: "Mes données" })).toBeHidden();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("Mes données : modifier ses choix, exporter, supprimer son compte", async ({ page }) => {
    await newVillager(page);
    await page.request.put("/api/me/consents", { data: { personalization: false, analytics: false } });
    await page.goto("/mes-donnees");
    await expect(page.getByRole("heading", { name: "Mes données" })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("checkbox", { name: /Suggestions personnalisées/ }).check();
    await page.getByText("Moutarde", { exact: true }).click();
    await page.getByRole("button", { name: "Enregistrer mes choix" }).click();
    await expect(page.getByText(/Vos choix sont enregistrés/)).toBeVisible();
    await page.reload();
    await expect(page.getByRole("checkbox", { name: /Suggestions personnalisées/ })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Moutarde" })).toBeChecked();

    const exported = await (await page.request.get("/api/me/export")).json();
    expect(exported.account.declared_allergens).toBe("mustard");
    expect(exported.consents.personalization).toBe(true);

    page.once("dialog", (confirm) => confirm.accept());
    await page.getByRole("button", { name: "Supprimer mon compte" }).click();
    await expect(page).toHaveURL("/");
    expect((await page.request.get("/api/auth/me")).status()).toBe(401);
  });

  test("le menu du compte permet de se déconnecter", async ({ page }) => {
    await newVillager(page);
    await page.request.put("/api/me/consents", { data: { personalization: false, analytics: false } });
    await page.goto("/");
    await page.getByRole("button", { name: /Test/ }).click();
    await expect(page.getByRole("link", { name: "Back-office" })).toBeHidden();
    await expectAccessible(page);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();
  });
});
