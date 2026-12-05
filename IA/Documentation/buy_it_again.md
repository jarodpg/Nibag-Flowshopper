# Flowshopper - Recommandation « Buy it again » (« N'oubliez pas… »)

Ce notebook prédit, pour un villageois et un produit qu'il a **déjà acheté**, si ce produit sera dans sa **prochaine commande**. Les produits les plus probables sont proposés à l'ouverture du magasin, pour que le villageois n'oublie rien.

C'est un problème de **classification binaire** : pour chaque couple (villageois, produit déjà acheté), le modèle prédit « racheté » (1) ou « pas racheté » (0), avec une probabilité.

**Résultat principal :** avec 5 produits proposés, le modèle `HistGradientBoostingClassifier` atteint une **Precision@5 de 80,8 %** et un **Recall@5 de 24,3 %**, contre **77,6 %** et **22,4 %** pour la baseline des produits habituels (10 dernières commandes). Il bat donc la baseline sur les deux mesures, alors que la régression logistique, testée comme deuxième approche, reste au niveau de la baseline (77,9 % et 22,5 %).

---

## Déroulé du notebook

### 1. Données

- `Order_DF` : l'historique des commandes (une ligne par produit acheté dans une commande).
- Les dates de commande sont converties en `datetime`, et les commandes de chaque villageois sont triées par ordre chronologique.
- Les villageois qui n'ont **qu'une seule commande** ne produisent aucun exemple : il n'existe pas de commande suivante pour vérifier un rachat. Ils sont exclus de la construction des exemples, mais pas des données (ils relèvent du cold start).

### 2. Construction du jeu d'entraînement

Les données brutes ne contiennent que les produits **achetés**. Pour entraîner un classifieur, il faut aussi des exemples négatifs : des produits que le villageois achetait avant, mais qu'il **n'a pas** repris. Ces lignes sont fabriquées à partir de l'historique.

Pour chaque villageois, les commandes sont parcourues dans l'ordre. Pour chaque **commande cible** (à partir de la 2e) :

1. **Les candidats** sont les produits achetés dans les **10 dernières commandes** avant la cible (fenêtre glissante).
2. **Les features** de chaque candidat sont calculées à partir d'un **carnet** qui contient tout l'historique d'achat du villageois avant la commande cible.
3. **Le label** `rachat` vaut 1 si le candidat est dans la commande cible, 0 sinon.
4. Le carnet et la fenêtre ne sont mis à jour **qu'après** la construction des lignes : aucune information de la commande cible n'entre dans ses propres features (pas de fuite de données).

Une ligne du tableau final correspond donc à un couple **(villageois, produit candidat, commande cible)**.

Les lignes sont stockées dans une liste de dictionnaires, convertie en DataFrame une seule fois à la fin (le parcours complet prend environ 26 secondes).

### 3. Features

| Feature | Description |
| --- | --- |
| `nb_achats_total` | Nombre d'achats du produit sur tout l'historique avant la commande cible |
| `nb_achats_recents` | Nombre de commandes, parmi les 10 dernières, qui contiennent le produit |
| `jours_depuis_dernier` | Nombre de jours entre le dernier achat du produit et la commande cible |
| `nbr_jour` | Nombre de jours entre la première commande du villageois et la commande cible |
| `jour_semaine` | Jour de la semaine de la commande cible |
| `rang` | Rang de la commande cible dans l'historique du villageois (nombre de commandes avant elle) |

Les identifiants (`user_id`, `order_id`, `product_id`) et la date brute ne sont pas donnés au modèle.

### 4. Découpage train / test

- **Test** : les lignes dont la commande cible est la **dernière commande** de chaque villageois (`rang == rang_max`).
- **Train** : toutes les autres lignes.

Ce découpage reproduit la situation réelle : on connaît le passé d'un villageois, et on cherche à prédire sa prochaine commande. C'est le même principe (dernière commande cachée) que pour les autres features.

### 5. Modèles

Deux approches sont comparées, avec les mêmes features et le même découpage.

#### Approche 1 : régression logistique

Elle donne un poids à chaque feature, additionne le tout, puis transforme le résultat en probabilité avec une fonction sigmoïde. Elle ne capte que des relations « dans un seul sens » (plus une feature augmente, plus la probabilité monte ou baisse), mais elle est simple et lisible.

Pipeline : même prétraitement que ci-dessous, avec en plus une mise à l'échelle des colonnes numériques (`StandardScaler`), nécessaire pour que les poids soient comparables ; puis `LogisticRegression(max_iter=1000)`.

#### Approche 2 : gradient boosting

Pipeline scikit-learn :

- **Prétraitement** (`ColumnTransformer`) :
  - `jour_semaine` : imputation par une constante, puis one-hot ;
  - colonnes numériques : imputation par la moyenne, sans mise à l'échelle (inutile pour des arbres).
- **Classifieur** : `HistGradientBoostingClassifier`.

Le `GradientBoostingClassifier` classique a d'abord été essayé, mais il était trop lent sur ce volume de données. La version « histogramme » regroupe les valeurs de chaque feature en 255 intervalles au maximum : chaque entraînement prend environ 2 secondes.

**Réglage des hyperparamètres** : `GridSearchCV` avec une validation croisée à 3 plis sur le train, et la précision moyenne (`average_precision`) comme critère. La grille teste 16 combinaisons.

| Hyperparamètre | Rôle | Valeurs testées | Valeur retenue |
| --- | --- | --- | --- |
| `learning_rate` | Part de correction apportée par chaque nouvel arbre | 0,05 ; 0,1 | **0,1** |
| `max_depth` | Profondeur maximale de chaque arbre | 3 ; 6 | **6** |
| `min_samples_leaf` | Nombre minimal de lignes dans une feuille | 15 ; 20 | **20** |
| `l2_regularization` | Pénalité contre les valeurs extrêmes dans les feuilles | 0 ; 5 | **0** |

Pour `min_samples_leaf` et `l2_regularization`, la grille retient les valeurs par défaut de scikit-learn : les réglages plus prudents testés n'améliorent pas le modèle.

Le meilleur modèle est sauvegardé avec `joblib` (`models/buy_again.joblib`), pour être chargé par l'API.

### 6. Évaluation

Le modèle renvoie une **probabilité de rachat** pour chaque ligne du test (`predict_proba`).

#### Mesure principale : Precision@5 et Recall@5 par villageois (`metriques`)

Dans le magasin, chaque villageois voit sa propre liste de 5 produits. L'évaluation se fait donc villageois par villageois, avec les mêmes commandes cachées que pour les autres features (`df_train` / `df_test`) :

1. les candidats du villageois sont classés par score, et les **5 meilleurs** sont gardés ;
2. on compte combien sont réellement dans sa **dernière commande** (le « vrai panier ») ;
3. **Precision@5** = bonnes suggestions / 5 : la part des suggestions qui sont justes ;
4. **Recall@5** = bonnes suggestions / taille du vrai panier : la part du panier retrouvée ;
5. les scores sont moyennés sur tous les villageois.

La même fonction est appliquée au modèle (classement par probabilité) et aux baselines (classement par nombre d'achats), ce qui rend les résultats directement comparables. Les baselines correspondent aux deux approches des « produits habituels » : `nb_achats_recents` (10 dernières commandes) et `nb_achats_total` (tout l'historique).

#### Mesure complémentaire : précision moyenne (PR-AUC)

La précision moyenne (`average_precision_score`) classe toutes les lignes du test ensemble, sans séparer les villageois. Elle vérifie si les vrais rachats sont classés en haut, sans dépendre d'un seuil, et elle est adaptée aux classes déséquilibrées : 31 % des lignes du test sont des rachats (`y_test.mean() = 0,31`), donc un classement au hasard obtiendrait environ 0,31.

| Classement | Précision moyenne (PR-AUC) |
| --- | ---: |
| Hasard | 0,31 |
| Par `nb_achats_total` | 0,61 |
| **HistGradientBoostingClassifier** | **0,81** |

La grille actuelle retient les mêmes réglages que la première (`learning_rate=0.1`, `max_depth=6`, autres paramètres par défaut) : ces valeurs restent donc valables.

#### Vérification de fuite de données

Le modèle a été réentraîné avec des labels **mélangés au hasard**. Les scores obtenus varient fortement selon le mélange (0,56 avec une graine, 0,40 avec une autre). Le modèle n'apprend donc rien de stable sans les vrais labels, ce qui écarte une fuite systématique.

### 7. Bilan

#### Comparaison des approches (k = 5)

| Approche | Precision@5 | Recall@5 |
| --- | ---: | ---: |
| Baseline : habituels - tout l'historique (`nb_achats_total`) | 75,2 % | 21,7 % |
| Baseline : habituels - 10 dernières commandes (`nb_achats_recents`) | 77,6 % | 22,4 % |
| Approche 1 : régression logistique | 77,9 % | 22,5 % |
| **Approche 2 : HistGradientBoostingClassifier** | **80,8 %** | **24,3 %** |

Les résultats des baselines sont proches de ceux obtenus dans le notebook des produits habituels (73,7 % et 76,4 % de Precision@5), ce qui confirme que les deux évaluations sont cohérentes.

#### Choix retenu

Le `HistGradientBoostingClassifier` bat la meilleure baseline des produits habituels : **+3,2 points** de Precision@5 et **+1,9 point** de Recall@5. Sur 5 produits proposés, environ 4 sont en moyenne dans la vraie commande suivante.

La régression logistique, elle, n'apporte presque rien par rapport à la baseline (+0,3 point de Precision@5) : une somme pondérée des features ne fait pas mieux qu'un simple comptage des achats récents. Le gain du gradient boosting vient de sa capacité à combiner les signaux de fréquence, de récence et de régularité, avec des seuils et des interactions qu'un modèle linéaire ne peut pas représenter. C'est ce qui justifie d'utiliser un modèle plus complexe.

Le gain reste modeste : comme le prévoit le sujet, les produits habituels sont une baseline difficile à battre, car les villageois rachètent les mêmes produits d'une commande à l'autre.

---

## Limites et travail restant

- **Candidats limités** : seuls les produits achetés dans les 10 dernières commandes sont candidats. Un produit acheté plus anciennement, puis racheté, ne peut pas être proposé.
- **Seuil de confiance** : la probabilité doit aussi servir à ne rien proposer quand le modèle n'est pas sûr. Ce seuil reste à choisir.
- **Validation croisée** : le réglage des hyperparamètres utilise une validation croisée non chronologique dans le train. Le test (la dernière commande) n'est jamais utilisé pour ce réglage.
- **Dans l'API** : le filtre des allergènes déclarés ou inconnus, des régimes et du stock, et l'explication affichée au villageois (par exemple « vous en achetez tous les 7 jours, dernier achat il y a 8 jours ») restent à brancher.
