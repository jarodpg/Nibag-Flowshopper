# Simulateur de trafic

## 1. Rôle

Le simulateur joue des villageois qui visitent la boutique, pour alimenter le back-office et le service de recommandation sans attendre de vrais visiteurs. Il appelle les mêmes routes `/api` que le navigateur : inscription, consentements, recherche, panier, événements.

Toutes ses sessions sont envoyées avec `simulated: true`. Elles sont donc marquées en base (`events.simulated`) et le back-office peut les exclure avec l'interrupteur « Exclure les sessions simulées ». Aucune décision produit n'est tirée de ces sessions.

## 2. Lancement

Python 3, sans dépendance à installer. Le site doit tourner (`docker compose up -d`).

| Commande | Effet |
| --- | --- |
| `python3 simulator/simulate.py` | Tous les profils, 3 villageois chacun |
| `python3 simulator/simulate.py tortimer -n 10` | Un seul profil, 10 villageois |
| `python3 simulator/simulate.py --pause 3` | Plus lent, pour suivre le back-office en direct |
| `python3 simulator/simulate.py --url http://autre-machine:3000` | Un autre site (ou variable `SITE_URL`) |

`--pause` (1 seconde par défaut) est la pause maximale entre deux actions d'un villageois et entre deux villageois.

Chaque villageois affiche une ligne, par exemple `tortimer #1 : 6 événements envoyés, réponse 200 {'stored': 6, 'skipped': 0}`. `stored` compte les événements gardés, `skipped` ceux ignorés faute de consentement.

## 3. Déroulement d'une visite

1. Création d'un compte `…@simulateur.nibag` (`POST /api/auth/register`).
2. Consentements du profil (`PUT /api/me/consents`).
3. Recherche de produits avec le mot du profil (`GET /api/products`), ou tout le catalogue si rien n'est trouvé.
4. Étapes du profil, avec un produit tiré au hasard. Une étape peut avoir une probabilité (`chance`) et ajouter vraiment le produit au panier (`cart`, `POST /api/basket/items`).
5. Envoi des événements en un lot (`POST /api/events`).

## 4. Profils

Définis dans `simulator/profiles.json`. Les cinq premiers reprennent les villageois du sujet.

| Profil | Personnalisation | Statistiques | Parcours |
| --- | --- | --- | --- |
| `resetti` | oui | oui | Produits populaires, ajout direct, passage au paiement |
| `gulliver` | oui | non | Produits habituels et « N'oubliez pas… », réassort |
| `tortimer` | oui | oui | Recherche (résultats réordonnés), fiche produit, écarte souvent la suggestion |
| `kk` | oui | oui | Préférences, recherche, ajout au panier |
| `blathers` | oui | non | « Choisi pour vous », clique, ajoute parfois |
| `villageois` | oui | oui | Rayon, fiche, « Choisi pour vous », « N'oubliez pas… », panier, parfois Mes données |
| `nouveau` | oui | oui | Préférences puis suggestions de démarrage (`cold_start`) |
| `rupture` | oui | oui | Suggestions de remplacement d'un produit épuisé (`replace`) |
| `statistiques_seules` | non | oui | Seuls les événements d'usage sont gardés |
| `prudent` | non | non | Rien n'est gardé |
| `hors_contrat` | oui | oui | Événements volontairement faux, rejetés avec leur raison |

Ensemble, ces profils utilisent toutes les fonctionnalités de recommandation et du site prévues par le contrat, et les quatre combinaisons de consentements.

## 5. Ce qu'on vérifie avec

| Vérification | Où |
| --- | --- |
| Aucun événement gardé sans consentement | `prudent` et `statistiques_seules` : `skipped` dans la sortie |
| Événements hors contrat rejetés avec leur raison | Back-office, Flux de données, statut « rejeté » |
| Sessions simulées filtrables | Back-office, interrupteur « Exclure les sessions simulées » |
| Mises à jour en direct | Back-office ouvert pendant que le simulateur tourne avec `--pause 3` |
| Compteurs d'usage par fonctionnalité | Back-office, Recos et usage |

## 6. Nettoyage

Tout ce que le simulateur crée est relié aux comptes `…@simulateur.nibag` et s'efface sans toucher aux vraies données :

```
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < simulator/nettoyer.sql
```

## 7. Limites

- Le simulateur appelle l'API sans ouvrir les pages : il ne teste pas l'affichage, et c'est le profil qui décide quels événements une visite produit.
- Il ne paie pas : le paiement passe par la page Stripe, qui demande un navigateur.
- Tant que le service de recommandation n'a pas la route `POST /events`, les événements valides restent au statut « échoué (HTTP 404) ». Ils sont renvoyés automatiquement à chaque nouveau lot.
- Les mots de recherche sont en anglais, comme le catalogue.
