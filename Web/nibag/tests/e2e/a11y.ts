import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// Vérifie la page avec axe (règles WCAG 2.1 niveaux A et AA) : la liste des problèmes doit être vide
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const problems = violations.map((v) => `${v.id} (${v.impact}) : ${v.help} — ${v.nodes.length} élément(s)`);
  expect(problems, "problèmes d'accessibilité").toEqual([]);
}
