# Architecture

## 1. Vue d'ensemble

```mermaid
flowchart LR
    V["Navigateur<br/>(villageois, back-office)"]
    S["Site Next.js + server.mjs<br/>(HTTP + WebSocket, port 3000)"]
    DB[("PostgreSQL 17<br/>port 5432")]
    IA["API de recommandation<br/>FastAPI, port 8000"]
    ST["Stripe (mode test)"]
    CLI["Stripe CLI"]

    V <--> S
    S -- SQL --> DB
    S -- "recommandations, événements" --> IA
    S -- "session de paiement" --> ST
    ST -- webhook --> CLI --> S
```

Un seul site Next.js contient la boutique, les routes API et le back-office. Il est lancé par `server.mjs`, qui ajoute les WebSockets du temps réel. Toutes les données sont dans PostgreSQL. L'équipe IA fournit une API FastAPI qui sert les recommandations. Le paiement passe par Stripe en mode test, et la commande n'est confirmée qu'à la réception du webhook. Tout se lance avec Docker Compose, en local.

## 2. Composants

| Composant | Rôle | Technologie | Responsable |
| --- | --- | --- | --- |
| Boutique | Accueil, recherche, rayons, fiche produit, page de commande | Next.js 16, React 19, Tailwind 4 | LZ, JPG |
| Comptes | Inscription, connexion, menu du compte | JWT (`jose`), `bcryptjs` | LZ, JPG |
| Données personnelles | Pop-up de première visite, page « Mes données » | Routes `/api/me/*` | LZ, JPG |
| Panier | Ajout, quantité, suppression, synchronisé entre onglets | Routes `/api/basket/*`, `CartContext` | JPG |
| Paiement | Paiement et confirmation de commande | Stripe Checkout, Stripe CLI | LZ |
| Back-office | Statistiques, commandes, produits, villageois, flux, usage | Refine, Ant Design | LZ |
| Événements | Réception, consentement, envoi à l'IA par lots | Route `/api/events` | LZ |
| Temps réel | Prévenir le panier et le back-office | `server.mjs`, `ws` | JPG, LZ |
| Base de données | Toutes les données du site | PostgreSQL 17, scripts `db/` | LZ |
| API de recommandation | Les 5 features | Python, FastAPI, scikit-learn | GH, JPG |

## 3. Flux de données

**Navigation :** les pages appellent les routes `/api/...`, qui lisent PostgreSQL avec des requêtes paramétrées. La recherche et les rayons sont dans l'adresse (`?q=`, `?category=`, `?page=`).

**Recommandations :** l'API IA a une route par feature (voir [CONTRACT.md](CONTRACT.md#5-api-de-recommandation)). Chaque appel est abandonné après 2 à 3 s. **Repli :** si l'IA ne répond pas, la page s'affiche sans suggestions. Aujourd'hui, la boutique n'affiche pas encore les suggestions.

**Événements :** la page envoie un lot à `/api/events`. Le serveur garde seulement les événements autorisés par le consentement, les enregistre, puis les envoie à l'IA par paquets de 200. Ceux qui échouent sont renvoyés plus tard. Ils sont effacés après 13 mois.

**Paiement :**
1. « Payer » crée une session Stripe à partir du panier.
2. Le villageois paie sur la page de Stripe.
3. Stripe envoie le webhook, relayé en local par la Stripe CLI.
4. Le site vérifie la signature, puis, dans une seule transaction : enregistre l'événement (pour ne jamais le traiter deux fois), décrémente le stock, crée la commande et vide le panier.
5. Si le stock manque, le villageois est remboursé.

**Temps réel :** deux WebSockets, `/ws/basket` (le panier du villageois) et `/ws/bo` (le back-office). Le serveur envoie seulement `refresh`, et la page recharge ses données par l'API.

## 4. Modèle de données

```mermaid
erDiagram
    flowshopper_users ||--o{ flowshopper_orders : passe
    flowshopper_users ||--o{ cart_items : remplit
    flowshopper_users ||--o| consents : donne
    flowshopper_users ||--o{ events : génère
    flowshopper_catalog ||--o{ flowshopper_orders : "acheté dans"
    flowshopper_catalog ||--o{ cart_items : "est dans"
```

| Table | Contenu |
| --- | --- |
| `flowshopper_catalog` | Les 896 produits, avec stock et allergènes |
| `flowshopper_users` | Villageois, préférences déclarées (`vegan|gluten_free`), rôle |
| `flowshopper_orders` | Une ligne par produit commandé |
| `cart_items` | Le panier de chaque villageois |
| `consents` | Personnalisation et statistiques, par villageois |
| `events` | Événements et leur statut d'envoi à l'IA |
| `stripe_events` | Webhooks Stripe déjà traités |

## 5. Choix techniques

| Choix | Alternatives | Pourquoi | Limites |
| --- | --- | --- | --- |
| **Connexion :** identifiant seul (`V-0322`) pour les villageois de l'historique, email et mot de passe pour les nouveaux, mot de passe toujours exigé pour le personnel. Session en JWT dans un cookie `httpOnly` | NextAuth, sessions en base | Simple, et les villageois retrouvent leurs commandes passées | Un JWT ne se révoque pas avant expiration, pas de récupération de mot de passe |
| Un seul site Next.js | Front et API séparés | Un langage, un déploiement | Boutique et back-office tombent ensemble |
| WebSocket dans `server.mjs`, message `refresh` | Service séparé, polling | Réutilise la session, aucune donnée dans le WebSocket | Une seule instance du site possible |
| Stripe Checkout + webhook | Paiement intégré à la page | Aucune donnée de carte chez nous, confirmation fiable | Il faut la Stripe CLI en local |
| Événements stockés puis envoyés par lots | Envoi direct à l'IA | Rien n'est perdu si l'IA est arrêtée | Envoi seulement à l'arrivée d'un nouveau lot |
| Refine + Ant Design pour le back-office | Pages faites à la main | Listes, tri et formulaires prêts | Deux systèmes de style dans le site |
| PostgreSQL + Docker Compose | SQLite, lire les CSV | Transactions pour le paiement, lancement en une commande | Tables importées sans index |

## 6. Performance

Mesures sur la machine de l'équipe Web (Ryzen 7 7735HS, 12 Go de RAM), site en mode production, médiane sur 30 appels :

| Partie | Temps de réponse |
| --- | --- |
| Boutique (pages, produits, panier, événements) | 2 à 9 ms |
| Back-office, sauf statistiques | 4 à 30 ms |
| Back-office, statistiques | **475 ms** (calcul sur 421 220 commandes, sans index) |
| API de recommandation | 1 à 7 ms, démarrage en 4 s |

| Processus | Mémoire |
| --- | --- |
| Site | 167 Mo |
| API de recommandation | 242 Mo |

**Avant et après optimisation :** aucune optimisation n'a encore été faite, ces chiffres sont l'état « avant ». La première à faire est un index sur `flowshopper_orders`. Les mesures sur la machine de l'équipe IA restent à faire.

## 7. Limites connues

- La boutique n'affiche pas encore les recommandations et n'envoie pas encore d'événements.
- L'API IA n'a pas encore les routes `POST /events`, `POST /stock/out` et `DELETE /users/{id}`, appelées par le site.
- Le WebSocket du panier ne se reconnecte pas tout seul après une coupure.
- La vue « Statistiques » du back-office est lente (475 ms).
- Les scripts de `db/` ne s'exécutent que sur une base vide.
