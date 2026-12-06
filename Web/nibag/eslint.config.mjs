import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Rapports générés par les tests (voir tests/)
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
  // Exceptions : pages et routes longues ou avec beaucoup de cas à traiter
  {
    files: [
      "app/**/page.tsx",
      "app/**/page.jsx",
      "components/ProductDetail.tsx",
      "app/api/auth/login/route.ts",
      "app/api/bo/products/*/route.ts",
      "app/api/ia/cold_start/route.ts",
    ],
    rules: {
      "max-lines-per-function": "off",
      complexity: "off",
    },
  },
]);

export default eslintConfig;