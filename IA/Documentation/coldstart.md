# Flowshopper - Recommandation « Cold start » (première visite d'un nouveau villageois)

Ce notebook (`coldstart.ipynb`) recommande des produits à un villageois qui **vient de créer son compte** et n'a encore rien acheté. Sans historique, « Buy it again » n'a rien à prédire et le filtrage collaboratif n'a rien à comparer : le seul signal disponible est ce que le villageois a **déclaré** lors de sa première visite (régimes, allergènes, rayons préférés).

L'idée est simple : on cherche les villageois existants qui ont **déclaré les mêmes préférences**, et on propose ce qu'ils ont acheté lors de leurs **premières commandes**. Rien n'est deviné : seules les préférences déclarées sont utilisées.

**État actuel :** le notebook construit et exporte le modèle, mais il ne contient **pas encore d'évaluation**. Contrairement aux autres features, aucune mesure ne compare encore cette méthode à la baseline des produits populaires (voir « Limites et travail restant »).

---

## Déroulé du notebook

### 1. Données

- Le catalogue, les commandes et les villageois sont chargés avec `keep_default_na=False`, pour que les cases vides deviennent `""` et pas `NaN`.
- Plusieurs valeurs sont stockées dans une même case, séparées par `|` (par exemple `gluten|milk`). La fonction `split_tags` les transforme en listes :
  - catalogue : `allergen_list`, `label_list` ;
  - villageois : `diet_list`, `allergen_list`, `fav_cat_list`.

Ce sont exactement les trois champs que le site enregistre quand un nouveau villageois remplit la pop-up de préférences après son inscription.

### 2. Encodage des préférences

Chaque préférence est transformée en 0 ou 1 avec un `MultiLabelBinarizer` par champ :

| Champ | Valeurs possibles | Colonnes |
| --- | --- | ---: |
| Régimes (`diet_list`) | `gluten_free`, `vegan`, `vegetarian` | 3 |
| Allergènes (`allergen_list`) | `crustaceans`, `eggs`, `fish`, `gluten`, `milk`, `nuts`, `peanuts`, `sesame`, `soy` | 9 |
| Rayons préférés (`fav_cat_list`) | `Bakery`, `Dairy & Eggs`, `Frozen`, `Fruits & Vegetables`, `Juices & Smoothies`, `Meat & Fish`, `Pantry`, `Snacks & Sweets`, `Water & Soft Drinks` | 9 |

Les trois tableaux sont collés côte à côte : chaque villageois devient un vecteur de 21 cases (`X_users`).

### 3. Recherche des voisins : `NearestNeighbors`

Un modèle `NearestNeighbors(n_neighbors=20, metric='cosine')` est entraîné sur ces vecteurs. Pour un nouveau villageois, il renvoie les **20 villageois** dont les préférences déclarées ressemblent le plus aux siennes.

La distance cosinus compare les préférences cochées, pas leur nombre : deux villageois qui ont coché `vegan` et `Bakery` sont proches, même si l'un des deux a aussi coché d'autres rayons.

### 4. Premiers achats des voisins

Pour chaque villageois, on garde les produits de ses **3 premières commandes** (`early_products`). On cherche à savoir ce qu'achète quelqu'un **qui découvre le magasin**, pas ce qu'il achète après des mois d'habitudes.

La popularité globale (quantité totale vendue par produit, `global_popular_product`) est aussi calculée : elle sert de **solution de repli** quand les voisins ne donnent aucun candidat.

### 5. Recommandation : `recommander_coldstart(declared_diets, declared_allergens, favorite_categories, top_k=5)`

1. Les préférences reçues sont nettoyées : la fonction accepte une liste ou un texte `a|b|c`, comme celui stocké en base.
2. Elles sont encodées avec les mêmes `MultiLabelBinarizer`, puis on cherche les 20 voisins.
3. Chaque produit acheté tôt par un voisin reçoit un score égal à `1 - distance` : plus le voisin est proche, plus son achat compte. Les voisins trop éloignés (poids ≤ 0) sont ignorés.
4. Si aucun produit ne ressort (par exemple, le villageois n'a rien déclaré), on prend les produits les plus vendus de l'île.
5. Les candidats sont parcourus par score décroissant, et un produit est **écarté** si :
   - son **stock** est à 0 ;
   - il contient un **allergène** déclaré ;
   - il ne porte pas **tous les labels** correspondant aux régimes déclarés (par exemple `vegan`).
6. La fonction s'arrête dès qu'elle a `top_k` produits valides.

La fonction `is_product_safe` (cellule « Fonction de vérification ») contient une version plus souple du filtre des régimes (un produit `vegan` est accepté pour un régime `vegetarian`), mais elle n'est pas appelée par `recommander_coldstart`.

### 6. Export du modèle

La cellule « Exporter le modèle » enregistre dans `models/coldstart.joblib` tout ce dont la recommandation a besoin, pas seulement le modèle de voisins :

| Clé | Contenu |
| --- | --- |
| `knn_users` | Le modèle `NearestNeighbors` entraîné |
| `mlb_diets`, `mlb_allergens`, `mlb_cats` | Les trois encodeurs, pour encoder les préférences d'un nouveau villageois de la même façon |
| `users` | Les villageois, pour retrouver l'identifiant d'un voisin |
| `early_products` | Les produits des 3 premières commandes de chaque villageois |
| `global_popular_product` | Le classement des produits les plus vendus (solution de repli) |
| `catalog` | Le catalogue, pour le stock, les allergènes et les labels |

L'API (`IA/API/Routes/cold_start.py`) recharge ce fichier et reprend la même fonction `recommander_coldstart`.

### 7. Bilan

La méthode des voisins répond au besoin du cold start sans rien deviner : elle n'utilise que les préférences déclarées par le villageois, et elle s'appuie sur ce qu'ont acheté, **à leurs débuts**, les villageois qui ont déclaré les mêmes préférences. Quand le villageois ne déclare rien, elle revient aux produits les plus vendus de l'île.

Elle n'a pas encore été évaluée : on ne sait donc pas encore si elle fait mieux que la baseline des produits populaires, ni à partir de combien de commandes il faut passer aux autres features.

---

## Limites et travail restant

- **Évaluation manquante** : le sujet demande d'évaluer le cold start à part, en simulant de nouveaux villageois dont l'historique est caché, et de montrer comment la qualité évolue avec le nombre de commandes passées. Il faut aussi comparer au moins deux approches à une baseline (par exemple les produits populaires de l'île, et les produits populaires des rayons préférés). Attention : pour cette évaluation, le modèle de voisins devra être réentraîné **sans** les villageois testés, sinon chacun se trouvera lui-même comme voisin le plus proche.
- **Préférences rarement remplies** : dans les données, seuls 104 villageois sur 1 000 déclarent un régime et 596 un rayon préféré. Un villageois qui ne remplit rien reçoit les produits populaires.
- **Allergènes inconnus** : 603 produits sur 896 ont un champ allergènes vide, et le catalogue ne distingue pas « aucun allergène » de « allergènes inconnus ». Ces produits sont aujourd'hui traités comme sûrs. Le sujet demande qu'un champ inconnu ne soit **jamais** considéré comme sûr : la signification du champ vide reste à trancher avec l'équipe Web.
- **Régimes trop stricts** : un produit `vegan` est refusé à un villageois `vegetarian` s'il ne porte pas aussi le label `vegetarian`, alors qu'il est compatible. `is_product_safe` gère ce cas, mais n'est pas utilisée.
- **Bascule vers les autres features** : le moment où un villageois quitte le cold start (après combien de commandes) n'est pas encore défini ni appliqué par l'API.
- **Explication affichée** : dans le notebook, la fonction renvoie un score, sans raison lisible. C'est la route de l'API (`IA/API/Routes/cold_start.py`) qui ajoute la raison affichée au villageois (« Apprécié par des villageois aux préférences proches des vôtres » ou « Populaire chez les nouveaux villageois »).
