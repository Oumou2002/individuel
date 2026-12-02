# Deux fonctionnalités métier — recette V1.2
Le contexte MOA prévoit vente en ligne, suivi et historique des achats. Le POC comprend deux parcours métier indépendants de l'authentification :
1. Recherche du catalogue et panier persistant.
2. Validation du panier, création transactionnelle et suivi de commandes simulées.

## Règles de gestion
- Le prix et le stock sont contrôlés par le serveur; aucune donnée bancaire.
- Un verrou transactionnel par sujet JWT sérialise les mutations du panier et la validation. Les produits sont verrouillés dans l'ordre de leurs identifiants. En cas de stock insuffisant ou panier vide, HTTP 409 et aucune mutation.
- Chaque ligne de commande conserve nom, prix et quantité au moment de la validation. La commande et le décrément des stocks sont enregistrés avec le vidage du panier dans la même transaction.
- Le client consulte exclusivement ses propres commandes (100 dernières). Un compte gestionnaire peut consulter les 100 dernières commandes et faire avancer le statut : confirmed → preparing → shipped → delivered. Pas de retour arrière ni de saut d'étape. Le rôle est vérifié sur l'API, pas seulement dans React.
- Les statuts sont simulés par le gestionnaire; aucun transporteur ni paiement connecté. Annulation, remboursement, pagination et idempotence avec identifiant de requête restent des évolutions.

## API
| Méthode | Route | Accès |
|---|---|---|
| GET | /api/products | Public |
| GET/PUT/DELETE | /api/cart et /api/cart/{id} | Client authentifié |
| POST | /api/orders | Client authentifié (201 ou 409) |
| GET | /api/orders | Historique du client authentifié |
| GET | /api/orders/admin | Rôle order-manager |
| PATCH | /api/orders/admin/{id} | Rôle order-manager, corps {"status":"preparing"} |

## Recette sur navigateur
1. Créer deux comptes clients A et B. Rechercher un produit, ajouter deux unités avec A, recharger, vérifier persistance et total.
2. Valider la commande avec A; vérifier numéro, total, panier vide, historique, stock décrémenté.
3. Déconnecter A et connecter B; vérifier absence de la commande A et impossibilité d'accéder à l'API de gestion (403).
4. Dans l'administration Keycloak https://localhost:8443/auth/admin/, sélectionner le realm petite-maison. Le rôle realm order-manager est inclus dans le JSON d'un nouveau realm. Sur un realm existant, créer ce rôle manuellement s'il manque. Créer un compte gestionnaire dédié et lui attribuer le rôle via Users > Role mapping. Ne pas l'attribuer aux clients ordinaires.
5. Connecter le gestionnaire; section Gestion des commandes; avancer successivement le statut. Reconnecter A ou actualiser son historique et constater le statut.
6. Essayer de valider un panier vide ou devenu incompatible avec le stock. Vérifier refus, conservation du panier en cas de stock insuffisant et absence de doublon après double validation.

## Tests et preuves
Pytest couvre calcul, panier vide, stock, authentification, autorisation RBAC, historique, transitions, indisponibilité DB, concurrence et intégrité des données sur PostgreSQL. Vitest couvre recherche, ajout, validation et erreurs, historique et gestion des statuts avec API/IAM simulés. Capturer les résultats CI et SonarCloud; effectuer la recette avec le vrai Keycloak séparément. Les scénarios sont écrits; seuls les rapports exécutés constituent une preuve.

## Schéma de séquence
```mermaid
sequenceDiagram
 participant C as Client
 participant A as API FastAPI
 participant D as PostgreSQL
 C->>A: POST /api/orders + JWT
 A->>A: Vérification du JWT
 A->>D: Verrou panier et produits
 A->>D: Contrôle quantités et prix
 alt Stock disponible
 D-->>A: Lignes valides
 A->>D: Transaction commande + stock + vidage panier
 A-->>C: 201 commande confirmée
 else Refus
 A-->>C: 409 sans modification
 end
```

La recette CI ajoute trois comptes jetables et des tests Playwright sur le vrai Keycloak : connexion, commande, déconnexion, isolation, gestion des statuts et consultation. L'inscription libre reste à tester sur navigateur local. Les captures n'incluent pas les mots de passe.
