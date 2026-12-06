# Paiement

Le paiement passe par **Stripe Checkout**, en **mode test** uniquement. Le villageois paie sur la page hébergée par Stripe. La commande n'est confirmée que lorsque Stripe nous l'annonce par un webhook.

---

## 1. Fournisseur et mode test

### Création du compte

1. Créer un compte sur [dashboard.stripe.com](https://dashboard.stripe.com). Aucune vérification d'entreprise n'est nécessaire pour le mode test.
2. Rester en **mode test** (interrupteur « Test mode » du tableau de bord).
3. Dans *Développeurs → Clés API*, copier la **clé secrète de test** (`sk_test_…`).

### Clés de test

| Variable (`.env`) | Rôle | Exemple |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | Créer les sessions de paiement, relire une session, rembourser. Utilisée aussi par le service `stripe` de Docker Compose pour écouter les webhooks. | `sk_test_51…` |
| `STRIPE_WEBHOOK_SECRET` | Vérifier la signature des webhooks reçus. | `whsec_…` |

Le secret de webhook est donné par la Stripe CLI : `docker compose run --rm stripe listen --print-secret`. Il reste le même tant que la clé secrète ne change pas.


### Cartes de test

| Carte | Résultat |
| --- | --- |
| `4242 4242 4242 4242` | Paiement accepté |
| `4000 0000 0000 0002` | Carte refusée |
| `4000 0025 0000 3155` | Authentification 3D Secure demandée, puis acceptée |
| `4000 0000 0000 9995` | Refusée pour fonds insuffisants |

N'importe quelle date d'expiration future, n'importe quel CVC à 3 chiffres et n'importe quel code postal.

### Montants

Les prix du catalogue sont en clochettes. Pour Stripe, une clochette vaut un centime d'euro : un produit à 173 clochettes est facturé 1,73 € (`currency: "eur"`, `unit_amount` = prix en clochettes).

---

## 2. Parcours de paiement

```mermaid
sequenceDiagram
    actor V as Villageois
    participant S as Site (Next.js)
    participant DB as PostgreSQL
    participant ST as Stripe
    participant BO as Back-office

    V->>S: Clic « Payer » sur /panier
    S->>DB: Lire le panier et le stock
    S->>ST: checkout.sessions.create (articles, client_reference_id)
    ST-->>S: URL de la page de paiement
    S-->>V: Redirection vers Stripe
    V->>ST: Saisie de la carte de test
    ST-->>V: Redirection vers /commande/{session_id}
    V->>S: GET /api/orders/{id} toutes les 2 s
    S-->>V: confirmed: false (« confirmation en cours »)
    ST->>S: Webhook checkout.session.completed (signé)
    S->>ST: Relire la session avec ses articles
    S->>DB: Transaction : stock, commande, panier vidé
    S-->>ST: 200
    S-->>BO: WebSocket « refresh »
    V->>S: GET /api/orders/{id}
    S-->>V: confirmed: true (« Votre commande est confirmée »)
```

1. `POST /api/checkout` refuse un visiteur non connecté (401), un panier vide (400) ou un article au-delà du stock (409). Sinon, il crée une session Stripe Checkout à partir du panier et renvoie son URL.
2. Le villageois paie sur la page de Stripe.
3. Stripe le renvoie vers `/commande/{CHECKOUT_SESSION_ID}`. Cette page interroge `/api/orders/{id}` toutes les 2 secondes et affiche « Paiement reçu, confirmation en cours… » dans une zone annoncée aux lecteurs d'écran.
4. **La commande est confirmée au moment précis où la transaction du webhook est validée en base** : la commande existe alors dans `flowshopper_orders`, et `/api/orders/{id}` répond `confirmed: true`. Le retour du navigateur sur la page de succès ne confirme rien à lui seul.

---

## 3. Webhooks traités

Le relais Stripe n'écoute qu'un seul événement : `checkout.session.completed`. Tout autre événement reçu est acquitté (200) sans effet.

| Événement | Condition | Effet sur la commande | Effet sur le stock | Mise à jour en direct |
| --- | --- | --- | --- | --- |
| `checkout.session.completed` | `payment_status = "paid"` | Une ligne par article dans `flowshopper_orders` (`order_id` = id de la session Stripe, numéro de commande suivant pour ce villageois), panier vidé | Décrémenté pour chaque article. Un produit qui tombe à 0 est signalé au service de recommandation (`POST /stock/out`). | Le back-office reçoit `refresh` par WebSocket et recharge ventes, stock et commandes. La page de commande passe à « confirmée » au prochain appel. |
| `checkout.session.completed` | Stock devenu insuffisant entre le panier et le paiement | Aucune commande, tout est annulé | Inchangé | Le paiement est **remboursé** automatiquement (`refunds.create`) |
| `checkout.session.completed` | Paiement non encore réglé (`payment_status` différent de `paid`) | Aucun effet | Aucun effet | Aucune |

Tout le traitement (stock, commande, panier) se fait dans **une seule transaction** : soit tout est enregistré, soit rien.

---

## 4. Vérification de la signature

Le corps brut de la requête et l'en-tête `Stripe-Signature` sont passés à `stripe.webhooks.constructEvent`, avec `STRIPE_WEBHOOK_SECRET`. La bibliothèque officielle recalcule la signature HMAC-SHA256 et vérifie l'horodatage, pour refuser un événement rejoué trop tard.

Si la signature est absente, fausse ou expirée, la route répond **400 « Signature invalide »** et ne touche à rien : pas de lecture de la session, pas d'écriture en base.

Test : `tests/unit/api/payment.test.ts`, « rejette une signature invalide ».

---

## 5. Événements reçus en double

Stripe peut envoyer le même événement plusieurs fois. Au début de la transaction, l'identifiant de l'événement est inséré dans la table `stripe_events` :

```sql
INSERT INTO stripe_events (event_id) VALUES ($1) ON CONFLICT DO NOTHING
```

Si la ligne existait déjà (`rowCount = 0`), l'événement a déjà été traité : rien n'est fait, et la route répond 200 pour que Stripe arrête de le renvoyer. Comme cette insertion fait partie de la même transaction que la commande, un traitement qui échoue n'est pas marqué comme fait et sera retenté.

Le remboursement utilise aussi une clé d'idempotence (`refund-{session_id}`) : il ne peut pas être fait deux fois.

Test : `tests/unit/api/payment.test.ts`, « ne traite qu'une fois un événement reçu deux fois ».

---

## 6. Cas d'échec

| Cas | Ce qui se passe |
| --- | --- |
| **Carte refusée** | Stripe affiche l'erreur sur sa page et le villageois peut essayer une autre carte. Aucune session n'est payée, aucun webhook n'est envoyé : pas de commande, stock et panier inchangés. |
| **Paiement abandonné** | Le bouton retour de Stripe ramène sur `/panier` (`cancel_url`), panier intact. La session expire chez Stripe sans commande. |
| **Webhook jamais reçu** | La commande n'est pas confirmée : la page de commande reste sur « confirmation en cours ». Stripe renvoie l'événement pendant plusieurs jours tant qu'il n'a pas reçu de 200. Une erreur de base pendant le traitement fait répondre 500, pour que Stripe réessaie. |
| **Stripe indisponible** | `POST /api/checkout` répond 502 « Le paiement est indisponible, réessayez plus tard », affiché sur la page panier. Le reste de la boutique fonctionne. |
| **Stock épuisé pendant le paiement** | Le webhook annule tout et rembourse le villageois. |

Tests : `tests/unit/api/payment.test.ts` couvre le 502, le remboursement sur rupture, la session non payée et l'erreur de base qui remonte.

---

## 7. Tests en local

Stripe ne peut pas joindre `localhost` directement. La **Stripe CLI** fait le relais : elle se connecte à Stripe et renvoie les webhooks vers le site.

Avec Docker Compose, c'est automatique : le service `stripe` lance

```
stripe listen --events checkout.session.completed --forward-to web:3000/api/webhooks/stripe
```

avec la clé `STRIPE_SECRET_KEY` du `.env`.

1. Remplir `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` dans `.env` (voir la partie 1).
2. `docker compose up`.
3. Se connecter, remplir un panier, payer avec `4242 4242 4242 4242`.
4. `docker compose logs -f stripe` montre chaque webhook transmis et la réponse du site.

Sans Docker, avec la Stripe CLI installée :

```
stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhooks/stripe
```

Pour renvoyer un événement déjà reçu, par exemple pour vérifier le traitement des doublons : `stripe events resend <evt_id>`.
