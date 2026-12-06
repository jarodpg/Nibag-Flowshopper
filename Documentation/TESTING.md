# Tests

## 1. Stratégie

| Niveau | Outil | Ce qu'on teste | Pourquoi |
| --- | --- | --- | --- |
| Unitaire | Vitest | La logique : routes API, droits d'accès, RGPD, paiement | Rapide, et chaque cas limite peut être essayé |
| End-to-end | Playwright | Les parcours complets dans un vrai navigateur | C'est ce que vit le villageois |
| Manuel | Un humain | Vrai téléphone, lecteur d'écran | Un robot ne juge pas si c'est compréhensible |

## 2. Tests unitaires

149 tests dans `Web/nibag/tests/unit/` :
- **Connexion :** villageois par identifiant, mot de passe du personnel, session falsifiée refusée.
- **Back-office :** droits analyste / admin, villageois pseudonymisés, modification du stock.
- **Paiement :** signature du webhook, événement reçu deux fois traité une fois, remboursement si stock manquant.
- **RGPD :** consentements, préférences, export et suppression du compte.
- **Événements :** consentement vérifié, format contrôlé, envoi à l'IA, effacement après 13 mois.
- **Composants :** en-tête, catalogue, fiche produit.

## 3. Tests end-to-end

Chaque parcours tourne sur deux tailles d'écran : **ordinateur** (Chrome) et **téléphone** (Pixel 7). Ils utilisent une petite base PostgreSQL de test (`tests/fixtures/ci-seed.sql`), pas de mock.

| Parcours | Écrans |
| --- | --- |
| Accueil, rayon, recherche, fiche produit, rupture de stock | Les deux |
| Connexion d'un villageois, identifiant inconnu | Les deux |
| Pop-up de première visite, « Mes données », déconnexion | Les deux |
| Back-office : refusé sans droits, un admin modifie un stock | Ordinateur |

## 4. Vérifications d'accessibilité

- **Automatiques :** axe (WCAG 2.1 A et AA) sur 12 pages ou états pendant les tests end-to-end, donc à chaque CI. Un seul problème fait échouer le test.
- **Manuelles :** voir [ACCESSIBILITY.md](ACCESSIBILITY.md#3-tests-au-lecteur-décran).

## 5. Couverture

- **Seuil : 60 %**, le minimum du sujet. Il est mesuré sur la logique (`lib/`, `app/api/`, `components/`) ; les pages sont couvertes par les tests end-to-end.
- **Actuel :** 74,9 % des lignes.
- **Partie la moins couverte :** les routes du panier (`app/api/basket/items`) et le temps réel (`CartContext.tsx`, `useLiveRefresh.ts`), à 0 %.

## 6. Intégration continue

À chaque pull request et à chaque push sur `main` :
1. Lint, puis complexité, puis tests unitaires avec couverture, puis build.
2. Tests end-to-end sur ordinateur et téléphone.
3. Tests de l'IA (`IA/tests/`), ignorés tant que le dossier n'existe pas.

Une étape rouge bloque la fusion.

## 7. Vérifications manuelles

| Vérification | Quand | Par qui | Résultat |
| --- | --- | --- | --- |
| Parcours sur un vrai smartphone | Pas encore fait | — | — |
| Parcours au lecteur d'écran | Voir [ACCESSIBILITY.md](ACCESSIBILITY.md#3-tests-au-lecteur-décran) | — | — |

## 8. Lancer les tests

Depuis `Web/nibag` :

| Tests | Commande |
| --- | --- |
| Unitaires + couverture | `npm test` |
| End-to-end | `npx playwright install chromium` (une fois), `npm run test:e2e:db`, puis `npm run test:e2e` |
| Tout ce que fait la CI | `npm run check` |
