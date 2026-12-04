# Cellules de code de `coldstart.ipynb`

Cette documentation présente uniquement les cellules de code et explique
brièvement leur rôle et les choix faits.

## Cellule 3 — Chargement et préparation des données

Charge le catalogue, les commandes et les utilisateurs depuis les fichiers
CSV. La fonction `split_tags` transforme les champs séparés par `|` en listes
de valeurs, par exemple pour les régimes, les allergènes et les catégories
favorites. La cellule affiche aussi quelques informations pour vérifier le
chargement.

**Choix :** utiliser des listes facilite la comparaison des préférences et des
caractéristiques des produits. Les champs vides sont conservés comme chaînes
vides pour être traités simplement.

## Cellule 5 — Encodage et modèle de voisins

Encode séparément les régimes, allergènes et catégories favorites en valeurs
binaires, puis rassemble ces valeurs dans un vecteur par utilisateur. Ajuste
ensuite `NearestNeighbors` pour rechercher les 20 utilisateurs les plus proches
selon la distance cosinus.

**Choix :** un encodage binaire représente directement la présence ou
l'absence de chaque préférence. Comparer plusieurs voisins permet de combiner
les habitudes de plusieurs profils similaires.

## Cellule 7 — Historique des premiers achats et popularité

Conserve les commandes numérotées de 1 à 3 et associe à chaque utilisateur les
produits achetés pendant cette période. Calcule aussi un classement général
des produits par quantité vendue. Une correspondance entre identifiants de
produits et lignes du catalogue est également préparée.

**Choix :** les premiers achats des utilisateurs similaires servent de signal
pour recommander des produits à un nouvel utilisateur. La popularité générale
sert de solution de repli quand aucun produit ne ressort des voisins.

## Cellule 9 — Vérification d'un produit

La fonction `is_product_safe` rejette les produits sans stock, contenant un
allergène déclaré ou incompatibles avec les régimes indiqués, selon leurs
labels. Elle traite un régime végétarien comme compatible avec un label vegan.

**Choix :** appliquer ces contrôles vise à éviter de proposer des produits
indisponibles ou incompatibles. À noter : cette fonction n'est pas appelée par
la cellule 11 ; la fonction de recommandation applique ses propres contrôles.

## Cellule 11 — Recommandation

La fonction `recommander_coldstart` normalise les préférences reçues, les
encode, puis trouve les 20 utilisateurs les plus proches. Les produits achetés
tôt par ces voisins reçoivent un score pondéré par leur proximité. Si aucun
candidat ne ressort, la fonction utilise le classement général des ventes.
Elle retire ensuite les doublons, les produits absents du catalogue, en rupture
de stock ou incompatibles avec les allergènes et les régimes. Elle retourne
jusqu'à `top_k` produits avec leurs principales informations.

**Choix :** le score favorise les achats des utilisateurs les plus similaires.
Le paramètre `top_k` permet de limiter le nombre de résultats ; sa valeur par
défaut est 5.

## Cellule 13 — Export du modèle

Enregistre l'objet `knn_users` dans le fichier `coldstart.joblib`.

**Choix :** `joblib` permet de sauvegarder le modèle entraîné pour le recharger
ultérieurement. Cet export contient le modèle de voisins, mais pas à lui seul
les encodeurs ni les données nécessaires à toute la fonction de recommandation.
