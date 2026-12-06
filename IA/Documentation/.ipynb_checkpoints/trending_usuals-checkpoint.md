# Flowshopper — Recommandations « Populaire sur l'île » et « Tes produits habituels »

Ce notebook (`trending_usuals.ipynb`) construit et évalue deux familles de recommandations de produits pour les villageois de Flowshopper :

1. **Popular on the island** : les produits les plus populaires auprès de tous les villageois.
2. **Your usuals** : les produits qu'un villageois achète régulièrement.

Chaque recommandation respecte les allergies, les régimes alimentaires et le stock, et elle est accompagnée d'une **raison** lisible (par exemple « Dans 8 de tes 10 dernières commandes »).

**Résultat principal :** les produits habituels basés sur les 10 dernières commandes atteignent une **précision@5 de 76,4 %**, contre environ 15–17 % pour la popularité. C'est la configuration retenue pour un bandeau de recommandations en haut de page.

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

---

## Limites et pistes

- **Nouveaux villageois** : `get_usuals` renvoie une liste vide sans historique. Il faudrait compléter le bandeau avec `get_popular`, par exemple avec l'approche `"villageois"`.
- **Bandeau incomplet** : si un villageois a moins de 5 produits habituels autorisés, le bandeau pourrait être complété par des produits populaires. L'évaluation actuelle compte les emplacements vides comme des erreurs (division par k).
- **Périmètre de l'évaluation** : seule la dernière commande des villageois ayant au moins 2 commandes est testée, sur ce jeu de données. Les résultats ne garantissent pas les mêmes performances en production.
- **Pistes** : tester d'autres tailles de fenêtre que 10 commandes, pondérer les commandes récentes, ou utiliser les catégories favorites (`fav_cat_list`), qui sont chargées mais pas encore exploitées.