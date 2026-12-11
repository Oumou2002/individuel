# Architecture et cycle DevSecOps
```mermaid
flowchart TD
 U[Navigateur] -->|HTTPS| G[Gateway Nginx]
 G --> F[React]
 G --> C[Catalogue]
 G --> B[Commerce]
 G --> K[Keycloak]
 B -->|JWT / JWKS| K
 C -->|REST inventaire| B
 C --> E[(JSON éditorial)]
 B --> D[(PostgreSQL / outbox)]
 D --> R[Relais outbox]
 R --> Q[RabbitMQ]
 Q --> N[Notifications]
 N --> S[(SQLite)]
 B --> P[Prometheus]
 C --> P
 R --> P
 N --> P
 Q --> P
 P --> V[Grafana / règles alertes]
```
Décisions : frontières métier indépendantes, données privées; stock et commande restent dans une transaction Commerce pour éviter une saga non nécessaire. REST synchrone et messages asynchrones. Les limites de résilience et de stockage sont documentées dans 13/14.
## Cycle
Plan: PO priorise US/KPI, RSSI analyse risques. Code: LD et DEV revues, tests, secrets hors Git. Build: OPS images séparées et npm ci. Test: QA tests unitaires/intégration/E2E, SAST/SCA, scans et Quality Gate. Release: contrôle des résultats, publication par SHA sur main. Deploy: bac à sable Compose et Minikube. Operate: probes, HPA, persistance, outbox. Monitor: Prometheus/Grafana, alertes et retour backlog. Chaque anomalie bloquante retourne en Code.
```mermaid
flowchart TD
 A[Push / PR] --> B[Pytest 3 services / PostgreSQL]
 A --> C[Vitest / build React]
 A --> D[Bandit SCA secrets]
 A --> E[4 images et Trivy]
 A --> I[Audit 6 images infrastructure]
 B --> S[SonarCloud]
 C --> S
 B --> P[Compose / Playwright / RabbitMQ / axe]
 C --> P
 E --> K[Minikube / HPA / JMeter / métriques]
 B --> K
 C --> K
 S --> H{Contrôles réussis}
 P --> H
 K --> H
 D --> H
 E --> H
 I --> H
 H -->|Oui sur main| R[GHCR tags SHA]
 H -->|Non| T[Remédier / relancer]
```
Audit infrastructure : inventaire non bloquant sur le nombre de CVE; exécution du scan exigée, triage humain avant production. Les scans applicatifs et secrets sont bloquants. Aucun résultat de scan ne signifie absence universelle de vulnérabilité.
## Clean Code et tests
Responsabilités métier séparées, DRY via connect/request, validation Pydantic, contraintes SQL, transactions et tests des erreurs. KISS : pas de Saga pour une transaction locale; outbox et déduplication pour effets asynchrones. Tests unitaires, intégration PostgreSQL, navigateur OIDC, panne broker et service, métriques, JMeter. Tests de contraste et clavier automatisés partiels, audit RGAA manuel restant. QA restitue les preuves, LD valide seuils, RSSI revoit risques.
