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
## Preuve CI actualisée — 4 décembre 2026
Run 47311130597 (b1d94ad) : 47 tests frontend/backend réussis, couverture frontend 97,67 %, backend 96,15 %, SonarCloud nouveau code 95,1 %, duplication 0 %, Quality Gate OK. Authentification réelle Keycloak, checkout, isolation des clients, suivi des commandes et mobile vérifiés par Playwright; Swagger local validé. Bandit, pip-audit, npm audit et scans Trivy HIGH/CRITICAL réussis. Le laboratoire Kubernetes a déployé les pods mais sa recette s'est arrêtée avant JMeter (Swagger n'est pas exposé dans le cluster); correctif apporté, résultat à confirmer. GHCR à valider après fusion. Pas de preuve de disponibilité production, de conformité RGAA ni d'autoscaling effectif sans mesures.
Lien : https://github.com/Oumou2002/individuel/actions/runs/47311130597
