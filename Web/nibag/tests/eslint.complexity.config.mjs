// Configuration ESLint utilisée UNIQUEMENT pour mesurer la complexité .
// Elle réutilise la config du projet et ajoute deux règles en avertissement :
//   - complexity : complexité cyclomatique maximale par fonction
//   - max-lines-per-function : longueur maximale d'une fonction
// Le nombre d'avertissements autorisés (script "complexity" de package.json) ne doit que baisser.
import base from "../eslint.config.mjs";

const config = [
  ...base,
  {
    files: ["app/**/*.{ts,tsx,js,jsx}", "components/**/*.{ts,tsx,js,jsx}", "lib/**/*.{ts,tsx}"],
    rules: {
      complexity: ["warn", 10],
      "max-lines-per-function": ["warn", { max: 80, skipComments: true, skipBlankLines: true }],
    },
  },
];

export default config;
