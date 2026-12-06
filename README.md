# nibag · Flowshopper

**L'épicerie en ligne qui connaît ses villageois.**

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22+-5FA04E?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.165-009688?logo=fastapi&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.9-F7931E?logo=scikitlearn&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-mode_test-635BFF?logo=stripe&logoColor=white)
![Docker](https://img.shields.io/badge/Docker_Compose-v2-2496ED?logo=docker&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-5-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-1.65-2EAD33?logo=playwright&logoColor=white)

---

## Sommaire

1. [Présentation](#1-présentation)
2. [Prérequis](#2-prérequis)
3. [Installation](#3-installation)
4. [Configuration](#4-configuration)
5. [Lancement](#5-lancement)
6. [Tests](#6-tests)
7. [Documentation](#7-documentation)
8. [Équipe](#8-équipe)

---

## 1. Présentation

### Le but du projet

Tom Nook ouvre une épicerie en ligne pour les villageois de son île. Problème : ils ne sont pas très à l'aise avec l'informatique. Certains voient mal, d'autres n'utilisent que le clavier, beaucoup se perdent parmi les centaines de produits.

L'idée de nibag (le nom de notre boutique) est de leur éviter de parcourir tout le catalogue : le site leur propose les quelques produits qui comptent pour eux. Ce qu'ils achètent d'habitude, ce qu'ils risquent d'oublier, ce qui pourrait remplacer un produit en rupture, ce qui pourrait leur plaire. Le tout doit rester honnête (pas de produits mis en avant pour faire du chiffre), respectueux de leurs données, et tourner **entièrement en local**, sans service d'IA externe.

Le projet est fait par deux équipes qui livrent **un seul produit** :
- **l'équipe IA** construit le système de recommandation à partir du catalogue et de l'historique d'achats fournis ;
- **l'équipe Web** construit la boutique autour de ces recommandations : catalogue, panier, paiement, comptes, données personnelles et back-office pour Nook.

Le parcours de référence doit marcher **avec et sans** les recommandations : chercher des produits, les comparer, remplir son panier, refaire un panier habituel et payer.

### Ce que contient le dépôt

| Dossier / fichier | Ce qu'on y trouve | Équipe |
| --- | --- | --- |
| `Web/nibag/` | Le site Next.js : boutique, back-office, routes API, serveur temps réel (`server.mjs`), tests | Web |
| `IA/*.ipynb` | Les notebooks des 5 features de recommandation (entraînement, évaluation, export des modèles) | IA |
| `IA/API/` | L'API FastAPI qui sert les recommandations au site | IA |
| `IA/models/` | Les modèles entraînés, déjà inclus dans le dépôt (23 Mo), et `params.json`, les réglages lus par l'API. Voir [Obtenir les modèles](#obtenir-les-modèles) | IA |
| `IA/Documentation/` | Une doc par feature de recommandation, avec la comparaison des approches | IA |
| `Data/` | Les CSV fournis : catalogue (896 produits), villageois (1 000), historique d'achats (421 220 lignes) | Commun |
| `db/` | Les scripts qui créent et remplissent la base PostgreSQL au premier démarrage | Web |
| `simulator/` | Le simulateur de trafic : des villageois fictifs qui visitent la boutique | Web |
| `docker-compose.yml` | Lance tout le projet : base, site, API IA, relais Stripe | Commun |
| `.github/workflows/ci.yml` | L'intégration continue (lint, tests, couverture, build, tests end-to-end) | Web |
| `.env.example` | Le modèle du fichier de configuration | Commun |

### Comment les morceaux s'emboîtent

```
Navigateur ──HTTP + WebSocket──► Site Next.js (port 3000) ──SQL──► PostgreSQL (port 5432)
                                        │
                                        ├──► API de recommandation (port 8000)
                                        └──► Stripe (mode test) ◄── webhooks relayés par la Stripe CLI
```

Le détail (flux de données, modèle de données, choix techniques, performances) est dans [`Documentation/ARCHITECTURE.md`](Documentation/ARCHITECTURE.md).

### Les 5 features de recommandation

| Feature | Ce que voit le villageois | Notebook | Doc |
| --- | --- | --- | --- |
| Populaires et habituels | « Populaire sur l'île », « Vos produits habituels » | `IA/trending_usuals.ipynb` | [trending_usuals.md](IA/Documentation/trending_usuals.md) |
| Buy it again | « N'oubliez pas… » à l'ouverture du magasin | `IA/Buy_It_again.ipynb` | [buy_it_again.md](IA/Documentation/buy_it_again.md) |
| Produits similaires | « Vous aimerez aussi… », « Remplacer par… » | `IA/Similar_Product.ipynb` | [similar_products.md](IA/Documentation/similar_products.md) |
| Recommandé pour vous | « Choisi pour vous » | `IA/Recommanded_For_You.ipynb` | [recommended_for_you.md](IA/Documentation/recommended_for_you.md) |
| Cold start | Les suggestions d'un villageois qui vient de s'inscrire | `IA/coldstart.ipynb` | [coldstart.md](IA/Documentation/coldstart.md) |

Toutes les recommandations respectent les allergènes et les régimes **déclarés** par le villageois, et chacune vient avec une raison lisible (« Dans 8 de tes 10 dernières commandes »). Rien n'est deviné sur sa santé.

> **État actuel :** l'API de recommandation répond, mais la boutique ne l'appelle pas encore : aucune suggestion n'est affichée pour l'instant. Voir [`Documentation/ARCHITECTURE.md`](Documentation/ARCHITECTURE.md#7-limites-connues).

### Le back-office

Accessible sur [`/backoffice`](http://localhost:3000/backoffice), uniquement aux comptes qui ont le rôle `analyste` ou `admin` (voir [Créer un compte admin](#créer-un-compte-admin)). Il est construit avec Refine et Ant Design, et se met à jour **en direct** grâce aux WebSockets.

| Vue (nom dans le menu) | Ce qu'on y trouve | Analyste | Admin |
| --- | --- | :---: | :---: |
| Statistiques | Commandes, chiffre d'affaires et clients, évolution mois par mois, meilleures et pires ventes, produits dont le stock est bas | ✅ | ✅ |
| Commandes | Toutes les commandes, avec leur détail | ✅ | ✅ |
| Produits | Le catalogue et les stocks | Lecture | Lecture, et modification du prix, du stock et de la description |
| Flux de données | Les événements envoyés à l'IA, refusés (non conformes au contrat) ou en échec | ✅ | ✅ |
| Recos et usage | Pour chaque feature de recommandation : combien de fois elle est affichée, cliquée, ajoutée au panier ou ignorée, et quelles fonctionnalités du site sont utilisées | ✅ | ✅ |
| Villageois | Pour un villageois (pseudonymisé : ni nom, ni email) : ce que l'IA reçoit de lui (achats, événements, préférences déclarées, consentements), et changement de son rôle | ❌ | ✅ |

Les rôles décident de ce que chacun voit : un **analyste** n'a pas accès aux données d'un villageois en particulier, et ne peut rien modifier. Le rôle est relu en base à chaque requête, donc retirer un droit a un effet immédiat. Dans « Recos et usage », un interrupteur « Exclure les sessions simulées » permet de ne tirer de conclusions que des vraies sessions.

### Les données personnelles (RGPD)

Les données sont fictives (aucun vrai client), mais le site les traite comme de vraies données personnelles :

- **Rien n'est coché par défaut.** À la première visite, une fenêtre propose deux consentements séparés : la **personnalisation** (suggestions adaptées) et les **statistiques d'utilisation**. « Continuer sans rien partager » est aussi simple qu'accepter.
- **Aucun événement n'est enregistré sans le consentement correspondant.** Le serveur vérifie le consentement pour chaque événement reçu.
- **On ne devine rien.** Seuls les régimes, allergènes et rayons préférés **déclarés** par le villageois sont transmis à l'IA.
- **La page [« Mes données »](http://localhost:3000/mes-donnees)** (menu du compte) permet à tout moment de modifier ses choix, de **télécharger** toutes ses données (fichier JSON) et de **supprimer** son compte.
- **Retirer un consentement efface** les événements correspondants, et demande à l'IA d'effacer le villageois de son côté.
- **Les événements sont gardés 13 mois** au maximum.
- Ce qui est nécessaire pour passer une commande (compte, panier, commande, paiement) ne dépend pas du consentement : refuser ne bloque jamais un achat.

La politique de confidentialité est consultable sur [`/confidentialite`](http://localhost:3000/confidentialite).

---

## 2. Prérequis

### Pour lancer le projet (recommandé : tout avec Docker)

| Outil | Version | Vérifier |
| --- | --- | --- |
| Git | n'importe quelle version récente | `git --version` |
| Docker | 24 ou plus | `docker --version` |
| Docker Compose | v2 (la commande `docker compose`, avec un espace) | `docker compose version` |

C'est tout : Node.js, Python et PostgreSQL tournent dans les conteneurs.

### Pour développer sans Docker (facultatif)

| Outil | Version | Pour quoi |
| --- | --- | --- |
| Node.js | 22 ou plus (la CI utilise la 22) | Le site |
| npm | celui fourni avec Node.js | Les dépendances du site |
| Python | 3.12 (celle de l'image Docker ; l'API a aussi été testée avec 3.14) | L'API de recommandation et les notebooks |

### Machine minimale

| Ressource | Minimum conseillé | Détail mesuré |
| --- | --- | --- |
| Mémoire vive | 4 Go libres | Site ~170 Mo, API IA ~240 Mo, plus PostgreSQL et la construction des images |
| Disque | 5 Go libres | Images Docker : site 1,6 Go, API IA 0,8 Go, PostgreSQL 0,3 Go |
| Système | Linux, macOS ou Windows avec WSL 2 | Testé sur Linux |
| Ports libres | 3000, 5432, 8000 | Voir [Lancement](#5-lancement) pour les changer |

---

## 3. Installation

Depuis un clone tout neuf jusqu'au site qui tourne :

```bash
# 1. Récupérer le projet
git clone git@github.com:EpitechBachelorPromo2028/B-SPE-313-LIL-3-1-flowshopper-3.git
# (sans clé SSH configurée : git clone https://github.com/EpitechBachelorPromo2028/B-SPE-313-LIL-3-1-flowshopper-3.git)
cd B-SPE-313-LIL-3-1-flowshopper-3

# 2. Créer le fichier de configuration à partir du modèle
cp .env.example .env

# 3. Remplir au minimum ces 4 variables dans .env (voir la partie Configuration) :
#    POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, SESSION_SECRET
#    Pour SESSION_SECRET, générer une valeur avec :
openssl rand -base64 32

# 4. Construire et lancer la base, le site et l'API de recommandation
docker compose up -d --build db web ai
```

Le premier lancement prend environ une minute et demie, plus le temps de télécharger les images de base (environ 1 Go) : Docker construit les images, puis PostgreSQL importe le catalogue et les 421 220 lignes d'historique. Mesuré sans aucun cache Docker : 64 s de construction, site prêt en 72 s. Ensuite, le site est sur **http://localhost:3000**.

Les dépendances sont installées **automatiquement** dans les images Docker : `npm ci` pour le site (versions exactes du `package-lock.json`), `pip install -r IA/requirements.txt` pour l'API IA. Les modèles entraînés sont déjà dans `IA/models/` : il n'y a rien à télécharger ni à réentraîner (voir [Obtenir les modèles](#obtenir-les-modèles) pour les refaire).

### Obtenir les modèles

L'API de recommandation lit 7 fichiers dans `IA/models/`. Ils sont fournis dans le dépôt, mais tous peuvent être **régénérés** à partir des CSV de `Data/`, en exécutant les notebooks :

| Ordre | Notebook | Fichier produit | Durée mesurée |
| ---: | --- | --- | ---: |
| 1 | `Creation_Carte_Item.ipynb` | `cartes_ponderees.pkl` et `Data/carte.csv` (utilisé par les notebooks 4 et 5) | 4 s |
| 2 | `trending_usuals.ipynb` | `trending_usual.joblib` | 2 min |
| 3 | `Buy_It_again.ipynb` | `buy_again.joblib` | 6 min |
| 4 | `Similar_Product.ipynb` | `similaires_product.joblib` | 1 min |
| 5 | `Recommanded_For_You.ipynb` | `reco_for_you.joblib` | 14 min |
| 6 | `coldstart.ipynb` | `coldstart.joblib` | 4 s |
| — | Aucun : fichier écrit à la main | `params.json` (réglages de l'API : nombre de suggestions, fenêtre de commandes de Buy it again, paramètres de « Choisi pour vous ») | — |

Seul le notebook 1 doit passer en premier : les autres sont indépendants entre eux. Les 6 notebooks prennent environ 24 minutes au total (mesuré sur un Ryzen 7 7735HS).

```bash
# Depuis la racine du dépôt
python3 -m venv .venv
source .venv/bin/activate
pip install -r IA/requirements.txt      # contient aussi Jupyter

cd IA                                     # les notebooks lisent ../Data et écrivent dans models/
for n in Creation_Carte_Item trending_usuals Buy_It_again Similar_Product Recommanded_For_You coldstart; do
  jupyter nbconvert --to notebook --execute --inplace --ExecutePreprocessor.timeout=1800 "$n.ipynb"
done
```

On peut aussi les ouvrir un par un avec `jupyter lab` (depuis le dossier `IA`) et faire « Run All ».

Les modèles régénérés remplacent ceux de `IA/models/`. L'API les lit au démarrage : relancer `docker compose up -d --force-recreate ai` pour qu'elle les prenne en compte (le dossier est monté dans le conteneur, pas besoin de reconstruire l'image).

Les fichiers `reco_buy_again.joblib` et `sim_produits.pkl`, présents dans `IA/models/`, sont d'anciennes versions : l'API ne les lit pas, et aucun notebook ne les produit plus.

### Créer un compte admin

Les données fournies ne contiennent aucun compte admin. Pour accéder au back-office :

1. Créer un compte sur http://localhost:3000/register (par exemple `nook@exemple.fr`).
2. Lui donner le rôle `admin` :

```bash
docker compose exec db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "UPDATE flowshopper_users SET role = '"'"'admin'"'"' WHERE email = '"'"'nook@exemple.fr'"'"';"'
```

3. Aller sur http://localhost:3000/backoffice (pas besoin de se reconnecter).

Cette commande n'est utile que pour le **premier** admin : ensuite, il peut donner un rôle aux autres comptes depuis la vue « Villageois » du back-office. Pour un compte qui consulte sans pouvoir modifier, choisir le rôle `analyste`.

### Se connecter avec un villageois de l'historique

Les 1 000 villageois des données fournies peuvent se connecter avec leur **identifiant seul**, sans mot de passe : par exemple `V-0322` dans le champ « Adresse e-mail ou identifiant villageois » de http://localhost:3000/login. Leurs commandes passées sont déjà là.

### Activer le paiement (Stripe en mode test)

Le paiement est le seul service externe, et uniquement en **mode test** (aucun vrai paiement). Sans clé Stripe, tout le reste du site fonctionne, seul le bouton « Payer » renvoie une erreur.

1. Créer un compte gratuit sur https://dashboard.stripe.com, rester en **mode test**, et copier la clé secrète de test (`sk_test_...`) dans `STRIPE_SECRET_KEY` du `.env`.
2. Lancer le relais des webhooks, qui transmet les paiements de Stripe à notre site :

```bash
docker compose up -d stripe
docker compose logs stripe
```

3. Dans les logs, copier la valeur affichée après `Your webhook signing secret is` (`whsec_...`) dans `STRIPE_WEBHOOK_SECRET` du `.env`.
4. Relancer le site pour qu'il lise la nouvelle valeur :

```bash
docker compose up -d --force-recreate web
```

5. Payer avec la carte de test `4242 4242 4242 4242`, n'importe quelle date future et n'importe quel code à 3 chiffres.

### Remettre la base à zéro

Les scripts de `db/` ne s'exécutent que lorsque la base est **vide**. Après un `git pull` qui ajoute un script dans `db/`, ou pour repartir de zéro :

```bash
docker compose down -v   # attention : efface toutes les données locales (comptes, commandes, paniers)
docker compose up -d --build db web ai
```

---

## 4. Configuration

Toute la configuration est dans le fichier `.env` à la racine, créé à partir de [`.env.example`](.env.example). Ce fichier n'est **jamais** commité (il est dans le `.gitignore`), et seules des clés de **test** doivent y être mises.

| Variable | Rôle | Exemple | Obligatoire |
| --- | --- | --- | --- |
| `POSTGRES_USER` | Utilisateur de la base PostgreSQL | `nibag` | Oui |
| `POSTGRES_PASSWORD` | Mot de passe de cet utilisateur | `un-mot-de-passe` | Oui |
| `POSTGRES_DB` | Nom de la base | `flowshopper` | Oui |
| `DATABASE_URL` | Adresse de la base pour le site. Dans Docker, elle est remplacée automatiquement par l'adresse interne (`db:5432`) : la valeur du `.env` ne sert qu'en développement sans Docker | `postgresql://nibag:un-mot-de-passe@localhost:5432/flowshopper` | Sans Docker |
| `SESSION_SECRET` | Clé qui signe les cookies de session. Si elle change, tout le monde est déconnecté | Résultat de `openssl rand -base64 32` | Oui |
| `RECO_API_URL` | Adresse de l'API de recommandation, vue par le site | `http://ai:8000` (Docker), `http://localhost:8000` (sans Docker) | Non : sans elle, le site marche sans l'IA |
| `RECO_CSV_EMPLACEMENT` | Dossier des CSV pour l'API IA. Dans Docker, il est fixé par `docker-compose.yml` | `Data` | Sans Docker |
| `RECO_MODEL_EMPLACEMENT` | Dossier des modèles pour l'API IA. Dans Docker, il est fixé par `docker-compose.yml` | `IA/models` | Sans Docker |
| `RECO_PORT` | Présente dans le modèle, mais lue par aucun code pour l'instant (l'API écoute sur le port 8000) | — | Non |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe **de test** | `sk_test_...` | Pour le paiement |
| `STRIPE_WEBHOOK_SECRET` | Secret de signature des webhooks, donné par la Stripe CLI (voir [Activer le paiement](#activer-le-paiement-stripe-en-mode-test)) | `whsec_...` | Pour le paiement |

---

## 5. Lancement

### Tout le projet

```bash
docker compose up -d --build db web ai      # base + site + API IA
docker compose up -d stripe                 # + relais des webhooks Stripe (si STRIPE_SECRET_KEY est rempli)
docker compose ps                           # voir ce qui tourne
docker compose logs -f web                  # suivre les logs du site
docker compose down                         # tout arrêter (les données sont gardées)
```

### Une commande par partie

| Partie | Commande | Adresse |
| --- | --- | --- |
| Base de données | `docker compose up -d db` | `localhost:5432` |
| Site (boutique) | `docker compose up -d web` | http://localhost:3000 |
| Back-office | Inclus dans le site | http://localhost:3000/backoffice |
| API de recommandation | `docker compose up -d ai` | http://localhost:8000 (documentation interactive : http://localhost:8000/docs, santé : http://localhost:8000/health) |
| Relais des webhooks Stripe | `docker compose up -d stripe` | Pas de port : il transmet à `web:3000/api/webhooks/stripe` |
| Interface de la base (Adminer) | `docker compose --profile tools up -d adminer` | http://localhost:8080 (serveur `db`, identifiants du `.env`) |
| Mock de l'API IA | `docker compose --profile mock up -d ai-mock` | http://localhost:4010 — **pas encore fonctionnel** : le contrat `contract/openapi.yaml` qu'il sert n'existe pas encore |
| Simulateur de trafic | `python3 simulator/simulate.py` (Python 3, rien à installer, le site doit tourner) | Visite http://localhost:3000. Autre adresse : `--url` ou `SITE_URL` |

### Développer sans Docker

Utile pour modifier le site avec le rechargement à chaud.

```bash
# La base et l'API IA restent dans Docker
docker compose up -d db ai

# Le site, depuis Web/nibag
cd Web/nibag
npm ci
set -a; source ../../.env; set +a          # charge le .env de la racine dans le terminal
export RECO_API_URL=http://localhost:8000  # l'adresse "ai" n'existe que dans Docker
npm run dev                                # http://localhost:3000
```

Il faut bien lancer `npm run dev` (et pas `next dev`) : c'est `server.mjs` qui ajoute les WebSockets du temps réel.

L'API IA peut aussi tourner sans Docker, depuis la racine du dépôt :

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r IA/requirements.txt
RECO_CSV_EMPLACEMENT=Data RECO_MODEL_EMPLACEMENT=IA/models uvicorn main:app --app-dir IA/API --port 8000
```

### Changer un port déjà utilisé

Si le port 3000, 5432 ou 8000 est déjà pris sur la machine, modifier la partie gauche de la ligne `ports` du service dans `docker-compose.yml` (par exemple `"3001:3000"` pour le site sur http://localhost:3001).

---

## 6. Tests

Tout est détaillé dans [`Documentation/TESTING.md`](Documentation/TESTING.md). Les commandes se lancent depuis `Web/nibag` :

| Commande | Ce qu'elle fait |
| --- | --- |
| `npm test` | Tests unitaires et couverture (149 tests, couverture minimale 60 %) |
| `npm run test:e2e:db` | Démarre la base de test dans Docker (port 5433), à faire une fois |
| `npx playwright install chromium` | Installe le navigateur des tests end-to-end, la première fois |
| `npm run test:e2e` | Parcours complets dans un vrai navigateur, sur ordinateur et téléphone, avec contrôle d'accessibilité |
| `npm run lint` | Vérification du code (ESLint) |
| `npm run complexity` | Complexité des fonctions |
| `npm run check` | Tout ce que fait la CI : lint, complexité, tests unitaires, build |

La CI lance ces vérifications à chaque pull request et à chaque push sur `main`.

---

## 7. Documentation

| Document | Contenu | État |
| --- | --- | --- |
| [`README.md`](README.md) | Ce fichier : présentation, installation, lancement | ✅ |
| [`Documentation/ARCHITECTURE.md`](Documentation/ARCHITECTURE.md) | Schéma d'ensemble, composants, flux de données, modèle de données, choix techniques, performances, limites | ✅ |
| [`Documentation/TESTING.md`](Documentation/TESTING.md) | Stratégie de test, tests unitaires et end-to-end, accessibilité, couverture, CI, vérifications manuelles | ✅ |
| [`Web/nibag/tests/README.md`](Web/nibag/tests/README.md) | Organisation du dossier de tests | ✅ |
| [`IA/Documentation/trending_usuals.md`](IA/Documentation/trending_usuals.md) | Populaires et habituels (la baseline) | ✅ |
| [`IA/Documentation/buy_it_again.md`](IA/Documentation/buy_it_again.md) | « N'oubliez pas… » | ✅ |
| [`IA/Documentation/similar_products.md`](IA/Documentation/similar_products.md) | Produits similaires et remplacements | ✅ |
| [`IA/Documentation/recommended_for_you.md`](IA/Documentation/recommended_for_you.md) | « Choisi pour vous » | ✅ |
| [`IA/Documentation/coldstart.md`](IA/Documentation/coldstart.md) | Cold start (nouveaux villageois) | ✅ |
| [`IA/API/Documentation/API.md`](IA/API/Documentation/API.md) | Lancer l'API de recommandation | ✅ |
| [`Documentation/CONTRACT.md`](Documentation/CONTRACT.md) | Contrat d'interface entre le site et l'API de recommandation | ✅ |
| [`Documentation/DECISIONS.md`](Documentation/DECISIONS.md) | Journal des décisions et points ouverts | ✅ |
| [`Documentation/ACCESSIBILITY.md`](Documentation/ACCESSIBILITY.md) | Conventions d'accessibilité et tests au lecteur d'écran | ✅ |
| [`Documentation/PRIVACY.md`](Documentation/PRIVACY.md) | Registre des données et conformité RGPD | ✅ |
| [`Documentation/PAYMENT.md`](Documentation/PAYMENT.md) | Paiement Stripe et webhooks | ✅ |
| [`Documentation/INSTRUMENTATION.md`](Documentation/INSTRUMENTATION.md) | Événements mesurés et indicateurs du back-office | ✅ |
| [`SIMULATOR.md`](SIMULATOR.md) | Simulateur de trafic : lancement, déroulement d'une visite, profils | ✅ |

---

## 8. Équipe

| Membre | Équipe | Parties principales |
| --- | --- | --- |
| **Louis Zoonekynd** (LZ) | Web | Connexion et comptes, back-office (les 6 vues, rôles, temps réel), paiement Stripe et webhooks, envoi des événements à l'IA, simulateur de trafic, données personnelles (consentements, « Mes données »), base de données et Docker, tests et CI |
| **Jarod Putman-Grain** (JPG) | Web et IA | Panier (API, contexte partagé, page panier), WebSocket du panier, pop-up des préférences, notebooks cold start et populaires/habituels, documentation (README, architecture, tests) |
| **Gabin Hannier** (GH) | IA | Notebooks Buy it again, produits similaires, recommandé pour vous et préparation des données, API de recommandation FastAPI |
