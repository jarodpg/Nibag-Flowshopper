# Flowshopper - Recommandation « Recommandé pour vous » (« Picked for you »)

Ce notebook propose à chaque villageois des produits qu'il **n'a jamais achetés**, mais qui ont des chances de lui plaire. C'est la fonctionnalité de **découverte**.

Il s'agit d'un **système hybride pondéré**, qui combine deux scores pour chaque produit :

1. un **filtrage collaboratif** (kNN user-based) : « les villageois qui achètent comme vous prennent aussi ce produit » ;
2. un **filtrage basé sur le contenu** : « ce produit ressemble à ce que vous achetez d'habitude ».

**Résultat principal :** sur 787 villageois évalués, le modèle hybride retenu (α = 0,75, 50 voisins) retrouve **7,0 %** des produits nouveaux de la commande suivante (Recall@5), contre **2,5 %** pour la baseline des produits populaires, soit environ **2,8 fois mieux**.

---

## Déroulé du notebook

### 1. Matrice d'achats

Les commandes sont transformées en une matrice **villageois × produits** avec `pivot_table` : chaque case contient le nombre de fois où le villageois a acheté le produit (0 s'il ne l'a jamais acheté).

Les colonnes sont réindexées sur l'ordre du catalogue, pour que la matrice d'achats et les vecteurs de produits désignent toujours le même produit à la même position.

### 2. Score collaboratif : `user_X_user`

1. La similarité cosinus est calculée entre tous les villageois, à partir de leurs achats.
2. On garde les `n_neighbors` villageois les plus proches (le villageois lui-même est exclu).
3. Le score d'un produit est la somme des achats de ces voisins, chacun pondéré par sa ressemblance avec le villageois :

   `score(produit) = Σ similarité(voisin) × achats(voisin, produit)`

4. Le score est ensuite ramené entre 0 et 1, en le divisant par son maximum.

### 3. Score de contenu : `user_X_produits`

1. Chaque produit est représenté par un **vecteur** construit à partir du catalogue :
   - catégorie, sous-catégorie et base du prix unitaire (au kilo, au litre, à la pièce) en one-hot ;
   - prix unitaire et valeurs nutritionnelles, imputés puis ramenés entre 0 et 1.
2. Les colonnes sont pondérées : 1,0 pour la sous-catégorie, 0,25 pour la nutrition, 0,5 pour le reste.
3. Le **profil** du villageois est la moyenne des vecteurs des produits qu'il a achetés, pondérée par le nombre d'achats.
4. Le score d'un produit est sa similarité cosinus avec ce profil (entre 0 et 1).

### 4. Combinaison : `top_produit`

`score = α × score_collaboratif + (1 − α) × score_contenu`

- α = 1 : voisins seuls ; α = 0 : contenu seul.
- Les produits déjà achetés sont exclus.
- Les `k = 5` produits avec le meilleur score sont recommandés.

### 5. Évaluation : `evaluation` et `score_moyen`

Le protocole est le même que pour les autres features :

1. La **dernière commande** de chaque villageois est cachée (`df_test`), et la matrice d'achats est reconstruite **sans elle** (`matrice_ss_dernier`). Les voisins, le profil et le masque des produits déjà achetés sont tous calculés à partir de cette matrice.
2. Pour chaque villageois, 5 produits sont recommandés.
3. La « vérité » est l'ensemble des produits **nouveaux** de la commande cachée : achetés dans cette commande, mais jamais avant.
4. **Recall@5** = produits nouveaux retrouvés / nombre de produits nouveaux.
5. Le score final est la moyenne sur les villageois évalués. Les villageois sans commande avant la dernière, ou sans produit nouveau dans leur dernière commande, ne sont pas évalués. **787 villageois** sont évalués.

**Baseline :** les 5 produits les plus vendus de l'île (calculés sans les commandes cachées) que le villageois n'a jamais achetés, évalués exactement de la même façon.

### 6. Bilan

Les combinaisons de α et du nombre de voisins ont été testées avec `ParameterGrid`.

#### Comparaison des approches (Recall@5)

| Approche | Recall@5 |
| --- | ---: |
| Baseline : produits populaires | 2,5 % |
| Contenu seul (α = 0) | 1,3 % |
| Collaboratif seul (α = 1, 30 voisins) | 7,2 % |
| **Hybride (α = 0,75, 50 voisins)** | **7,0 %** |

#### Grille complète (Recall@5)

| α \ voisins | 10 | 30 | 50 | 100 |
| --- | ---: | ---: | ---: | ---: |
| 0 | - | - | - | 1,3 % |
| 0,25 | 4,9 % | 5,2 % | 4,8 % | 5,1 % |
| 0,5 | 5,5 % | 6,5 % | 6,1 % | 5,7 % |
| 0,75 | 6,3 % | 6,8 % | **7,0 %** | 6,5 % |
| 1 | 6,4 % | **7,2 %** | 6,9 % | 6,3 % |

Avec α = 0, le nombre de voisins n'intervient pas : le score ne dépend que du contenu.

**Ce que montrent ces résultats :**

- toutes les combinaisons avec α > 0 battent nettement la baseline (2,5 %) ;
- l'essentiel du gain vient de la partie collaborative ; le contenu seul fait moins bien que la baseline ;
- le nombre de voisins idéal se situe entre **30 et 50** : avec 10 voisins, l'information est trop pauvre, et avec 100, des villageois moins ressemblants ajoutent du bruit ;
- les meilleures combinaisons (α = 1 avec 30 voisins, α = 0,75 avec 30 ou 50 voisins) sont très proches : 6,8 % à 7,2 %.

**Précision de la mesure :** chaque villageois pèse pour 1/787 de la moyenne. Un écart de 0,2 point, comme entre 7,2 % et 7,0 %, correspond à quelques villageois seulement : il n'est pas significatif.

#### Choix retenu

`top_produit(alpha=0.75, n_neighbor=50, k=5)`.

Le collaboratif seul obtient le meilleur score brut (7,2 %), mais l'écart avec l'hybride (7,0 %) est inférieur à la précision de la mesure. Le sujet définit cette fonctionnalité comme **hybride** (une composante collaborative combinée à l'approche basée sur le contenu). On retient donc la meilleure combinaison hybride, qui conserve le niveau du collaboratif tout en intégrant le contenu.

Les scores sont bas en valeur absolue : deviner un produit **jamais acheté** parmi tout le catalogue est difficile. C'est la comparaison avec la baseline qui montre l'intérêt du modèle.

---

## Limites et travail restant

- **Couverture du catalogue** : le sujet demande de mesurer quelle part du catalogue apparaît dans les recommandations, pour vérifier qu'elles ne se limitent pas aux best-sellers. Cette mesure reste à faire, et elle permettra de comparer l'apport du contenu au-delà du Recall.
- **Deuxième approche collaborative** : une factorisation matricielle (`TruncatedSVD`) pourrait être comparée au kNN.
- **Dans l'API** : le filtre des allergènes déclarés ou inconnus, des régimes et du stock, l'explication affichée (par exemple « les villageois qui achètent comme vous prennent aussi ceci ») et une erreur explicite pour un villageois sans historique restent à brancher.
- **Performance** : la similarité entre villageois est recalculée à chaque appel ; elle pourrait être calculée une seule fois.
