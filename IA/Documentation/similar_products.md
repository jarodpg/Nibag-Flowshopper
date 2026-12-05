# Flowshopper - Recommandation « Produits similaires » (« Vous aimerez aussi… » et « Remplacer par… »)

Ce notebook trouve, pour un produit donné, les produits qui lui **ressemblent le plus**. Ils servent à deux endroits du magasin :

- **« Vous aimerez aussi… »** sur une page produit, pour découvrir des alternatives ;
- **« Remplacer par… »** quand un produit est en rupture de stock ou contient un allergène déclaré par le villageois.

C'est une approche **basée sur le contenu** : elle n'utilise que les caractéristiques des produits (texte, catégories, prix, nutrition, labels), jamais l'historique d'achat. Elle fonctionne donc aussi pour les produits que personne n'a encore achetés.

**Résultat principal :** la combinaison pondérée retrouve **10,1 %** des remplacements observés dans les commandes, contre **9,3 %** pour le texte seul et **9,1 %** pour la baseline (les produits les plus vendus de la même sous-catégorie), soit environ **+10 %** par rapport à la baseline.

---

## Déroulé du notebook

### 1. Vecteurs des produits

Chaque produit du catalogue est représenté par un vecteur de nombres, construit en plusieurs blocs.

**Texte (TF-IDF)** sur le nom (`name_…`) et la description (`description_…`). Le texte est découpé par une fonction `decouper`, qui garde uniquement les mots utiles :

- seulement des mots en lettres, d'au moins 2 caractères (les tailles comme `500` ou `02` sont écartées) ;
- sans les mots vides de l'anglais (`the`, `and`, `with`…) ;
- sans les mots des **marques** (tirés de la colonne `brand` du catalogue), pour ne pas rapprocher les produits d'une même marque ;
- sans les mots de **taille** (`ml`, `kg`, `piece`, `pack`…), pour ne pas rapprocher deux produits juste parce qu'ils ont le même format.

Les mots présents dans un seul produit sont ignorés (`min_df=2`). Les textes manquants sont remplacés par un texte vide.

**Caractéristiques structurées** (préfixes `cat__`, `num__`, `labels_`) :

- catégorie, sous-catégorie et base du prix unitaire en one-hot ;
- prix unitaire (`unit_price_bells`), valeurs nutritionnelles et Nutri-Score (converti en nombre : A = 1, B = 0,75, C = 0,5, D = 0,25, E = 0), imputés puis ramenés entre 0 et 1 ;
- labels (bio, vegan…) en one-hot.

Le prix du paquet (`price_bells`) n'est pas utilisé, car il dépend de la taille. Le prix unitaire, combiné à sa base (au kilo, au litre, à la pièce), permet de comparer les produits sans confondre un prix au kilo et un prix à la pièce.

Les allergènes, le stock, la marque et la taille ne font pas partie des vecteurs : les allergènes et le stock sont des **filtres**, appliqués après le calcul.

### 2. Pondération par blocs : `construire_sim`

Le texte donne plusieurs centaines de colonnes, contre quelques dizaines pour les caractéristiques structurées. Pour qu'aucun bloc n'écrase les autres :

1. chaque bloc est **normalisé** (chaque ligne ramenée à une longueur de 1), pour que tous les blocs partent à égalité ;
2. chaque bloc est multiplié par son **poids** ;
3. les blocs sont recollés, et la **similarité cosinus** est calculée entre tous les produits.

Le résultat est une matrice **produits × produits** : la case (i, j) est la ressemblance entre les produits i et j.

### 3. Recherche des produits similaires : `KNN`

Pour un produit donné, la fonction lit sa ligne dans la matrice de similarité, exclut le produit lui-même, trie et renvoie les `k` produits les plus proches avec leur score. La matrice est calculée une seule fois ; chaque recherche se limite à lire et trier une ligne.

### 4. Évaluation : le taux de remplacement

Aucune donnée n'indique directement que deux produits sont similaires. La similarité est donc évaluée à partir du **comportement d'achat** des villageois, avec les mêmes commandes cachées que pour les autres features :

1. pour chaque villageois, la **dernière commande** est cachée (`df_test`) ;
2. si un produit **A**, acheté dans les commandes précédentes, n'apparaît plus dans cette dernière commande, et qu'un produit **B** de la **même sous-catégorie**, jamais acheté auparavant, y apparaît, on fait l'hypothèse que **B a remplacé A** ;
3. pour chaque paire (A, B), on demande les 5 produits les plus similaires à A, et on vérifie si B en fait partie ;
4. le **taux de remplacement** (`taux@5`) est la part des paires pour lesquelles B est retrouvé.

Les données contiennent **13 426 paires** de remplacement. Avec ce volume, un écart de 0,01 % correspond à une ou deux paires : les écarts entre les meilleures combinaisons de poids ne sont pas significatifs, mais l'écart avec la baseline (environ 125 paires) l'est.

La similarité est calculée uniquement à partir du catalogue : elle ne peut pas « voir » les commandes cachées. Les commandes ne servent qu'à vérifier les résultats.

**Baseline :** pour un produit A, les 5 produits **les plus vendus de sa sous-catégorie** (ventes comptées sans les commandes cachées), évalués de la même façon.

### 5. Recherche des meilleurs poids

Les poids des blocs ont été testés avec `ParameterGrid` :

| Bloc | Valeurs testées |
| --- | --- |
| `description` | 0 ; 0,5 ; 1 |
| `nom` | 0 ; 0,5 ; 1 |
| `sous_cat` | 0 ; 0,5 ; 1 |
| `numerique` | 0 ; 0,5 |
| `categorie`, `base_prix`, `labels` | fixés à 0,25 ; 0,5 ; 0,5 |

### 6. Bilan

#### Comparaison des approches (taux@5)

| Approche | taux@5 |
| --- | ---: |
| Baseline : les plus vendus de la sous-catégorie | 9,1 % |
| Approche 1 : texte seul (nom + description) | 9,3 % |
| **Approche 2 : combinaison pondérée** | **10,1 %** |

#### Meilleures combinaisons de la grille

| description | nom | numérique | sous-catégorie | taux@5 |
| ---: | ---: | ---: | ---: | ---: |
| **0,5** | **0,5** | **0,5** | **1,0** | **10,08 %** |
| 0,5 | 0,5 | 0,5 | 0,5 | 10,07 % |
| 1,0 | 0,5 | 0,5 | 1,0 | 10,07 % |
| 1,0 | 0,5 | 0,5 | 0,5 | 10,04 % |
| 1,0 | 0,5 | 0 | 0,5 | 9,99 % |

#### Le texte, bloc par bloc

| description | nom | taux@5 |
| ---: | ---: | ---: |
| 1,0 | 1,0 | 9,37 % |
| 1,0 | 0,5 | 9,27 % |
| 0,5 | 0,5 | 9,27 % |
| 0,5 | 1,0 | 9,15 % |
| 0 | 0,5 | 8,92 % |
| 0 | 1,0 | 8,74 % |
| 1,0 | 0 | 8,73 % |
| 0,5 | 0 | 8,42 % |

Dans ce tableau, la sous-catégorie et le bloc numérique sont à 0, mais la catégorie, la base du prix et les labels restent actifs (valeurs fixes de la grille).

**Ce que montrent ces résultats :**

- le texte seul fait à peine mieux que la baseline ;
- le nom et la description sont complémentaires : chacun seul fait moins bien que la baseline, mais ensemble ils la dépassent ;
- le vrai gain vient de la combinaison avec les caractéristiques structurées (sous-catégorie, prix, nutrition) ;
- les meilleures combinaisons donnent des résultats quasi identiques : la similarité est peu sensible au réglage exact des poids.

La baseline est forte, car les paires et la baseline sont toutes deux limitées à la même sous-catégorie. Ce que la similarité doit réussir, c'est trouver le **bon** produit parmi tous ceux de la sous-catégorie.

#### Choix retenu

Poids : `description` 0,5 ; `nom` 0,5 ; `sous_cat` 1,0 ; `numerique` 0,5 ; `categorie` 0,25 ; `base_prix` 0,5 ; `labels` 0,5.

---

## Limites et travail restant

- **Mesure indirecte** : un villageois peut changer de produit pour d'autres raisons qu'une ressemblance. Le taux de remplacement doit être complété par une **vérification manuelle** sur quelques produits de référence, demandée par le sujet pour la soutenance.
- **Même produit dans une autre taille** : le sujet précise qu'une autre taille du même produit n'est pas une suggestion utile. Ces variantes restent à repérer (même marque et même nom une fois la taille retirée) et à exclure, puis à compter dans les suggestions (objectif : 0).
- **Filtres pour « Remplacer par… »** : allergènes déclarés, allergènes inconnus (jamais considérés comme sûrs), régimes déclarés et stock restent à appliquer sur le classement complet, avant de garder les `k` premiers.
- **Explications** : chaque suggestion doit dire ce qui est commun et ce qui diffère (par exemple « même type de pain, moins cher, Nutri-Score A »). Les prix ne doivent être comparés qu'entre produits de même base (au kilo, au litre, à la pièce).
- **Piste d'amélioration** : la baseline montre que les produits populaires sont souvent choisis en remplacement. Combiner la similarité et la popularité pourrait améliorer le score.
