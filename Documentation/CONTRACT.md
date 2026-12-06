# Contrat d'interface

## 1. Version

Version **1.0**, du 6 décembre 2026.

## 2. Historique des changements

| Version | Date | Changement | Décision |
| --- | --- | --- | --- |
| 1.0 | 2026-12-06 | Première version écrite : routes de l'API IA, événements, données des villageois, temps réel | [DECISIONS.md](DECISIONS.md), entrées du 4 au 6 décembre |

## 3. Profils utilisateurs

| Profil | Besoin |
| --- | --- |
| **Blathers**, voit à peine, utilise un lecteur d'écran | Des suggestions courtes, avec une raison lisible à voix haute |
| **K.K.**, tout au clavier | Que le site demande ses préférences au lieu de les deviner |
| **Tortimer**, se méfie des ordinateurs | Peu de suggestions, faciles à ignorer |

Le détail est dans [ACCESSIBILITY.md](ACCESSIBILITY.md#1-référence).

## 4. Événements envoyés par le site

Le site reçoit les événements sur `POST /api/events` (`{"session_id", "simulated", "events": [...]}`), vérifie le consentement, puis les transmet à l'IA par lots sur `POST /events`.

| Événement | Déclencheur | Contenu | Consentement |
| --- | --- | --- | --- |
| `reco_shown` / `reco_clicked` / `reco_added` / `reco_dismissed` | Une suggestion est affichée, ouverte, ajoutée au panier ou écartée | `{"type", "feature", "product_id"}` | Personnalisation |
| `product_viewed` | Ouverture d'une fiche produit | `{"type", "product_id"}` | Personnalisation |
| `added_to_cart` | Ajout au panier | `{"type", "product_id"}` | Personnalisation |
| `search` | Recherche | `{"type"}` | Personnalisation |
| `feature_used` | Utilisation d'une fonctionnalité du site | `{"type", "feature"}` | Statistiques |

## 5. API de recommandation

Toutes les routes acceptent `allergens=a|b` : les produits contenant un allergène déclaré sont retirés. Chaque produit renvoyé a la forme `{"product_id": "FS-0106", "reason": "Dans 10 de vos 10 dernières commandes"}`. Temps de réponse mesuré : moins de 10 ms. Le site abandonne après 2 à 3 s.

| Feature | Requête | Réponse | Erreurs |
| --- | --- | --- | --- |
| Populaires et habituels | `GET /recommendations/trending_usual/{user_id}` | `{"usuals": [...], "popular": [...]}` | Aucune : un inconnu reçoit les produits populaires |
| Buy it again | `GET /recommendations/buyagain/{user_id}` | `{"items": [...]}` | 404 si villageois inconnu |
| Recommandé pour vous | `GET /recommendations/recommanded_forY/{user_id}` | `{"items": [...]}` | 404 si villageois inconnu |
| Produits similaires | `GET /recommendations/similar/{product_id}` | `{"items": [...]}` | 404 si produit inconnu |
| Cold start | `GET /recommendations/coldStart?diets=&allergens=&categories=&k=5` | `{"items": [...]}` | Aucune |
| Tri des résultats de recherche | Pas encore défini | — | — |

## 6. Données des villageois

- **Identifiants :** les villageois de l'historique gardent leur identifiant (`V-0322`) et se connectent avec lui. Les produits sont identifiés par leur `id` du catalogue (`FS-0001`).
- **Nouveau villageois :** créé à l'inscription. Sans historique, le site utilise la route cold start.
- **Préférences :** régimes, allergènes et rayons préférés **déclarés** dans la pop-up de première visite ou dans « Mes données », stockés sous la forme `gluten|milk`.
- **Stock :** quand un paiement épuise un produit, le site envoie `POST /stock/out` avec `{"product_ids": [...]}`.
- **Effacement :** le site envoie `DELETE /users/{user_id}` au retrait du consentement de personnalisation ou à la suppression du compte.

`POST /events`, `POST /stock/out` et `DELETE /users/{id}` sont appelées par le site mais **pas encore codées côté IA**. Le site continue de fonctionner quand elles échouent.

## 7. Messages temps réel

| Canal | Qui l'écoute | Message | Reconnexion |
| --- | --- | --- | --- |
| `/ws/basket` | Le panier du villageois connecté | `refresh` après une modification de son panier | Aucune pour l'instant |
| `/ws/bo` | Le back-office (analyste, admin) | `refresh` après un paiement, une modification ou un événement | Automatique après 3 s |

Le message ne contient aucune donnée : la page recharge ce qu'il faut par l'API habituelle.

## 8. Mocks

- **Mock de l'API IA :** prévu dans `docker-compose.yml` (service `ai-mock`, Prism), à partir de `contract/openapi.yaml`, qui n'existe pas encore. En attendant, la vraie API tourne en local, et sa description à jour est générée par FastAPI sur http://localhost:8000/docs.
- **Côté site :** les tests unitaires simulent les réponses de l'IA (`tests/unit/lib/reco.test.ts`, `relay.test.ts`).
