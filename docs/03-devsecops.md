# Architecture, qualité et sécurité
```mermaid
flowchart TD
 U[Navigateur React] -->|HTTPS| G[Nginx TLS]
 G --> F[Frontend statique]
 G -->|API| A[FastAPI]
 G -->|OIDC PKCE| K[Keycloak]
 A -->|JWKS et JWT| K
 A -->|SQL paramétré| D[(PostgreSQL)]
 A --> L[Logs JSON stdout]
```
Architecture Compose locale; en cible Kubernetes, TLS ingress, secrets et stockage géré en Europe. Le manifeste fourni expérimente les composants web/API uniquement.
## Cycle de vie DevSecOps
Plan: backlog, classification des données et menaces; Code: petites MR, revue, secrets hors Git; Build: images minimales, dépendances; Test: unitaires, intégration PostgreSQL, SAST/SCA, scans images; Release: rapports, validation QA/RSSI, versionnement; Deploy: probes, rollout, rollback; Operate: logs, alertes et sauvegardes; Monitor: KPI, incidents et retour backlog.
```mermaid
flowchart TD
 A[Push / Pull Request] --> B[Unitaires Python]
 B --> C[Intégration PostgreSQL et couverture]
 A --> D[Build React et audit npm]
 C --> S[SonarCloud et Quality Gate]
 D --> S
 S --> H
 C --> E[SAST Bandit et pip-audit]
 D --> F[Build images]
 E --> F
 F --> G[Trivy HIGH CRITICAL]
 G --> H{Contrôles réussis ?}
 H -->|Oui| I[Validation puis déploiement manuel]
 H -->|Non| J[Correction et nouvelle MR]
 I --> K[Logs et tests de charge]
 K --> A
```
## Politique de tests
Unitaires: quantité et calcul décimal; intégration: catalogue/SQL, persistance, isolation, refus des entrées invalides. Les tests injectent un sujet et ne prouvent pas l'intégration Keycloak réelle: démontrer aussi connexion, expiration, utilisateur A/B, absence de token et audience incorrecte. Tests d'accessibilité manuels clavier, labels, contrastes et audit automatisé. Test de charge catalogue avec JMeter, montée 10/25/50/100 usagers, relever p95, débit et erreurs. SonarCloud analyse la duplication et la couverture importée; quality gate à paramétrer.
## Clean Code
KISS: monolithe FastAPI modulaire, pas de microservices prématurés. DRY: connect() et request() partagés. SRP: auth, accès DB, modèle panier, routes et composants séparés. OCP, LSP, ISP, DIP: objectifs d'évolution; ne pas prétendre démontrer LSP sans familles d'implémentations; FastAPI Depends permet injection du principal et tests. Ajouter interface de repository uniquement si utile.
## Politique de sécurité
Inventorier frontend, API, DB, IAM, passerelle, CI, images et dépendances; responsables LD/OPS, revue RSSI. Moindre privilège, authentification centralisée, autorisation côté serveur par sujet; JWT court et validation signature, issuer, audience. TLS local auto-signé uniquement pour laboratoire; vrai certificat et renouvellement en production. Pas de tokens ni mots de passe dans logs. Données minimales, durée de conservation et droit de suppression à définir. Secrets hors Git. Scans et triage documenté, aucune dérogation implicite. Sauvegardes chiffrées et test de restauration à mettre en œuvre. Keycloak start-dev réservé au POC; MFA, protection brute force et configuration production à valider. RGAA: tester, ne pas annoncer conformité sans audit.

## Extension commandes
Transaction PostgreSQL atomique avec verrou par utilisateur et verrous de produits ordonnés. Le prix et le nom sont historisés; le stock est décrémenté seulement à la validation simulée. Autorisation RBAC `order-manager` vérifiée côté API pour les changements de statut. Voir docs/10-commandes.md.
