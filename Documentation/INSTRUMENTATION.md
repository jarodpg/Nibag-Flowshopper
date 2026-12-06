# Instrumentation

## 1. Objectifs

- **Nourrir le système de recommandation :** ce que le villageois regarde et met dans son panier (consentement « personnalisation »).
- **Analyser l'usage du site :** quelles fonctionnalités servent vraiment (consentement « statistiques »).

## 2. Catalogue des événements

| Événement | Déclencheur | Contenu | But | Consentement | Destination |
| --- | --- | --- | --- | --- | --- |
| `reco_shown` | Une suggestion est affichée | `feature`, `product_id` | Mesurer chaque feature | Personnalisation | Base du site, puis IA |
| `reco_clicked` | Une suggestion est ouverte | `feature`, `product_id` | Idem | Personnalisation | Base du site, puis IA |
| `reco_added` | Une suggestion est ajoutée au panier | `feature`, `product_id` | Idem | Personnalisation | Base du site, puis IA |
| `reco_dismissed` | Une suggestion est écartée | `feature`, `product_id` | Idem | Personnalisation | Base du site, puis IA |
| `product_viewed` | Fiche produit ouverte | `product_id` | Recommandations | Personnalisation | Base du site, puis IA |
| `added_to_cart` | Ajout au panier | `product_id` | Recommandations | Personnalisation | Base du site, puis IA |
| `search` | Recherche | — | Recommandations | Personnalisation | Base du site, puis IA |
| `feature_used` | Utilisation d'une fonctionnalité (recherche, panier, « Mes données »…) | `feature` | Statistiques d'usage | Statistiques | Base du site |

Le format complet est dans [CONTRACT.md](CONTRACT.md#4-événements-envoyés-par-le-site).

## 3. Collecte

- La page envoie ses événements **par lot** (100 au plus) à `POST /api/events`.
- Le serveur jette ceux dont le consentement manque, garde ceux qui ne respectent pas le contrat avec le statut `rejected`, et enregistre les autres.
- Il les envoie ensuite à l'IA par paquets de 200. Un paquet qui échoue reste `failed` et est **renvoyé** au lot suivant.
- Les événements sont effacés après 13 mois.
- **Pas encore fait :** l'envoi à la fermeture de la page, et l'envoi des événements par les pages de la boutique elles-mêmes. Aujourd'hui, seule la partie serveur est en place.

## 4. En cas de panne

- **Collecte en panne :** l'envoi échoue sans bloquer la page ni la commande.
- **IA en panne :** les événements restent en base (`failed`) et partent au prochain lot. Le back-office affiche que l'IA est injoignable.

## 5. Indicateurs

| Vue du back-office | Calcul | Lecture |
| --- | --- | --- |
| **Statistiques** | Commandes, chiffre d'affaires, clients, ventes par produit et par mois, stock bas | Ce qui se vend, ce qui va manquer |
| **Flux de données** | Nombre d'événements par statut (`pending`, `sent`, `rejected`, `failed`) | Beaucoup de `rejected` : une page envoie un mauvais format. Beaucoup de `failed` : l'IA ne reçoit rien |
| **Recos et usage** | Pour chaque feature : affichages, clics, ajouts, rejets. Pour chaque fonctionnalité : utilisations | Ajouts ÷ affichages = utilité réelle d'une feature |
| **Villageois** | Pour un villageois : achats, événements, préférences et consentements | Vérifier ce que l'IA reçoit de lui |

Un interrupteur exclut les sessions simulées des chiffres.

## 6. Décisions tirées des données

Aucune pour l'instant : les pages de la boutique n'envoient pas encore d'événements, donc il n'existe pas encore de vraies sessions à analyser. La première décision sera notée ici, avec le chiffre qui l'a motivée.
