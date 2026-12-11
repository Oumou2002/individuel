# CI/CD : GitHub Actions
Le pipeline s'exécute à chaque push ou Pull Request. Le workflow .github/workflows/ci.yml est la source de vérité.
- CI : tests unitaires Commerce, Catalogue, Notifications, React, tests PostgreSQL, couverture bloquante à 80 %, build React, audit npm.
- Qualité : SonarCloud (SAST standard, duplication, fiabilité, maintenabilité, couverture Python et React importée) et Quality Gate bloquant avant livraison.
- Sécurité : Bandit, pip-audit, Trivy sur les quatre images applicatives. Les erreurs ne sont pas ignorées. Les rapports restent téléchargeables même en cas d'échec.
- Déploiement de validation : Docker Compose sur runner éphémère, génération de secrets et certificat TLS, smoke tests HTTPS/catalogue/issuer/401, logs et destruction de l'environnement. Ce n'est pas une production permanente.
- Livraison : uniquement après succès de tous les jobs sur main, publication dans GitHub Container Registry (GHCR) des images scannées, tag SHA du commit. Aucun secret cloud nécessaire. La publication ne signifie pas un déploiement cloud.
- Déploiement cible : Minikube local ou infrastructure européenne à fournir. SonarCloud intégré à GitHub Actions; renseigner le secret et les clés de projet selon docs/08-sonarqube.md. Ne pas exposer un runner self-hosted à des Pull Requests publiques.
## Incident initial
Run 46855239055 : frontend OK, PostgreSQL OK, collecte Pytest KO (ModuleNotFoundError: app). Correction : pythonpath=. et python -m pytest. Vérifier le prochain run, ne pas annoncer un résultat avant sa conclusion.
## Actions humaines
1. Examiner Actions et les rapports. Corriger chaque vulnérabilité ou documenter une dérogation approuvée; ne pas désactiver les gates.
2. Le package-lock.json est versionné à partir du lockfile réellement généré par CI; utiliser npm ci, et commiter les mises à jour explicites.
3. Dans Settings > Branches / Rulesets, protéger main, exiger une PR et les checks DevSecOps réussis; ne pas bloquer le seul propriétaire avec une approbation impossible.
4. Après validation, fusionner la PR #3 (qui inclut les PR #1 et #2; ne pas fusionner séparément); le push main déclenche la livraison GHCR. Vérifier les packages et leurs permissions.
5. Pour production durable : fournir infrastructure, accès et domaine/certificat valides; définir l'environnement et l'approbation de déploiement. Pas de publication de mots de passe dans le dépôt.

## Recette et expérimentation automatisées
Le job preproduction ajoute une recette navigateur Playwright avec Keycloak réel et comptes jetables. Le job laboratory déploie les images déjà scannées dans Minikube sur runner Ubuntu, vérifie la récupération après suppression d'un pod puis mesure JMeter à 10/25/50/100 usagers pendant 120 s chacun. Les artefacts contiennent les mesures et captures. La livraison sur main attend aussi le succès du laboratoire; le laboratoire bloque si p95 >500 ms ou erreurs >=1 % à 50 utilisateurs, ou si les 30 requêtes pendant la recréation ne réussissent pas. Aucun environnement permanent ni résultat n'est présumé avant l'exécution.

## Consolidation du 11 décembre
Trivy filesystem secret bloquant, scan des six images tierces avec digest et rapport HIGH/CRITICAL (nombre de CVE non bloquant en laboratoire, revue obligatoire avant production), audit axe automatisé et navigation clavier, validation des règles Prometheus. Release exige l'exécution réussie des nouveaux jobs; les résultats sécurité tiers nécessitent triage humain. Ne pas abaisser les seuils existants. Diagramme à jour : docs/03-devsecops.md.
