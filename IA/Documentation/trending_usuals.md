# Flowshopper - Recommandations « Populaire sur l'île » et « Tes produits habituels »

Ce notebook (`trending_usuals.ipynb`) construit et évalue deux familles de recommandations de produits pour les villageois de Flowshopper :

1. **Popular on the island** : les produits les plus populaires auprès de tous les villageois.
2. **Your usuals** : les produits qu'un villageois achète régulièrement.

Chaque recommandation respecte les allergies, les régimes alimentaires et le stock, et elle est accompagnée d'une **raison** lisible (par exemple « Dans 8 de tes 10 dernières commandes »).

Aucun apprentissage n'intervient ici, mais ces listes sont difficiles à battre : dans une épicerie, les villageois rachètent les mêmes produits d'une commande à l'autre. C'est pourquoi le sujet en fait la **baseline** à laquelle les autres features sont comparées (« Buy it again », « Recommandé pour vous », cold start).

**Résultat principal :** les produits habituels basés sur les 10 dernières commandes atteignent une **Precision@5 de 76,4 %** et un **Recall@5 de 22,0 %**, contre 16,8 % et 4,4 % pour la meilleure popularité. C'est la configuration retenue pour un bandeau de recommandations en haut de page.

---

## Déroulé du notebook

### 1. Import et preprocessing

- Les CSV `catalog` et `users` sont chargés avec `keep_default_na=False`, pour que les cases vides deviennent `""` et pas `NaN`.
- Plusieurs valeurs sont stockées dans une même case, séparées par `|` (par exemple `gluten|milk`). La fonction `split_tags` les transforme en listes :
  - catalogue : `allergen_list`, `label_list` ;
  - villageois : `diet_list`, `allergen_list`, `fav_cat_list`.

### 2. Découpage train / test

Les commandes sont triées par date. Pour chaque villageois :

- s'il a **au moins 2 commandes**, sa **dernière commande** va dans `test_orders` et toutes les précédentes dans `train_orders` ;
- s'il n'a **qu'une seule commande**, elle reste dans `train_orders` (elle compte pour la popularité) et il n'est pas évalué.

Résultat : 402 128 lignes d'entraînement et 19 092 lignes de test.

Ce découpage reproduit la situation réelle : on connaît le passé d'un villageois et on cherche à prédire ce qu'il mettra dans sa **prochaine** commande.

### 3. Filtre de sécurité : `filtrer_produits_autorises(user_id, liste_produits_id)`

Le catalogue et les villageois sont d'abord convertis en dictionnaires indexés par identifiant (`catalogue_dict`, `users_dict`), pour un accès rapide.

Un produit candidat est **écarté** si :

- son **stock** est à 0 ;
- il contient un **allergène** déclaré par le villageois ;
- il ne porte pas **tous les labels** correspondant aux régimes du villageois (par exemple `vegan`).

L'ordre de la liste d'entrée est conservé, ce qui permet de filtrer un classement puis de prendre les `top_n` premiers. Un villageois inconnu est traité comme n'ayant ni allergie ni régime.

### 4. Popular on the island : `get_popular(user_id, approche, top_n=5)`

Deux classements sont calculés sur `train_orders` :

| `approche` | Classement | Raison affichée |
| --- | --- | --- |
| `"volume"` | Quantité totale vendue par produit | « Vendu N fois sur l'île » |
| `"villageois"` (ou autre valeur) | Nombre de villageois différents ayant acheté le produit | « Acheté par N villageois sur l'île » |

Le classement est ensuite filtré pour le villageois, et on garde les `top_n` premiers produits. Le classement par nombre de villageois évite qu'un petit nombre de gros acheteurs fasse monter un produit.

### 5. Your usuals : `get_usuals(user_id, approche="recent", top_n=5)`

À partir de l'historique du villageois dans `train_orders` :

| `approche` | Historique utilisé |
| --- | --- |
| `"recent"` (par défaut) | Les **10 dernières commandes** |
| `"global"` | Tout l'historique |

Pour chaque produit, on compte **dans combien de commandes distinctes** il apparaît. C'est une mesure de **régularité**, pas de quantité. Les produits sont triés par ce nombre, filtrés, puis on garde les `top_n` premiers.

La raison affichée est par exemple : « Dans 8 de tes 10 dernières commandes ».

Un villageois sans historique obtient une liste vide.

### 6. Évaluation : `evaluer(fonction_reco, approche, k=5)`

Pour chaque villageois de `test_orders` :

1. on génère k recommandations à partir de son historique d'entraînement ;
2. on compte les « bons produits », c'est-à-dire ceux qui sont réellement dans sa dernière commande ;
3. on calcule :
   - **Précision@k** = `bons_produits / k`, la part des recommandations qui sont justes (fiabilité) ;
   - **Rappel@k** = `bons_produits / nombre de produits du vrai panier`, la part du panier retrouvée (couverture).

Les scores affichés sont les **moyennes** sur tous les villageois testés.

### 7. Bilan

#### Comparaison des approches (k = 5)

| Approche | Précision@5 | Rappel@5 |
| --- | ---: | ---: |
| Popularité — volume vendu | 16,8 % | 4,4 % |
| Popularité — nombre de villageois | 15,0 % | 4,1 % |
| Produits habituels — historique complet | 73,7 % | 21,1 % |
| **Produits habituels — 10 commandes récentes** | **76,4 %** | **22,0 %** |

#### Effet de k (approche « récente »)

| k | Précision@k | Rappel@k |
| ---: | ---: | ---: |
| 1 | 80,7 % | 4,7 % |
| 3 | 79,0 % | 13,8 % |
| 5 | 76,4 % | 22,0 % |
| 10 | 70,4 % | 39,6 % |
| 20 | 58,0 % | 62,9 % |

Quand k augmente, le rappel monte et la précision baisse : c'est le compromis entre précision et rappel.

#### Choix retenu

Les recommandations sont affichées dans un **bandeau en haut de page**, avec peu d'emplacements. La priorité est donc la **précision**. On retient :

```python
get_usuals(user_id, approche="recent", top_n=5)
```

Avec ce réglage, environ 3,8 produits sur 5 en moyenne sont dans la vraie commande suivante. Le rappel de 22 % est acceptable, car le bandeau n'a pas vocation à reconstituer tout le panier. Un k plus grand (10 à 20) conviendrait mieux à un autre usage, comme pré-remplir un panier.

Pour « Populaire sur l'île », c'est le classement par **nombre de villageois** qui est exporté, alors que le classement par volume a une Precision@5 un peu meilleure (16,8 % contre 15,0 %). L'écart est faible, et le classement par villageois répond mieux à la question « qu'est-ce qui plaît sur l'île ? » : un produit acheté en grande quantité par quelques gros acheteurs ne monte pas. Sa raison est aussi plus parlante pour le villageois (« Acheté par 454 villageois sur l'île »).

### 8. Export pour l'API

La dernière cellule prépare les recommandations servies par l'API (`models/trending_usual.joblib`) :

1. `train_orders` est remplacé par **tout l'historique** (`orders`) : en production, on utilise toutes les commandes connues, y compris celles cachées pour l'évaluation.
2. Pour chaque villageois, on calcule à l'avance :
   - `usuals` : ses 20 produits habituels, avec `get_usuals(user_id, approche="recent", top_n=20)` ;
   - `popular` : 20 produits populaires adaptés à ses allergies et régimes, avec `get_popular(user_id, approche="villageois", top_n=20)`.
3. `popular_defaut` contient 20 produits populaires pour un villageois inconnu (sans allergie ni régime).

Les listes sont calculées avec `top_n=20` pour laisser à l'API la place de filtrer, puis d'en afficher seulement quelques-uns.

Les classements de popularité (`pop_volume`, `pop_villageois`) ne sont pas recalculés dans cette cellule : ils restent ceux de l'entraînement, sans les dernières commandes.

---

## Limites et travail restant

- **Nouveaux villageois** : `get_usuals` renvoie une liste vide sans historique. Ce cas est traité par le cold start (`coldstart.ipynb`).
- **Allergènes inconnus** : un produit dont le champ allergènes est vide est traité comme sûr. Le catalogue ne distingue pas « aucun allergène » de « inconnu », alors que le sujet demande qu'un champ inconnu ne soit jamais considéré comme sûr.
- **Régimes trop stricts** : le filtre exige que le produit porte exactement le label du régime. Un produit `vegan` est donc refusé à un villageois `vegetarian` s'il n'a pas aussi le label `vegetarian`.
- **Bandeau incomplet** : si un villageois a moins de 5 produits habituels autorisés, le bandeau pourrait être complété par des produits populaires. L'évaluation actuelle compte les emplacements vides comme des erreurs (division par k).
- **Périmètre de l'évaluation** : seule la dernière commande des villageois ayant au moins 2 commandes est testée, sur ce jeu de données. Les résultats ne garantissent pas les mêmes performances en production.
- **Pistes** : tester d'autres tailles de fenêtre que 10 commandes, pondérer les commandes récentes, ou utiliser les catégories favorites (`fav_cat_list`), qui sont chargées mais pas encore exploitées.