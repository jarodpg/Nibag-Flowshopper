import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Racine du site (Web/nibag) : ce fichier est dans Web/nibag/tests/
const root = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  root,
  plugins: [react()],
  resolve: { alias: { "@": root } }, // même alias "@/..." que tsconfig.json
  test: {
    include: ["tests/unit/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    testTimeout: 20000,
    coverage: {
      provider: "v8",
      // Code testé en unitaire : la logique serveur et les composants.
      // Les pages (app/**/page.tsx) et le back office sont couverts par les tests end-to-end.
      include: ["lib/**", "app/api/**", "components/**"],
      reporter: ["text", "text-summary", "html"],
      // 60% de couverture minimale
      thresholds: { statements: 60, branches: 60, functions: 60, lines: 60 },
    },
  },
});
