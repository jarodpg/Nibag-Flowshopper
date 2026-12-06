import { defineConfig, devices } from "@playwright/test";

// Tests end-to-end : le vrai site, sur la petite base de test (tests/fixtures/ci-seed.sql).
// En local : `npm run test:e2e:db` démarre cette base sur le port 5433, puis `npm run test:e2e`.
const PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  outputDir: "../test-results",
  reporter: [["list"], ["html", { outputFolder: "../playwright-report", open: "never" }]],
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  // Le sujet demande les parcours sur ordinateur ET sur un écran de téléphone
  projects: [
    { name: "ordinateur", use: { ...devices["Desktop Chrome"] } },
    { name: "telephone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // En CI le site est déjà construit (npm run build) ; en local on utilise le mode dev
    command: process.env.CI ? `npx next start -p ${PORT}` : `npx next dev -p ${PORT}`,
    cwd: "..",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      DATABASE_URL: process.env.DATABASE_URL ?? "postgresql://test:test@localhost:5433/test",
      SESSION_SECRET: process.env.SESSION_SECRET ?? "secret-de-test-pour-les-tests-e2e",
    },
  },
});
