# Flowshopper - API de recommandation (partie IA)

Cette API expose les recommandations des 5 features de l'IA au site Flowshopper. Elle est écrite avec **FastAPI**, en Python.

Le site (Next.js) n'appelle jamais l'API directement depuis le navigateur : ses routes `/api/ia/...` l'appellent côté serveur, en ajoutant les informations du villageois connecté (identifiant, allergies et préférences déclarées).

---

## Lancement

### En local

Depuis le dossier `IA/API` :

```bash
fastapi dev main.py
```

L'API est alors disponible sur `http://127.0.0.1:8000`.

### Avec Docker

Depuis la racine du projet :

```bash
docker compose up -d --build ai
```

Le service `ai` est construit à partir de `IA/Dockerfile`. Les modèles (`IA/models`) et les données (`Data`) sont montés en volumes : après une régénération des modèles, un simple `docker compose restart ai` suffit.

### Adresses utiles

| Adresse | Rôle |
| --- | --- |
| `http://127.0.0.1:8000` | l'API |
| `http://127.0.0.1:8000/docs` | la documentation interactive générée par FastAPI : la liste des routes, avec un bouton « Try it out » pour les tester |
| `http://127.0.0.1:8000/health` | l'état de l'API et la liste des données chargées |

### Configuration

| Variable | Rôle | Valeur dans Docker |
| --- | --- | --- |
| `RECO_MODEL_EMPLACEMENT` | dossier des modèles et des recommandations pré-calculées | `/app/models` |
| `RECO_CSV_EMPLACEMENT` | dossier des CSV (catalogue, commandes, villageois) | `/app/data` |

Côté site, la variable `RECO_API_URL` donne l'adresse de l'API : `http://ai:8000` dans Docker, `http://127.0.0.1:8000` en local.

---

## Fonctionnement

### Chargement au démarrage

Au démarrage, l'API charge **une seule fois** (`chargement.py`) :

- les recommandations pré-calculées de chaque feature ;
- le modèle du cold start ;
- le catalogue, les villageois et les commandes (CSV).

Toutes les routes lisent ensuite ces données en mémoire, sans relire les fichiers.

### Recommandations pré-calculées

Pour 4 features sur 5, les recommandations sont **calculées à l'avance** dans les notebooks, puis sauvegardées dans `IA/models`. L'API se contente de les relire.

| Feature | Notebook | Fichier |
| --- | --- | --- |
| Populaires et habituels | `trending_usuals.ipynb` | `trending_usual.joblib` |
| Buy it again | `Buy_It_Again.ipynb` | `reco_buy_again.joblib` |
| Produits similaires | `Similar_Product.ipynb` | `similaires_product.joblib` |
| Recommandé pour vous | `Recommanded_For_You.ipynb` | `reco_for_you.joblib` |
| Cold start | `coldstart.ipynb` | `coldstart.joblib` (modèle, calculé en direct) |

> ⚠️ **À VÉRIFIER :** les noms exacts des fichiers dans `IA/models`.

Le **cold start** est la seule feature calculée **au moment de la requête** : un nouveau villageois n'existe pas encore dans les données, ses recommandations ne peuvent donc pas être calculées à l'avance. L'API utilise le modèle de `coldstart.joblib` avec les préférences envoyées dans la requête.

Pour mettre à jour les recommandations (nouvelles commandes, nouveau catalogue), il faut relancer les notebooks, puis redémarrer l'API.

### Filtre des allergènes

Toutes les routes acceptent un paramètre `allergens` : les allergies déclarées par le villageois, séparées par `|` (exemple : `gluten|milk`). C'est le site qui l'envoie, à partir des informations déclarées par le villageois.

Le filtre (`filtres.py`) parcourt la liste pré-calculée dans l'ordre et écarte :

- les produits qui contiennent un allergène déclaré ;
- les produits dont les allergènes sont **inconnus**, qui ne sont jamais considérés comme sûrs.

Les listes pré-calculées contiennent plus de produits que ceux renvoyés : un produit écarté est remplacé par le suivant. Pour les produits similaires, le classement complet du catalogue est conservé, afin de toujours trouver des alternatives sûres.

> ⚠️ **À VÉRIFIER :** la valeur utilisée dans le catalogue pour un allergène inconnu (`INCONNU` dans `filtres.py`).

### Raisons

Chaque produit recommandé est accompagné d'une **raison** compréhensible par le villageois (`reason`), que le site doit afficher.

| Feature | Exemple de raison |
| --- | --- |
| Habituels | « Dans 8 de tes 10 dernières commandes » |
| Populaires | « Acheté par N villageois sur l'île » |
| Buy it again | « Dans 7 de vos 10 dernières commandes, dernier achat il y a 9 jours » |
| Produits similaires | « Même type de produit (Bakery), moins cher, Nutri-Score A » |
| Recommandé pour vous | « Vous achetez déjà des produits Bakery : les villageois aux achats proches des vôtres prennent aussi celui-ci » |
| Cold start | « Apprécié par des villageois aux préférences proches des vôtres (vegan, Bakery) » |

---

## Routes

> ⚠️ **À VÉRIFIER :** les chemins ci-dessous correspondent à l'état actuel du code. Les comparer avec `http://127.0.0.1:8000/docs` et avec `contract/openapi.yaml` avant de figer cette documentation.

### `GET /health`

État de l'API.

**Réponse :**

```json
{ "status": "ok", "charge": ["trending_usual", "reco_buy_again", "..."] }
```

`charge` liste les données chargées au démarrage. Une clé manquante signale un fichier non chargé.

---

### `GET /recommendations/trending_usual/{user_id}`

**Populaire sur l'île** et **Vos produits habituels**.

| Paramètre | Où | Obligatoire | Description |
| --- | --- | --- | --- |
| `user_id` | chemin | oui | identifiant du villageois (`V-0001`). Un identifiant inconnu (visiteur) renvoie les populaires de secours |
| `allergens` | requête | non | allergies déclarées, séparées par `|` |

**Réponse :**

```json
{
  "user_id": "V-0003",
  "usuals":  [{ "product_id": "FS-0081", "name": "...", "reason": "Dans 8 de tes 10 dernières commandes" }],
  "popular": [{ "product_id": "FS-0042", "name": "...", "reason": "Acheté par 312 villageois sur l'île" }]
}
```

- `usuals` est vide pour un villageois sans historique ;
- `popular` n'est jamais vide : pour un villageois inconnu, c'est la liste des populaires sans filtre personnel.

---

### `GET /recommendations/buyagain/{user_id}`

**N'oubliez pas…** : les produits que le villageois va probablement racheter.

| Paramètre | Où | Obligatoire | Description |
| --- | --- | --- | --- |
| `user_id` | chemin | oui | identifiant du villageois |
| `allergens` | requête | non | allergies déclarées, séparées par `|` |

**Réponse :**

```json
{
  "user_id": "V-0003",
  "items": [{ "product_id": "FS-0081", "reason": "Dans 7 de vos 10 dernières commandes, dernier achat il y a 9 jours" }]
}
```

**Erreur 404** si le villageois n'a pas assez d'historique :

```json
{ "detail": { "error": "not_enough_history", "reason": "Ce villageois n'a pas assez de commandes pour prédire un rachat." } }
```

---

### `GET /recommendations/similar/{product_id}`

**Vous aimerez aussi…** et **Remplacer par…** : les produits les plus proches d'un produit.

| Paramètre | Où | Obligatoire | Description |
| --- | --- | --- | --- |
| `product_id` | chemin | oui | identifiant du produit (`FS-0001`) |
| `allergens` | requête | non | allergies déclarées, séparées par `|` |

**Réponse :**

```json
{
  "product_id": "FS-0001",
  "items": [{ "product_id": "FS-0004", "reason": "Même type de produit (Bakery), moins cher, Nutri-Score A" }]
}
```

**Erreur 404** si le produit n'est pas dans le catalogue : `{ "detail": "Produit inconnu" }`.

---

### `GET /recommendations/recommanded_forY/{user_id}`

**Choisis pour vous** : des produits jamais achetés par le villageois, mais susceptibles de lui plaire.

| Paramètre | Où | Obligatoire | Description |
| --- | --- | --- | --- |
| `user_id` | chemin | oui | identifiant du villageois |
| `allergens` | requête | non | allergies déclarées, séparées par `|` |

**Réponse :** 10 produits, pour que le site puisse remplacer un produit rejeté par le villageois.

```json
{
  "product_id": "V-0003",
  "items": [{ "product_id": "FS-0412", "reason": "Les villageois aux achats proches des vôtres prennent aussi ce produit" }]
}
```

> ⚠️ **À CORRIGER :** la clé `product_id` de la réponse contient l'identifiant du **villageois** (à renommer en `user_id`), et l'erreur 404 renvoie « Produit inconnu » au lieu d'une raison liée à l'historique.

---

### `GET /recommendations/coldStart`

Suggestions pour un **nouveau villageois**, sans aucune commande, à partir des préférences déclarées à sa première visite. Calculées en direct.

| Paramètre | Où | Obligatoire | Description |
| --- | --- | --- | --- |
| `diets` | requête | non | régimes déclarés, séparés par `|` (`vegan|gluten_free`) |
| `allergens` | requête | non | allergies déclarées, séparées par `|` |
| `categories` | requête | non | catégories préférées, séparées par `|` |
| `k` | requête | non | nombre de produits (5 par défaut) |

**Réponse :**

```json
{
  "items": [{
    "product_id": "FS-0102", "name": "...", "category": "Food", "price_bells": 420,
    "nutriscore": "A", "score": 3.215,
    "reason": "Apprécié par des villageois aux préférences proches des vôtres (vegan)"
  }]
}
```

Les produits en rupture de stock, ceux qui contiennent un allergène déclaré et ceux qui ne respectent pas les régimes déclarés sont exclus. Sans aucune préférence déclarée, la route renvoie les produits les plus populaires.

---

## Limites connues

- **Recommandations pré-calculées** : elles ne tiennent pas compte des commandes passées depuis la dernière exécution des notebooks. Il faut relancer les notebooks pour les mettre à jour.
- **Nouveaux produits** : un produit ajouté au catalogue après la génération des fichiers n'a pas de produits similaires (erreur 404) tant que les notebooks n'ont pas été relancés.
- **Buy it again** : les recommandations sont calculées à partir de la situation avant la dernière commande de chaque villageois.
- **Rejets non transmis** : le bouton « Ne plus proposer » du site retire le produit de l'affichage, mais l'API ne reçoit pas encore cette réaction.
- **Routes manquantes par rapport au sujet** : réception des événements du site (réactions, commandes, ruptures de stock), effacement des données d'un villageois (page « Mes données ») et réordonnancement des résultats de recherche.
