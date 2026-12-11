# Migration candidate — architecture microservices
## Décision
Le POC monolithique modulaire (ecdfb29) reste intact sur feat/frontend-ui-ux-redesign. À la demande de l'étudiante, extraction d'un domaine Catalogue indépendant. Le CESI demande un POC orchestré et sécurisé (consignes p. 3–5); le choix microservices est ici un choix d'architecture de la candidate, pas une exigence explicite des deux documents transmis.
## Architecture
```mermaid
flowchart TD
 U[Navigateur React] -->|HTTPS| G[Nginx Gateway]
 G --> F[Frontend React statique]
 G -->|GET /api/products| C[Service Catalogue]
 G -->|/api/cart et /api/orders| B[Service Commerce]
 G -->|OIDC PKCE| K[Keycloak]
 B -->|JWT JWKS| K
 C --> E[(Données éditoriales JSON versionnées)]
 C -->|HTTP interne /internal/inventory| B
 B -->|Transactions SQL| D[(PostgreSQL Commerce)]
```
| Service | Responsabilité | Données | Déploiement |
|---|---|---|---|
| Catalogue | Présentation, description, catégories, recherche | editorial.json, propre au service (lecture seule dans cette V1) | Image, Service, Deployment, HPA propres |
| Commerce | Prix/noms commerciaux, stocks, panier, commandes et autorisations | PostgreSQL, tables existantes conservées | Image, Service, Deployment, HPA propres |
| Keycloak | IAM | Stockage IAM du laboratoire | Déploiement distinct, pas un microservice métier développé |
Le contrat interne renvoie id, nom, prix et stock. Catalogue assemble ces informations avec son contenu éditorial. Aucun partage d'accès SQL. Les anciennes colonnes éditoriales de PostgreSQL sont conservées sans utilisation par la nouvelle API pour compatibilité des volumes. Le fichier éditorial est indexé sur les IDs de démonstration; la gestion dynamique de nouveaux produits est hors POC. Les produits non référencés apparaissent dans Autres.
## Cohérence
Stock, panier et commandes restent dans le même bounded context transactionnel. Extraire chacun en un service distinct exigerait un protocole de réservation, saga et idempotence; ne pas prétendre avoir mis en œuvre cette architecture. Les deux services sont indépendamment déployables et scalables mais la lecture catalogue dépend synchronement de Commerce. En cas d'échec de l'inventaire, retour 503 (timeout borné); pas de données de stock inventées. Le gateway refuse l'accès externe à /internal/. Réseau DB isolé dans Compose; en Kubernetes, NetworkPolicies et authentification interservice restent à renforcer.
## Recette
- Tests pytest de Catalogue : contenu, filtre, contrat, erreurs de dépendance; tests Commerce existants et PostgreSQL conservés.
- CI : scans et images des trois composants développés, rapports de couverture des deux API, recette navigateur, test arrêt/reprise Catalogue, laboratoire JMeter/HPA.
- En local : git switch feat/microservices ; docker compose up -d --build ; docker compose restart gateway ; docker compose ps. Aucun docker compose down -v. Swagger Commerce /docs et Catalogue /catalogue/docs.
- Les mesures du monolithe sont une référence avant migration, pas des résultats microservices. Les nouveaux tests doivent être terminés avant la fusion; relever latence, débit, erreurs et HPA de chaque service.
## Limites
Pas de bus de messages, de saga, de base Catalogue mutable, ni de production multi-nœuds. Pas de preuve de performance de la candidate avant le résultat du pipeline. Les rapports et supports doivent être actualisés après validation.

## Évolution validée
Le service Notifications, RabbitMQ, outbox et Grafana sont décrits dans docs/14-events-monitoring.md. Le run 48568075910 du 10 décembre a validé cette architecture distribuée. Les ajouts du 11 décembre restent à revalider. Voir docs/07-preuves-ci.md.
