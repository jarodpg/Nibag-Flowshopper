# Architecture de Flowshopper

Ce document explique comment le site est construit : quelles sont les pièces, qui parle à qui, où sont rangées les données, et pourquoi nous avons fait ces choix. Il décrit l'état du code sur la branche `main` au 6 décembre 2026. Quand quelque chose n'est pas encore branché, nous le disons.

---

## 1. Vue d'ensemble

```mermaid
flowchart LR
    V["Navigateur<br/>(villageois)"]
    BO["Navigateur<br/>(back-office : analyste, admin)"]

    subgraph web["Conteneur web : Node.js, port 3000"]
        S["server.mjs<br/>(HTTP + WebSocket)"]
        N["Next.js<br/>pages + routes /api"]
    end

    DB[("PostgreSQL 17<br/>port 5432")]
    IA["API de recommandation<br/>FastAPI, port 8000"]
    ST["Stripe<br/>(mode test)"]
    CLI["Stripe CLI<br/>(relais des webhooks)"]

    V -- "HTTP" --> S
    BO -- "HTTP" --> S
    V <-. "WebSocket /ws/basket" .-> S
    BO <-. "WebSocket /ws/bo" .-> S
    S --> N
    N -- "SQL" --> DB
    N -- "événements, ruptures de stock" --> IA
    N -- "crée la session de paiement" --> ST
    V -- "paie sur la page Stripe" --> ST
    ST -- "checkout.session.completed" --> CLI
    CLI -- "POST /api/webhooks/stripe" --> N
```

Flowshopper est un seul site Next.js qui contient à la fois la boutique et le back-office de Nook. Il tourne dans un processus Node lancé par `server.mjs`, qui ajoute à Next.js ce qui lui manque : les WebSockets du temps réel. Toutes les données (catalogue, villageois, commandes, paniers, événements) sont dans une base PostgreSQL. L'équipe IA fournit à côté une API FastAPI qui sert les recommandations à partir des modèles entraînés. Le paiement passe par Stripe en mode test : le villageois paie sur la page de Stripe, et la commande n'est confirmée que lorsque Stripe nous prévient par un webhook. Tout se lance avec `docker compose up` (base, site, API IA, relais Stripe) et tout tourne en local, sans service externe à part Stripe.

---

## 2. Composants

| Composant | Rôle | Technologie | Responsable |
| --- | --- | --- | --- |
| Boutique | Accueil, recherche, rayons, fiche produit, panier, paiement, page de commande | Next.js 16 (App Router), React 19, Tailwind CSS 4 | Louis (LZ), Jarod (JPG) |
| Comptes | Inscription, connexion, déconnexion, pop-up des préférences après l'inscription | Routes `/api/auth/*`, JWT signé avec `jose`, mots de passe `bcryptjs` | Louis (LZ), Jarod (JPG) |
| Panier | Ajout, quantité, suppression, partagé entre les onglets | Routes `/api/basket/*`, `CartContext` (React) | Jarod (JPG) |
| Paiement | Création du paiement, réception du webhook, confirmation de la commande | Stripe Checkout, Stripe CLI, routes `/api/checkout` et `/api/webhooks/stripe` | Louis (LZ) |
| Back-office | Ventes et stock, commandes, fiche villageois, flux d'événements, usage des recommandations | Refine + Ant Design, routes `/api/bo/*` | Louis (LZ) |
| Événements | Réception des événements du site, filtre par consentement, envoi par lots à l'IA | Route `/api/events`, `lib/events.ts`, `lib/relay.ts` | Louis (LZ) |
| Temps réel | Prévenir le panier et le back-office qu'il faut se rafraîchir | `server.mjs` avec la librairie `ws` | Jarod (JPG), Louis (LZ) |
| Base de données | Stockage de toutes les données du site | PostgreSQL 17 (Docker), scripts d'init dans `db/` | Louis (LZ) |
| API de recommandation | Les 5 features de recommandation | Python, FastAPI, scikit-learn | Gabin (GH), équipe IA |
| Tests et CI | Tests unitaires, end-to-end, accessibilité, couverture | Vitest, Testing Library, Playwright, axe-core, GitHub Actions | Louis (LZ) |

---

## 3. Flux de données

### Navigation

Le villageois arrive sur une page Next.js. Les pages de la boutique sont des composants React côté navigateur, qui appellent nos routes `/api/...` (par exemple `/api/products?q=lait&page=2`). Chaque route lit PostgreSQL avec une requête SQL paramétrée (`$1`, `$2`…) et renvoie du JSON. Toute la recherche et la navigation par rayon se lisent dans l'adresse (`?q=`, `?category=`, `?page=`), ce qui permet de partager un lien ou d'utiliser le bouton « retour ».

### Recommandations

C'est le flux le moins avancé. L'API de l'équipe IA est prête et répond (voir la partie Performance), avec une route par feature :

| Feature | Route de l'API IA |
| --- | --- |
| Populaires et habituels | `GET /recommendations/trending_usual/{user_id}` |
| « N'oubliez pas… » | `GET /recommendations/buyagain/{user_id}` |
| Produits similaires | `GET /recommendations/similar/{product_id}` |
| « Choisi pour vous » | `GET /recommendations/recommanded_forY/{user_id}` |
| Cold start | `GET /recommendations/coldStart?diets=…&allergens=…&categories=…` |

**Le site n'appelle pas encore ces routes** : aucune recommandation n'est affichée dans la boutique pour l'instant. La boutique fonctionne donc entièrement sans recommandations, ce qui est aussi le comportement attendu quand l'API IA ne répond pas. Le site s'en sert pour deux choses seulement :
- savoir si l'API est en ligne (`GET /health`, affiché dans le back-office) ;
- lui signaler les produits en rupture de stock (`lib/reco.ts`).

Chaque appel à l'API IA a un délai maximum de 2 à 3 secondes (`AbortSignal.timeout`). Si l'API est lente ou éteinte, l'erreur est notée dans les logs et le site continue normalement.

### Événements

1. Le navigateur envoie un lot d'événements à `POST /api/events` (100 au maximum par lot), avec un identifiant de session.
2. La route relit les consentements du villageois dans la table `consents` : un événement de personnalisation (`product_viewed`, `added_to_cart`, `reco_clicked`…) n'est gardé que si le villageois a accepté la personnalisation, un événement d'analytics (`feature_used`) seulement s'il a accepté l'analytics. Sans consentement enregistré, tout est refusé.
3. Chaque événement est vérifié par rapport au contrat (`lib/events.ts`) : un type ou une feature inconnus le font passer au statut `rejected`, avec la raison.
4. Les événements valides sont enregistrés avec le statut `pending`, et la route répond tout de suite.
5. **Après** la réponse (`after()` de Next.js), `relayEvents` prend jusqu'à 200 événements `pending` ou `failed` et les envoie en un seul appel à l'API IA. Selon la réponse, ils passent en `sent`, `rejected` ou `failed` (et seront retentés au prochain lot).

Le back-office (vue « Flux de données ») affiche ces statuts. Comme l'envoi se fait après la réponse et par lots, une API IA lente ou en panne ne ralentit jamais la navigation.

Le circuit est en place côté serveur, mais deux morceaux manquent encore (voir « Limites connues ») : la boutique n'envoie pas encore d'événements, et aucun écran ne permet au villageois de donner ses consentements.

### Paiement

1. Sur la page panier, « Payer » appelle `POST /api/checkout`. La route relit le panier en base, vérifie le stock, puis crée une session Stripe Checkout avec l'identifiant du villageois.
2. Le villageois est redirigé vers la page de paiement de Stripe et paie avec une carte de test.
3. Stripe le renvoie sur `/commande/{id}`. À ce moment, **la commande n'est pas encore confirmée** : la page affiche « Paiement reçu, confirmation en cours… » et demande l'état de la commande toutes les 2 secondes.
4. En parallèle, Stripe envoie l'événement `checkout.session.completed`. En local, c'est le conteneur `stripe` (Stripe CLI) qui le relaie vers `POST /api/webhooks/stripe`.
5. La route vérifie la **signature** du webhook avec `STRIPE_WEBHOOK_SECRET`. Une signature invalide est refusée (HTTP 400).
6. Dans une seule transaction SQL :
   - l'identifiant de l'événement Stripe est inséré dans `stripe_events` ; s'il y était déjà, l'événement a déjà été traité et rien d'autre n'est fait (un webhook reçu deux fois ne crée pas deux commandes) ;
   - le stock de chaque produit est décrémenté, seulement s'il en reste assez ;
   - les lignes de la commande sont ajoutées dans `flowshopper_orders`, avec le numéro de commande suivant du villageois ;
   - le panier est vidé.
7. Si un produit n'est plus en stock entre-temps, la transaction est annulée et Stripe rembourse automatiquement le villageois.
8. Les produits arrivés à 0 sont signalés à l'API IA, le back-office est prévenu en temps réel, et la page de commande affiche « Merci ! Votre commande est confirmée. ».

### Temps réel

Next.js ne sait pas gérer les WebSockets dans ses routes. C'est pour ça que le site démarre avec `server.mjs` (`npm run dev` ou `npm start`) : ce petit serveur lance Next.js et ouvre les WebSockets sur le même port 3000.

Il y a deux canaux :

| Canal | Qui peut s'y connecter | Quand le serveur envoie un message |
| --- | --- | --- |
| `/ws/basket` | Un villageois connecté (cookie de session valide), sinon refus 401 | Après chaque modification réussie de **son** panier, à tous ses onglets et appareils |
| `/ws/bo` | Un analyste ou un admin (rôle relu en base), sinon refus 403 | Après chaque webhook Stripe, chaque modification dans le back-office et chaque lot d'événements reçu |

Le message est toujours le même : `refresh`. Il ne contient aucune donnée, il dit juste « ce que tu affiches a changé, relis-le ». Le navigateur recharge alors les données avec les routes HTTP habituelles. Cela évite d'avoir deux façons de lire les mêmes données, et cela garantit qu'un message WebSocket ne peut pas montrer à quelqu'un des données qu'il n'a pas le droit de voir.

Côté back-office, les messages reçus en rafale sont regroupés : la page attend 2 secondes, recharge une seule fois, puis annonce « Données mises à jour à 14:32 » dans une zone `aria-live="polite"`, pour que les lecteurs d'écran soient prévenus sans être inondés. Si la connexion tombe, elle se rouvre toute seule après 3 secondes.

---

## 4. Modèle de données

```mermaid
erDiagram
    flowshopper_users ||--o{ flowshopper_orders : "passe"
    flowshopper_users ||--o{ cart_items : "remplit"
    flowshopper_users ||--o| consents : "donne"
    flowshopper_users ||--o{ events : "génère"
    flowshopper_catalog ||--o{ flowshopper_orders : "est acheté dans"
    flowshopper_catalog ||--o{ cart_items : "est dans"
```

| Table | Contenu | Origine |
| --- | --- | --- |
| `flowshopper_catalog` | Les 896 produits : nom, rayon et sous-rayon, prix en clochettes, labels, allergènes, valeurs nutritionnelles, Nutri-Score, **stock** | CSV fourni (`db/init.sql.gz`) |
| `flowshopper_users` | Les villageois : préférences déclarées (régimes, allergènes, rayons préférés), email, mot de passe chiffré, prénom, nom, **rôle** (`villageois`, `analyste`, `admin`) | CSV fourni + `db/roles.sql` |
| `flowshopper_orders` | Une ligne par produit acheté dans une commande : villageois, numéro de commande, date, produit, quantité | CSV fourni + commandes payées sur le site |
| `cart_items` | Le panier de chaque villageois : un produit et sa quantité par ligne | `db/panier.sql` |
| `stripe_events` | Les webhooks Stripe déjà traités, pour ne jamais traiter deux fois le même | `db/paiement.sql` |
| `consents` | Les deux consentements de chaque villageois : personnalisation et analytics | `db/evenements.sql` |
| `events` | Les événements reçus du site, avec leur statut d'envoi à l'IA (`pending`, `sent`, `rejected`, `failed`) | `db/evenements.sql` |

Quelques choix à connaître :
- Dans `flowshopper_users`, les préférences sont stockées comme dans les CSV fournis : plusieurs valeurs séparées par `|` (par exemple `vegan|gluten_free`). C'est le format que lisent les modèles de l'IA, donc nous l'avons gardé tel quel.
- Les villageois de l'historique fourni gardent leur identifiant (`V-0322`). Leurs recommandations s'appuient donc sur leurs commandes passées. Un villageois qui s'inscrit reçoit un identifiant aléatoire (UUID) et commence sans historique.
- Pour une commande payée sur le site, `order_id` est l'identifiant de la session Stripe : on peut toujours retrouver le paiement à partir d'une commande.
- Les scripts de `db/` sont exécutés par PostgreSQL **uniquement quand la base est vide**, au premier démarrage du conteneur.

---

## 5. Choix techniques

### Un seul site Next.js pour la boutique, l'API et le back-office

- **Alternatives** : un front React séparé et une API Express ; un back-office dans un projet à part.
- **Pourquoi** : une seule application, un seul langage (TypeScript, avec encore deux fichiers en JavaScript) et un seul déploiement pour une équipe de deux ou trois personnes. Les routes `/api` partagent le même code d'accès à la base et la même session que les pages.
- **Limites** : le back-office et la boutique tombent ensemble si le processus s'arrête, et il faut un serveur custom pour les WebSockets (voir plus bas).

### La connexion

C'est le choix que le sujet nous demande de justifier explicitement. Il y a deux façons de se connecter :
- **Villageois de l'historique** : avec leur identifiant seul (par exemple `V-0322`), sans mot de passe. Le sujet l'autorise (« a username without a password »), et c'est indispensable pour que ces villageois retrouvent leurs commandes passées, donc leurs recommandations. Un compte `admin` ou `analyste` doit toujours donner son mot de passe, même avec un identifiant.
- **Nouveaux villageois** : email et mot de passe (8 caractères minimum), chiffré avec `bcrypt` avant d'être stocké.

La session est un **JWT** signé avec `SESSION_SECRET`, rangé dans un cookie `httpOnly` (inaccessible au JavaScript de la page) et `sameSite=lax`. Il dure 30 jours avec « se souvenir de moi », un jour sinon. Le rôle n'est **pas** dans le JWT : il est relu en base à chaque requête du back-office, pour qu'un retrait de droits soit immédiat.

- **Alternatives** : NextAuth / Auth.js (plus complet, mais beaucoup de configuration pour deux méthodes simples) ; des sessions stockées en base (révocables une par une, mais une requête SQL de plus à chaque page).
- **Pourquoi** : c'est simple, sans dépendance lourde, et suffisant pour le sujet, qui précise que la solidité de la connexion n'est pas évaluée.
- **Limites** : un JWT ne peut pas être révoqué avant son expiration ; l'identifiant seul ne protège pas un compte villageois de l'historique ; il n'y a pas de récupération de mot de passe.

### Le temps réel avec `server.mjs` et un message `refresh`

- **Alternatives** : un service WebSocket séparé dans un autre conteneur ; les Server-Sent Events ; redemander les données toutes les X secondes (*polling*).
- **Pourquoi** : le sujet impose les WebSockets. Les garder dans le même processus que Next.js permet de réutiliser le cookie de session et de savoir directement quand une route a modifié quelque chose, sans base de messages ni deuxième service. Le message `refresh` sans données évite de dupliquer la logique de lecture et les contrôles d'accès.
- **Limites** : il faut lancer le site avec `npm run dev` ou `npm start`, et plus avec `next dev`. La liste des connexions est en mémoire : avec plusieurs instances du site, un message ne toucherait que les onglets connectés à la même instance. Chaque `refresh` provoque une nouvelle requête HTTP par onglet.

### Le paiement avec Stripe Checkout et le webhook

- **Alternatives** : Stripe Payment Element intégré dans notre page ; considérer la commande payée dès le retour sur notre site.
- **Pourquoi** : la page hébergée par Stripe gère toute la saisie de carte, et nous n'avons aucune donnée de carte à protéger. Se fier au webhook, et pas au retour sur le site, est la seule façon sûre de savoir qu'un paiement a vraiment réussi (le villageois peut fermer l'onglet avant le retour). La table `stripe_events` et la transaction SQL garantissent qu'un même webhook ne crée qu'une commande.
- **Limites** : en local, il faut le conteneur Stripe CLI pour recevoir les webhooks ; une rupture de stock découverte au moment du webhook se termine par un remboursement plutôt que par un refus avant le paiement.

### Les événements : enregistrés d'abord, envoyés ensuite par lots

- **Alternatives** : envoyer chaque événement directement à l'API IA depuis le navigateur ou depuis la route.
- **Pourquoi** : en les enregistrant d'abord en base, aucun événement n'est perdu si l'IA est éteinte, la navigation n'attend jamais l'IA, et le back-office peut montrer ce qui a été envoyé, refusé ou en échec. `FOR UPDATE SKIP LOCKED` évite que deux envois simultanés prennent les mêmes événements.
- **Limites** : un lot n'est envoyé que lorsqu'un nouvel événement arrive ; les événements en échec attendent donc le lot suivant.

### Le back-office avec Refine et Ant Design

- **Alternatives** : des pages faites à la main avec Tailwind, comme la boutique.
- **Pourquoi** : Refine fournit les listes, la pagination, le tri et les formulaires d'édition à partir de simples routes REST. Cela nous a permis de nous concentrer sur les quatre vues demandées plutôt que sur les tableaux.
- **Limites** : deux systèmes de style coexistent dans le même site, et Ant Design 5 a besoin d'un correctif pour fonctionner avec React 19.

### PostgreSQL et Docker Compose

- **Alternatives** : SQLite ; lire directement les CSV.
- **Pourquoi** : le stock, les paniers et les commandes changent en même temps pour plusieurs villageois, et il faut des transactions fiables pour le paiement. Docker Compose permet de tout lancer sur une autre machine avec une seule commande, ce qu'exige le sujet.
- **Limites** : les tables importées des CSV n'ont ni clé primaire ni index (voir la partie Performance).

---

## 6. Performance

### Comment nous avons mesuré

- **Machine de l'équipe Web (Jarod)** : AMD Ryzen 7 7735HS (8 cœurs, 16 threads), 12 Go de RAM, Linux, Node.js 24, PostgreSQL 17 dans Docker.
- Site lancé en mode production (`npm run build` puis `npm start`), sur une base neuve remplie par les scripts de `db/` (896 produits, 1 000 villageois, 421 220 lignes de commandes).
- Chaque route est appelée 30 fois de suite avec `curl` (15 fois pour le back-office), après un premier appel d'échauffement. Nous gardons la médiane et le 95ᵉ percentile (p95 : 95 % des appels sont plus rapides).
- Mesures du 6 décembre 2026.

### Boutique

| Route | Médiane | p95 |
| --- | ---: | ---: |
| `GET /` (page d'accueil) | 2,0 ms | 3,1 ms |
| `GET /api/categories` | 3,8 ms | 5,8 ms |
| `GET /api/products` (liste, page 1) | 3,8 ms | 4,8 ms |
| `GET /api/products?q=milk` (recherche) | 4,1 ms | 5,0 ms |
| `GET /api/products/FS-0001` (fiche produit) | 3,2 ms | 4,6 ms |
| `GET /api/basket` | 3,5 ms | 4,7 ms |
| `POST /api/basket/items` (ajout au panier) | 9,3 ms | 11,5 ms |
| `DELETE /api/basket/items/FS-0001` | 4,3 ms | 6,8 ms |
| `POST /api/events` (lot de 10 événements) | 7,5 ms | 9,5 ms |

### Back-office

| Route | Médiane | p95 |
| --- | ---: | ---: |
| `GET /api/bo/stats` (ventes et stock) | **474,7 ms** | **489,2 ms** |
| `GET /api/bo/orders` (10 commandes) | 30,0 ms | 32,4 ms |
| `GET /api/bo/users/V-0322` (fiche villageois) | 22,7 ms | 26,0 ms |
| `GET /api/bo/products` (10 produits) | 4,6 ms | 5,4 ms |
| `GET /api/bo/users` (10 villageois) | 3,9 ms | 4,5 ms |
| `GET /api/bo/usage` | 4,2 ms | 5,3 ms |
| `GET /api/bo/events` (10 événements) | 4,1 ms | 4,9 ms |

### API de recommandation (équipe IA, mesurée sur la même machine)

| Route | Médiane | p95 |
| --- | ---: | ---: |
| `trending_usual/V-0322` | 1,5 ms | 2,1 ms |
| `buyagain/V-0322` | 1,4 ms | 2,0 ms |
| `similar/FS-0001` | 3,1 ms | 4,4 ms |
| `recommanded_forY/V-0322` | 1,5 ms | 2,5 ms |
| `coldStart?diets=vegan&allergens=milk&categories=Bakery` | 7,1 ms | 8,8 ms |

L'API IA met environ 4 secondes à démarrer, le temps de charger tous les modèles en mémoire, puis répond en quelques millisecondes : les recommandations sont calculées à l'avance.

### Ressources

| Processus | Mémoire |
| --- | ---: |
| Site (Node.js, mode production) | 167 Mo |
| API de recommandation (conteneur) | 242 Mo |

### Ce que ça nous dit

Toute la boutique répond en moins de 12 ms, recommandations comprises : le temps de réponse n'est pas un problème pour le villageois. Le seul point lent est la vue « Ventes et stock » du back-office (`/api/bo/stats`), autour de 475 ms. Elle fait des calculs sur les 421 220 lignes de commandes, et les tables importées des CSV n'ont aucun index. C'est la première optimisation à faire (index sur `flowshopper_orders`), et nous mesurerons à nouveau cette route après.

**Avant et après optimisation** : aucune optimisation n'a encore été faite, les chiffres ci-dessus sont donc l'état « avant ». Les mesures sur la machine de l'équipe IA restent aussi à faire, avec la même méthode.

---

## 7. Limites connues

- **Les recommandations ne sont pas affichées dans la boutique.** L'API IA répond, mais aucune page ne l'appelle encore. C'est le plus gros chantier restant.
- **La boutique n'envoie pas encore d'événements**, et **aucun écran ne recueille les consentements** : la table `consents` reste vide, donc `/api/events` ignorerait de toute façon les événements de personnalisation et d'analytics.
- **Le site et l'API IA ne sont pas encore alignés** : le site envoie les événements à `POST /events` et les ruptures de stock à `POST /stock/out`, mais l'API IA n'a pas ces routes (elle répond 404). Les événements finiraient en `failed`. Le contrat d'interface (`CONTRACT.md`) et le mock de l'API IA (le dossier `contract/`, utilisé par le service `ai-mock`) n'existent pas encore.
- **Le WebSocket du panier ne se reconnecte pas tout seul** après une coupure, contrairement à celui du back-office : il faut recharger la page.
- **Après la connexion, le panier n'est pas rechargé** : la page de login redirige sans recharger la page, donc le panier et son WebSocket n'apparaissent qu'au prochain rafraîchissement.
- **Pas de page profil ni de page « Mes données »** : les préférences ne se règlent qu'une fois, dans la pop-up qui suit l'inscription, et un villageois ne peut ni voir ni effacer ses données.
- **Le temps réel ne fonctionne qu'avec une seule instance du site**, puisque la liste des connexions est gardée en mémoire.
- **La vue « Ventes et stock » est lente** (environ 475 ms), faute d'index sur les commandes.
- **Les scripts de `db/` ne s'exécutent que sur une base vide** : une base créée avant l'ajout d'un script (par exemple les rôles ou les événements) ne le reçoit pas. Il faut alors recréer le volume (`docker compose down -v`), ce qui efface les données locales.
