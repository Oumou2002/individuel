# Journal de validation CI/CD
## Exécution 46855239055
Échec collecte Pytest (ModuleNotFoundError: app), frontend et initialisation PostgreSQL réussis. Corrigé via pythonpath et python -m pytest.
## Exécution 46857172734 – commit ffa000f
- 16 tests hors intégration réussis, 1 test d'intégration PostgreSQL réussi (17 au total).
- Couverture affichée 96,49 %, mais incluant les fichiers de tests : mesure à recalculer sur le seul code applicatif. Configuration .coveragerc ajoutée.
- Frontend build et audit npm réussis.
- Bandit réussi. pip-audit : 34 vulnérabilités dans 2 paquets, livraison bloquée. Mise à niveau FastAPI et PyJWT proposée, à confirmer au prochain scan.
- Trivy : job bloqué par référence action 0.33.1 introuvable. Correction vers v0.36.0, référence documentée dans le dépôt officiel Trivy Action.
- Résultats de déploiement temporaire : consulter les logs du job preproduction.
Source : https://github.com/Oumou2002/individuel/actions/runs/46857172734
## Reproductibilité
Générer le verrou npm et l'intégrer à Git ; vérifier la couverture de code hors tests, la sécurité, les tests de bout en bout et les résultats de charge. Ne pas confondre résultats précédents et résultats de la version actuelle.

## Exécution 46857553468 – daf5224
- 17 tests backend réussis; couverture applicative hors tests 94,33 % (133/141 lignes).
- Bandit OK; pip-audit « No known vulnerabilities found » après mise à niveau FastAPI/PyJWT. Le résultat concerne les dépendances Python de ce scan.
- Build React et audit npm de production OK. Le build signalait des vulnérabilités de développement; le pipeline est étendu à l'audit complet npm.
- Trivy backend : 54 constats HIGH sur les paquets Debian (dont plusieurs sans correctif publié), zéro sur les paquets Python. Trivy frontend : 13 constats HIGH Alpine, tous avec versions corrigées indiquées. Le comptage correspond à des couples paquet/CVE, pas des CVE uniques.
- Actions : migration backend vers Python Alpine et apk upgrade des deux images, mise à niveau Keycloak et des dépendances JS; revalidation requise. Aucun finding ignoré.
- Source : https://github.com/Oumou2002/individuel/actions/runs/46857553468

## Exécution 46857987493 – 8746622
Succès de tous les jobs de validation : 17 tests backend, couverture Python 94,33 %, 2 tests frontend, Bandit/pip-audit/npm audit, deux scans Trivy HIGH/CRITICAL et préproduction Compose (HTTPS, catalogue, issuer OIDC et refus anonyme). Livraison GHCR ignorée sur branche candidate, comme prévu. Source : https://github.com/Oumou2002/individuel/actions/runs/46857987493

## SonarCloud – première analyse CI (46860824175, tentative 2)
Authentification et envoi de l'analyse réussis; Quality Gate FAILED. La résolution des dépendances Python a échoué avec l'interpréteur 3.14 (pydantic-core/PyO3 incompatible). Correctif : Python 3.12 explicite dans le job sonarcloud et chemin de l'interpréteur SCA. Les conditions exactes du gate restent à consulter; aucun seuil abaissé. Analyse automatique à désactiver dans le projet SonarCloud. Tous les autres jobs de validation ont réussi.

## SonarCloud – preuve du Quality Gate initial (84c6c5f)
Capture PR Summary fournie le 2 décembre 2026 : couverture du nouveau code 50,89 % (seuil 80 %, 175 nouvelles lignes à couvrir), duplication 0 %, nouvelles anomalies 0, hotspots 0, 1 risque de dépendance affiché. Une seule condition du gate en échec : couverture. Le risque de dépendance reste à identifier dans Dependency risks, même s'il ne bloque pas ce gate.
Remédiation : tests de comportement React (catalogue, panier, connexion/déconnexion, erreurs, quantités, API et configuration OIDC), sans exclusions de code métier. Réexécuter la CI, comparer la couverture du nouveau code et le Quality Gate; distinguer le résultat SonarCloud de la couverture Python. Les tests frontend utilisent des mocks, le parcours réel Keycloak reste à valider.

## Exécution 46863182913 – 50d8ee7 – Quality Gate validé
- 17 tests backend réussis; couverture Python 94,33 %.
- 18 tests frontend réussis; couverture des lignes Vitest 100 %, branches 97,95 %.
- SonarCloud (nouveau code de la PR) : couverture 96,0 % (seuil 80 %), duplication 0,0 % (seuil 3 %), Quality Gate OK. Gain de 45,11 points de couverture par rapport à la première analyse (50,89 %).
- Bandit, pip-audit, npm audit complet, Trivy backend/frontend et préproduction HTTPS réussis. Livraison GHCR ignorée sur la branche candidate, comme prévu.
- Risque résiduel affiché par SonarCloud : picomatch 4.0.7, CVE-2026-112366, sévérité Info, dépendance transitive de développement; avis GHSA-fc5q-39xc-vjpf retiré car il ne s'agit pas d'un problème de sécurité. Revue documentée dans docs/04-risques-remediation.md. Aucune exclusion ni dérogation au Quality Gate; statut SonarCloud à valider manuellement.
- Source CI : https://github.com/Oumou2002/individuel/actions/runs/46863182913 ; SonarCloud : https://sonarcloud.io/dashboard?id=Oumou2002_individuel&pullRequest=1

## Exécution 47311130597 — b1d94ad — 4 décembre 2026
- Backend : 23/23 tests, dont 3 intégrations PostgreSQL; couverture 96,15 %.
- Frontend : 24/24 tests, couverture lignes 97,67 %; scans de sécurité et builds Docker réussis.
- SonarCloud : Quality Gate OK, couverture du nouveau code 95,1 %, duplication 0 %, fiabilité, sécurité et maintenabilité A, hotspots revus 100 %.
- Recette Playwright réelle : connexion OIDC, validation de commande, isolation entre clients, changement de statut, suivi, navigation mobile et chargement du hero réussis. Swagger local et refus anonyme vérifiés.
- Kubernetes : déploiements Running et PVC Bound, mais test arrêté avant suppression de pod et JMeter : le smoke commun exigeait /docs réservé à Compose. Correction : modes compose/kubernetes séparés, mesure HPA pendant les paliers, seuils de disponibilité et charge contrôlés. Les nouveaux résultats ne sont pas encore disponibles.
- GHCR : non exécuté avant fusion et validations complètes.
Source : https://github.com/Oumou2002/individuel/actions/runs/47311130597

## Verrouillage npm
Le lockfile généré par le job frontend du run 47778527224 a été récupéré et intégré à Git. Docker et CI utilisent désormais npm ci sans fallback npm install. La revalidation de cette version est nécessaire.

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
