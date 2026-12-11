# Matrice de conformité à la grille individuelle (20 points)
Transcription synthétique des trois photos de la grille, 11 critères. Les points sont ceux du barème, pas une note attribuée.
| Critère | Points | Preuves existantes | À démontrer |
|---|---:|---|---|
| Protocole d'expérimentation en bac à sable | 2 | kubernetes/README.md, journal des difficultés CI | exécution Minikube, interactions, difficultés, résultats, décision |
| Implémentation technique du POC | 4 | code, architecture, Docker, OIDC, TLS, manifests | connexion réelle, persistance, orchestration, limites |
| Fonctionnalité métier conforme aux besoins MOA | 1 | backlog, panier et commandes | démonstration US01-US09 et recette réelle |
| Livraison continue schématisée et intégrée | 3 | ci.yml, docs/06-ci-cd.md, run réussi | mise à jour du schéma, livraison GHCR après fusion |
| Compétences et formation | 1 | docs/02-pilotage.md | écart attendu/actuel, formation et évaluation |
| Environnement managé, disponibilité, montée en charge | 2 | manifests HPA, JMeter | pods Ready, remplacement de pod, mesures réelles |
| Au moins 4 indicateurs qualité | 1 | docs/08-sonarqube.md | valeurs mesurées et actions dette |
| Politique de tests, deux types réussis | 2 | pytest, PostgreSQL, Vitest, rapports CI | expliciter rôles et stratégie de non-régression |
| Remédiation et au moins 2 bonnes pratiques sécurité | 2 | TLS, JWT/OIDC, isolation panier, SQL paramétré, scans | Sonar, priorisation et preuves avant/après |
| Schémas et tableaux lisibles | 1 | Mermaid, matrices | support de soutenance lisible |
| Oral structuré adapté à l'auditoire | 1 | docs/05-soutenance.md | répétition 20 min et questions |
| Total | 20 | | |
## Référence microservices validée — 10 décembre 2026
Commit 8feef9e6ad72f4b07046ffa6674e24230efc73cc, PR #3, run [48568075910](https://github.com/Oumou2002/individuel/actions/runs/48568075910). Tous les jobs de validation réussis, release GHCR ignorée (PR).
- 68 tests : Commerce 28 (96,36 % lignes), Catalogue 7 (100 %), Notifications 9 (98,63 %), React 24 (97,67 % lignes). 3 intégrations PostgreSQL.
- SonarCloud nouveau code : couverture 95,9 %, duplication 0 %, notes fiabilité/sécurité/maintenabilité A; condition hotspots revus 100 %. Gate OK.
- Quatre images applicatives : Trivy HIGH/CRITICAL bloquant réussi; audits Python, npm et Bandit réussis.
- Recette Playwright : authentification réelle, checkout pendant arrêt RabbitMQ, isolation client, transitions et mobile; après reprise, quatre événements distincts persistés une fois dans les reçus de simulation; cibles Prometheus et huit panneaux Grafana vérifiés. Arrêt/reprise Catalogue testé; Commerce reste accessible.
- Kubernetes : événement synthétique DB/outbox/AMQP/reçu, collecte métriques, 30/30 HTTP 200 pendant suppression d'un pod Commerce.
| Utilisateurs | Requêtes | p95 ms | Erreurs % | req/s |
|---:|---:|---:|---:|---:|
| 10 | 3948 | 60 | 0 | 32,99 |
| 25 | 8572 | 157 | 0 | 71,55 |
| 50 | 11055 | 492 | 0 | 92,23 |
| 100 | 10536 | 1691 | 0,07 | 87,58 |
Objectif p95 <=500 ms à 50 utilisateurs atteint de justesse, erreurs <1 %. Mesures du GET catalogue seulement, laboratoire 3 CPU/5120 MiB mono-nœud. Comparaison au monolithe (2 CPU/4096 MiB) indicative, pas de benchmark contrôlé.
La consolidation du 11 décembre (pool PostgreSQL, alertes, scans infrastructure/secrets, audit axe) nécessite un nouveau run. Ne pas attribuer les résultats ci-dessus à cette candidate.

À clôturer : nouvelle CI, revue des CVE tiers et axe, recette locale, fusion PR #3 après revue, release GHCR, rapport/PowerPoint et répétition orale. Le barème ne garantit aucune note.
