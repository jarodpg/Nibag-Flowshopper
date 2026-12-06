# Accessibilité

## 1. Référence

**Règles suivies** : WCAG 2.1, niveau AA. Ce sont aussi les règles vérifiées automatiquement par axe-core dans la CI (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`).

**Profils pour lesquels nous avons conçu le site** (les villageois du sujet) :

| Profil | Besoin | Ce que le site fait pour lui |
| --- | --- | --- |
| **Blathers**, voit à peine et fait ses courses avec un lecteur d'écran | Un texte grand et contrasté, entendre ce qu'il y a dans son panier, savoir quand une action a réussi | Contrastes au moins 4,5:1 pour le texte et 3:1 pour les contours, mise en page qui suit le zoom. Structure HTML (titres, régions, listes), boutons nommés avec le produit (« Ajouter un Coral Bay Gourmet Baguette », « Supprimer … du panier »), quantité lue « Quantité : 2 », « Ajouté au panier » et les confirmations annoncés dans des zones `role="status"` |
| **K.K.**, fait tout au clavier, jamais à la souris | Que rien ne demande une souris, et que le site demande plutôt que deviner | Tout le parcours se fait au clavier, focus visible, fenêtre et menu qui se ferment avec Échap. Les préférences sont des cases à cocher : le site ne devine rien |
| **Tortimer**, ne fait pas confiance aux ordinateurs | Peu d'étapes, des mots simples, pouvoir ignorer une suggestion | Un ajout au panier en un clic, des libellés courts en français (« Continuer sans rien partager », « Enregistrer mes choix »), rien n'est coché d'office |
| **Resetti**, toujours pressé | Un coup d'œil et c'est fini | Recherche en haut de chaque page, ajout au panier depuis la liste sans ouvrir la fiche, paiement en une page |
| **Gulliver**, oublie tout | Retrouver son panier habituel sans s'en souvenir | Panier gardé en base et retrouvé à chaque connexion, sur tous ses appareils |
| Personnel de Nook dans le back-office | Lire les indicateurs, être prévenu des mises à jour sans être submergé | Indicateurs en tableaux, mises à jour regroupées et annoncées poliment |

---

## 2. Règles appliquées

| Règle | Où | Vérification | État |
| --- | --- | --- | --- |
| Langue de la page (`lang="fr"`) | Tout le site | axe (CI) | Fait |
| HTML sémantique : `header`, `main`, `nav`, `search`, titres dans l'ordre, listes | Boutique, connexion, inscription, panier, commande, Mes données, confidentialité | axe (CI), arbre d'accessibilité relu | Fait |
| Texte alternatif des images (nom du produit sur la fiche, `alt=""` quand le nom est déjà écrit à côté) | Fiches, cartes produit, panier, en-tête, rayons | axe (CI), arbre d'accessibilité | Fait |
| Icônes décoratives cachées (`aria-hidden`), icône du prix lue « clochettes » | En-tête, panier, confidentialité, prix | axe (CI), arbre d'accessibilité | Fait |
| Champs de formulaire avec une étiquette | Recherche, connexion, inscription, préférences, consentements | axe (CI) | Fait |
| Boutons nommés sans ambiguïté | « Ajouter au panier : {produit} » dans les listes, boutons +, − et supprimer du panier avec le nom du produit | Test e2e (`catalogue.spec.ts`), axe | Fait |
| Cases regroupées avec `fieldset` et `legend`, consentements avec un nom court et une description séparée (`aria-describedby`) | Fenêtre de première visite, Mes données | axe (CI), arbre d'accessibilité | Fait |
| Contraste du texte au moins 4,5:1 | Tout le site, back-office compris | axe (CI) sur toutes les pages, y compris les 7 vues du back-office | Fait |
| Contraste des contours de composants au moins 3:1 | Champs de formulaire, cases, boutons + et − du panier (`#5B655F` sur blanc : 6,0:1) | Calcul | Fait |
| Focus visible au clavier | Recherche, champs (anneau de 2 px), cases (contour de 3 px), boutons et liens | Parcours au clavier relevé élément par élément | Fait |
| Fenêtre modale accessible : `<dialog>` natif, titre relié, page derrière inerte, fermeture par Échap | Fenêtre de première visite | Test e2e (`rgpd.spec.ts`), axe, ordre du focus relevé | Fait |
| Menu déroulant : bouton avec `aria-expanded`, fermeture par Échap avec retour du focus | Menu du compte | Test e2e (`rgpd.spec.ts`), axe | Fait |
| Cibles d'au moins 44 px | Boutons et champs de l'en-tête (recherche comprise), des formulaires, ajout au panier, boutons +, − et supprimer du panier | Relecture du code, émulation Pixel 7 | Fait |
| Messages d'état annoncés (`role="status"`) | Ajout au panier, quantité du panier, confirmation de commande, Mes données, back-office | Test e2e (`catalogue.spec.ts`), arbre d'accessibilité | Fait |
| Page lisible sur téléphone, sans défilement horizontal | Tout le site | Tous les tests e2e tournent aussi sur un écran Pixel 7 | Fait |
| Lien d'évitement (« aller au contenu ») | Tout le site | — | Pas fait |
| Respect de `prefers-reduced-motion` | Transitions de couleur au survol | — | Pas fait (transitions de couleur uniquement, pas d'animation de mouvement) |
| Adapter l'affichage aux besoins exprimés (« je vois mal », nombre de suggestions) | Boutique | — | Pas fait |

---

## 3. Tests au lecteur d'écran

**Pré-test automatique.** Avant le test manuel, chaque parcours a été rejoué avec Playwright en relevant l'arbre d'accessibilité, c'est-à-dire ce que le navigateur transmet au lecteur d'écran, et l'ordre de passage au clavier. Ce relevé a trouvé et fait corriger :
- des boutons du panier tous nommés pareil (« Ajouter un », « Supprimer l'article ») quel que soit le produit ;
- le message « Ajouté au panier » qui n'était pas annoncé ;
- le nom de chaque produit lu deux fois dans les listes (image puis titre) ;
- les consentements lus avec tout leur paragraphe comme nom ;
- le champ de recherche sans nom ni focus visible ;
- des contrastes trop faibles dans le back-office (menu, titres des indicateurs) ;
- un plantage de la vue « Flux de données » du back-office.



| Lecteur d'écran | Appareil et navigateur | Parcours testé | Date et testeur | Résultat |
| --- | --- | --- | --- | --- |
| Relevé de l'arbre d'accessibilité (Playwright) | Chromium, ordinateur | Recherche, fiche produit, ajout au panier, panier, Mes données, commande, fenêtre de première visite, 7 vues du back-office | Équipe Web | Tous les problèmes relevés ci-dessus corrigés, 0 erreur axe |


---

## 4. Vérifications automatiques

| Outil | Ce qu'il couvre | Comment il tourne |
| --- | --- | --- |
| **axe-core** (`@axe-core/playwright`) | Les règles WCAG 2.1 A et AA vérifiables automatiquement : contrastes, étiquettes, textes alternatifs, rôles ARIA, noms des boutons, structure, langue | Appelé par `expectAccessible(page)` (`Web/nibag/tests/e2e/a11y.ts`) dans les tests end-to-end. Le test échoue au moindre problème. |
| **Playwright** | Parcours au clavier (Échap sur la fenêtre et le menu), rôles et noms accessibles (les tests trouvent les éléments par `getByRole` et `getByLabel`, comme un lecteur d'écran), annonce de l'ajout au panier | `npm run test:e2e`, sur un écran d'ordinateur et un écran de téléphone (Pixel 7) |
| **GitHub Actions** | Lance les tests end-to-end, donc axe, à chaque push et pull request | Job `e2e` de `.github/workflows/ci.yml`. Un problème d'accessibilité fait échouer la CI et bloque le merge. |

**Pages vérifiées par axe** : accueil, rayon, résultats de recherche, fiche produit, panier, connexion, inscription, politique de confidentialité, fenêtre de première visite ouverte, Mes données, menu du compte ouvert, sur ordinateur et sur téléphone. Les 7 vues du back-office (statistiques, produits, commandes, villageois, fiche villageois, flux de données, usage), sur ordinateur.

axe ne trouve qu'une partie des problèmes (environ un tiers des critères WCAG). Le reste se vérifie à la main : ordre du focus, sens des textes alternatifs, annonces des lecteurs d'écran.

---

## 5. Back-office

**Graphiques et tableaux.** Le back-office n'a **aucun graphique** : tous les indicateurs sont affichés en tableaux (Ant Design `Table`) avec des en-têtes de colonnes, lisibles par un lecteur d'écran. C'est le cas pour les ventes et le stock, les commandes, le flux d'événements et l'usage des recommandations. Il n'y a donc pas de tableau équivalent à fournir.

**Contrastes.** Le thème d'Ant Design a été foncé (couleur principale `#0F3D2E`, textes secondaires à 65 % de noir, élément de menu sélectionné vert foncé sur vert clair) pour que toutes les vues passent axe.

**Annonce des mises à jour en direct.** Chaque vue reçoit un message `refresh` par WebSocket quand ses données changent. Le hook `useLiveRefresh` :
- recharge les données ;
- **regroupe** les messages : au plus un rechargement et une annonce toutes les 2 secondes, même si des dizaines d'événements arrivent ;
- écrit un court message (par exemple « Données mises à jour à 14:32:05 ») dans une zone `role="status" aria-live="polite"`, que le lecteur d'écran lit quand il a fini sa phrase, sans interrompre.

Le personnel est ainsi prévenu sans être submergé.

---

## 6. Limites connues

| Limite | Qui est gêné |
| --- | --- |
| **Pas de lien « aller au contenu »** : il faut passer tout l'en-tête au clavier sur chaque page | K.K. et Blathers |
| **Les tailles de texte sont fixées en pixels** à plusieurs endroits : le zoom du navigateur fonctionne, mais pas la taille de police par défaut réglée dans le navigateur | Blathers, s'il agrandit la police plutôt que de zoomer |
| **`prefers-reduced-motion` n'est pas pris en compte** (transitions de couleur uniquement) | Personnes sensibles aux mouvements, peu concernées ici |
| **Le site ne s'adapte pas encore aux besoins exprimés** (« je vois mal », « je n'arrive pas à appuyer sur les boutons ») : pas de réglage d'affichage ni du nombre de suggestions | Tous les profils de la partie 1 |
| **Les recommandations ne sont pas encore affichées**, donc leur explication et le moyen de les écarter ne sont pas encore testés | Tortimer et Resetti |
| **Le back-office repose sur Ant Design**, dont certains composants (sélecteurs de rôle, filtres) n'ont été vérifiés que par axe, pas au lecteur d'écran | Personnel utilisant un lecteur d'écran |
| **Un seul test sur un vrai lecteur d'écran**, fait en direct : les autres parcours ne sont vérifiés que par le relevé automatique | Tous les utilisateurs de technologies d'assistance |
