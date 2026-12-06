# Données personnelles

Ce document décrit les données personnelles traitées par le site Flowshopper (boutique et back-office) et la façon dont elles respectent le RGPD. La politique de confidentialité présentée aux villageois est la page `/confidentialite`.

---

## 1. Registre des données

| Donnée | Finalité | Base légale | Lieu de stockage | Durée de conservation | Accès |
| --- | --- | --- | --- | --- | --- |
| Identifiant villageois (`user_id`) | Relier compte, panier, commandes et événements | Contrat | PostgreSQL, `flowshopper_users` | Jusqu'à la suppression du compte (reste ensuite sur les commandes, voir plus bas) | Le villageois, le back-office (tous les rôles du personnel) |
| Email, prénom, nom | Se connecter, saluer le villageois | Contrat | PostgreSQL, `flowshopper_users` | Jusqu'à la suppression du compte | Le villageois seulement (jamais affichés dans le back-office) |
| Mot de passe | Se connecter | Contrat | PostgreSQL, `flowshopper_users`, **haché** avec bcrypt (jamais en clair) | Jusqu'à la suppression du compte | Personne (le hachage ne se relit pas) |
| Régimes, allergènes, rayons préférés déclarés | Ne pas proposer un produit incompatible, recommandations de démarrage | Consentement explicite : le villageois les coche lui-même, rien n'est déduit | PostgreSQL, `flowshopper_users` | Jusqu'à ce que le villageois les décoche ou supprime son compte | Le villageois, les admins (fiche villageois) |
| Consentements (personnalisation, statistiques, date) | Prouver le choix du villageois et l'appliquer | Obligation légale (preuve du consentement) | PostgreSQL, `consents` | Jusqu'à la suppression du compte | Le villageois, les admins (fiche villageois) |
| Panier | Préparer la commande | Contrat | PostgreSQL, `cart_items` | Vidé au paiement ou à la suppression du compte | Le villageois |
| Commandes (produits, quantités, date) | Exécuter la commande, comptabilité | Contrat, puis obligation légale (comptabilité) | PostgreSQL, `flowshopper_orders` | 10 ans (obligation comptable), conservées après la suppression du compte | Le villageois, le personnel (identifiant seul) |
| Paiement (carte) | Payer | Contrat | **Chez Stripe uniquement**, jamais sur nos serveurs | Selon Stripe | Stripe |
| Identifiants des webhooks Stripe | Ne traiter un paiement qu'une fois | Intérêt légitime (sécurité) | PostgreSQL, `stripe_events` | Pas de donnée personnelle | Personne via l'interface |
| Événements de personnalisation (`reco_*`, `product_viewed`, `added_to_cart`, `search`) | Recommandations personnalisées | Consentement « personnalisation » | PostgreSQL, `events`, puis service de recommandation | 13 mois, puis effacés automatiquement | Le personnel (identifiant seul), le service de recommandation |
| Événements d'usage (`feature_used`) | Statistiques sur les fonctionnalités du site | Consentement « statistiques » | PostgreSQL, `events` | 13 mois, puis effacés automatiquement | Le personnel (identifiant seul) |
| Cookie de session (`session`) | Rester connecté | Strictement nécessaire (pas de consentement requis) | Navigateur, JWT signé contenant l'identifiant seul | 30 jours avec « se souvenir de moi », sinon la fin de la session du navigateur (1 jour maximum) | Le site |

Le site ne dépose **aucun autre cookie**, n'utilise ni `localStorage` ni outil de mesure externe.

---

## 2. Minimisation

Ce que nous avons choisi **de ne pas** collecter :

- **Pas d'adresse postale ni de téléphone** : la boutique ne livre pas, rien ne les justifie.
- **Pas de date de naissance, de genre ni de photo.**
- **Le nom et l'email sont facultatifs pour les villageois de l'historique** : ils se connectent avec leur seul identifiant `V-xxxx`.
- **Pas de données de carte** : la saisie se fait sur la page de Stripe.
- **Aucune préférence déduite** : régimes, allergènes et rayons ne viennent que de ce que le villageois coche. Le site ne devine pas un régime à partir des achats.
- **Pas d'adresse IP, de navigateur ni de géolocalisation** dans les événements : seulement le type, la fonctionnalité, le produit, la date et un identifiant de session au hasard.
- **Pas de besoins d'accessibilité ni de handicap** : le site ne les demande pas.
- **Aucun événement pour un visiteur non connecté** : `/api/events` ne stocke rien sans session.

---

## 3. Consentements

**Lesquels.** Deux consentements séparés, indépendants l'un de l'autre :

| Consentement | Ce qu'il autorise |
| --- | --- |
| Suggestions personnalisées (`personalization`) | Garder ce que le villageois consulte, ajoute au panier, cherche ou écarte, et l'envoyer au service de recommandation |
| Statistiques d'utilisation (`analytics`) | Mesurer quelles fonctionnalités du site sont utilisées. Rien n'est utilisé pour recommander. |

**Quand ils sont demandés.** À la première visite après connexion ou inscription, dans une fenêtre qui s'ouvre tant que le villageois n'a jamais répondu, y compris pour les villageois de l'historique. Les deux cases sont **décochées** par défaut. « Continuer sans rien partager » est un bouton de même taille et de même importance qu'« Enregistrer mes choix » : refuser est aussi simple qu'accepter.

**Comment ils sont stockés.** Une ligne par villageois dans `consents` (`personalization`, `analytics`, `updated_at`), écrite par `PUT /api/me/consents`. Refuser enregistre aussi une ligne, avec les deux à `false`, pour ne plus reposer la question.

**Aucun événement avant le consentement.** `/api/events` relit la ligne `consents` à chaque lot. Un événement n'est enregistré que si le consentement qu'il demande est donné. Sans ligne, rien n'est enregistré.

**Comment les retirer.** Depuis la page « Mes données » (menu du compte → Mes données), à tout moment. Retirer un consentement **efface aussi les événements déjà collectés** de ce type. Pour la personnalisation, le site demande en plus au service de recommandation d'effacer le villageois (`DELETE /users/{id}`). Si ce service ne répond pas, la page le dit au villageois.

**Ce que le villageois obtient s'il refuse.** Tout le catalogue, la recherche, le panier et le paiement fonctionnent normalement. Les suggestions restent possibles, mais non personnalisées : les produits populaires de l'île.

**Ce qui ne dépend pas du consentement.** Compte, panier, commande et paiement sont nécessaires à l'exécution du contrat de vente (RGPD, article 6.1.b). Les commandes sont ensuite conservées au titre de l'obligation comptable (article 6.1.c). Le cookie de session est strictement nécessaire au fonctionnement du site.

---

## 4. Pseudonymisation et rôles

Dans le back-office, un villageois n'apparaît **que par son identifiant** (`V-0322`, ou l'identifiant donné à l'inscription). Ses email, prénom et nom ne sont jamais renvoyés par les routes `/api/bo/*`, ni affichés.

| Rôle | Ce qu'il voit |
| --- | --- |
| `villageois` | Ses propres données seulement, sur « Mes données ». Pas d'accès au back-office : il est renvoyé vers l'accueil et les routes `/api/bo/*` répondent 403. |
| `analyste` | Ventes et stock, produits (lecture seule), commandes, flux d'événements, usage des recommandations. Il ne voit pas la liste des villageois ni leur fiche. |
| `admin` | Tout ce que voit l'analyste, plus la liste et la fiche de chaque villageois (préférences déclarées, consentements, événements, achats), la modification des produits et des rôles. |

Le temps réel du back-office (`/ws/bo`) refuse aussi la connexion à un villageois (403).

---

## 5. Droits des villageois

Tout se fait depuis la page **« Mes données »** (`/mes-donnees`), accessible par le menu du compte dans l'en-tête.

| Droit | Comment |
| --- | --- |
| Accès | La page affiche le compte, les préférences, les consentements et le nombre d'articles au panier, de commandes et d'événements. « Télécharger toutes mes données (JSON) » (`GET /api/me/export`) donne tout le détail : compte, consentements, panier, commandes, événements. |
| Rectification | Préférences et consentements modifiables sur la même page. |
| Retrait du consentement | Décocher puis « Enregistrer mes choix » efface les événements correspondants, ici et, pour la personnalisation, dans le service de recommandation. |
| Effacement | « Supprimer mon compte », avec confirmation. `DELETE /api/me` efface en **une seule transaction** les événements, consentements, panier et le compte. Si une étape échoue, rien n'est effacé. Puis le site demande au service de recommandation d'effacer le villageois (`DELETE /users/{id}`) et déconnecte le villageois. |
| Portabilité | L'export JSON est lisible par une machine. |

Les commandes passées sont **conservées pour la comptabilité**, sous le seul identifiant : le nom et l'email disparaissent avec le compte.

---

## 6. Données partagées avec des tiers

| Destinataire | Ce qui est envoyé | Pourquoi |
| --- | --- | --- |
| **Stripe** (paiement) | Les articles du panier (nom, prix, quantité, identifiant produit) et l'identifiant du villageois (`client_reference_id`). L'email et la carte sont saisis par le villageois directement sur la page de Stripe. | Encaisser le paiement et relier le webhook au bon villageois |
| **Service de recommandation** (équipe IA, même hébergement) | Les événements autorisés par le consentement personnalisation : identifiant villageois, identifiant de session, type, fonctionnalité, produit, date, marque « simulé ». Les produits en rupture de stock (sans donnée personnelle). Les demandes d'effacement d'un villageois. | Calculer des recommandations, ne pas proposer un produit épuisé, appliquer le droit à l'effacement |

Aucune donnée n'est vendue ni envoyée à un autre tiers. Le service de recommandation reçoit l'historique d'achats fourni par le projet, où les villageois ne sont identifiés que par leur identifiant.

---

## 7. Conformité au RGPD

| Principe | Comment le site le respecte |
| --- | --- |
| **Licéité, loyauté, transparence** | Une base légale pour chaque donnée (registre ci-dessus). Page `/confidentialite` liée à l'inscription, à la fenêtre de première visite et à « Mes données ». Consentements décochés par défaut, refus aussi simple que l'acceptation. |
| **Limitation des finalités** | Deux consentements séparés : les statistiques d'usage ne servent jamais à recommander. Les préférences déclarées ne servent qu'à filtrer et recommander. |
| **Minimisation** | Voir la partie 2 : pas d'adresse, pas d'IP, rien de déduit, rien pour un visiteur non connecté. |
| **Exactitude** | Le villageois modifie ses préférences à tout moment. |
| **Limitation de la conservation** | Événements effacés après 13 mois. Compte effacé à la demande. Panier vidé au paiement. Commandes gardées pour la seule obligation comptable. |
| **Sécurité** | Mots de passe hachés (bcrypt). Session dans un cookie `httpOnly`, `SameSite=Lax`, `Secure` en production, JWT signé. Requêtes SQL paramétrées. Rôles vérifiés côté serveur sur chaque route `/api/bo/*` et sur le WebSocket du back-office. Signature des webhooks Stripe vérifiée. Aucune donnée de carte chez nous. |
| **Droits des personnes** | Accès, export, rectification, retrait et effacement en libre-service sur « Mes données », effacement propagé au service de recommandation. |
| **Responsabilité** | Ce registre, la date de chaque consentement en base, et les tests automatiques qui vérifient les consentements, le retrait, l'export et l'effacement (`tests/unit/api/privacy.test.ts`, `tests/e2e/rgpd.spec.ts`). |

---

## 8. Limites connues

- **Les allergènes sont des données de santé** (article 9). Le consentement est explicite (case cochée par le villageois), mais une vraie boutique ferait une analyse d'impact (AIPD) et le séparerait du consentement général.
- **Pas de journal des accès** du personnel aux fiches villageois.
