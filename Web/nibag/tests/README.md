# Tests du site

Tout ce qui concerne les tests est dans ce dossier. Seuls deux fichiers sont ailleurs, car les outils l'imposent :
`.github/workflows/ci.yml` (la CI) et `package.json` (les scripts et les dépendances).

| Dossier / fichier | Rôle |
|---|---|
| `unit/` | tests unitaires (Vitest) : `lib/`, routes `app/api/`, composants |
| `e2e/` | parcours complets (Playwright) sur ordinateur et téléphone, avec contrôle d'accessibilité (axe) |
| `fixtures/ci-seed.sql` | petite base de test : 10 produits, 3 villageois legacy, 1 admin (`admin@nibag.test` / `admin1234`) |
| `vitest.config.mts` | config des tests unitaires ; la couverture doit rester ≥ 60 % (exigence du sujet) |
| `playwright.config.ts` | config des tests end-to-end (projets `ordinateur` et `telephone`) |
| `eslint.complexity.config.mjs` | complexité ≤ 10 et fonctions ≤ 80 lignes (repris de Code Wash) |
| `setup.ts`, `unit/helpers.ts` | outils communs : faux routeur Next, fausse base, fausse session |

## Lancer les tests (depuis `Web/nibag`)

| Commande | Ce qu'elle fait |
|---|---|
| `npm test` | tests unitaires + couverture (rapport HTML : `coverage/index.html`) |
| `npm run test:watch` | tests unitaires relancés à chaque modification |
| `npm run test:e2e:db` | démarre la base de test (Docker, port 5433) — à faire une fois |
| `npm run test:e2e` | tests end-to-end (lance le site tout seul sur le port 3100) |
| `npm run complexity` | contrôle de complexité |
| `npm run check` | tout ce que fait la CI (lint, complexité, tests unitaires, build) |

Première fois : `npx playwright install chromium` pour installer le navigateur des tests end-to-end.
Arrêter la base de test : `docker stop nibag-test-db`.

| Job | Étapes |
|---|---|
| `web` | lint → complexité → tests unitaires + couverture → build |
| `e2e` | base PostgreSQL jetable remplie avec `fixtures/ci-seed.sql` → build → Playwright (ordinateur + téléphone) |
| `ia` | `pytest IA/tests` dès que l'équipe IA crée ce dossier (ignoré sinon) |
