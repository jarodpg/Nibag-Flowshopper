# Journal des décisions

Les entrées sont classées de la plus récente à la plus ancienne.

---

## 2026-12-06 · Paiement avec Stripe en mode test

- **Contexte :** il fallait un paiement réel mais sans argent réel, avant de brancher le panier.
- **Positions :** proposé par l'équipe Web. Aucun désaccord noté.
- **Décision :** Stripe Checkout en mode test. La commande n'est confirmée qu'à la réception du webhook signé. Décidé par l'équipe Web.
- **Impact :** Web : un relais Stripe dans Docker. IA : reçoit les ruptures de stock après paiement.
- **Changement de contrat :** version 1.0 (`POST /stock/out`).

## 2026-12-06 · Temps réel par simple signal

- **Contexte :** le panier et le back-office devaient se mettre à jour sans recharger la page.
- **Positions :** proposé par l'équipe Web. Aucun désaccord noté.
- **Décision :** le WebSocket envoie seulement `refresh`, et la page recharge ses données par l'API. Décidé par l'équipe Web.
- **Impact :** Web seulement. Aucune donnée personnelle ne passe par le WebSocket.
- **Changement de contrat :** version 1.0 (section 7).

## 2026-12-05 · Recommandations calculées à l'avance

- **Contexte :** il fallait brancher l'IA sur le site avec des réponses rapides, en local.
- **Positions :** proposé par l'équipe IA. Aucun désaccord noté.
- **Décision :** les notebooks exportent les recommandations dans `IA/models/`, et une API FastAPI les sert en filtrant les allergènes déclarés. Décidé par l'équipe IA.
- **Impact :** IA : relancer les notebooks pour prendre en compte de nouvelles commandes. Web : un seul service à appeler.
- **Changement de contrat :** version 1.0 (section 5).

## 2026-12-05 · Connexion des villageois par identifiant seul

- **Contexte :** les 1 000 villageois de l'historique n'ont pas de mot de passe, et l'IA les connaît par leur identifiant.
- **Positions :** proposé par l'équipe Web. Aucun désaccord noté.
- **Décision :** ils se connectent avec `V-0322`. Les nouveaux comptes et le personnel ont un mot de passe. Décidé par l'équipe Web.
- **Impact :** les identifiants sont les mêmes des deux côtés : aucune correspondance à maintenir.
- **Changement de contrat :** version 1.0 (section 6).

## 2026-12-04 · Une baseline avant les modèles

- **Contexte :** pour savoir si un modèle est utile, il faut un point de comparaison.
- **Positions :** proposé par l'équipe IA. Aucun désaccord noté.
- **Décision :** les produits populaires et habituels servent de baseline. Décidé par l'équipe IA.
- **Impact :** chaque feature est comparée à la baseline dans `IA/Documentation/`.
- **Changement de contrat :** aucun.
