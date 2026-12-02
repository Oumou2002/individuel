# Assurance qualité et sécurité applicative – SonarQube
SonarQube est l'outil principal pour la maintenabilité, la fiabilité, la duplication et la revue des règles de sécurité. Il importe la couverture générée par pytest-cov ; il n'exécute pas les tests. Les fonctionnalités de détection varient selon l'édition. Un hotspot nécessite une revue, et n'est pas nécessairement une vulnérabilité confirmée. Bandit, pip-audit, npm audit et Trivy restent complémentaires.
## Mode local (retenu pour le POC)
1. Démarrer le serveur SonarQube local, vérifier http://localhost:9000.
2. Créer un projet local avec clé petite-maison. Générer un token d'analyse de projet, ne pas le versionner. Installer SonarScanner CLI et le rendre accessible dans PATH.
3. Depuis GitHub Actions, télécharger l'artifact backend-test-reports du run réussi correspondant au même code. Extraire coverage.xml dans backend/coverage.xml. Les rapports unit.xml et integration.xml peuvent être conservés pour le jury.
4. Depuis la racine du dépôt, exécuter python scripts/normalize_coverage.py. Puis, dans PowerShell, définir $env:SONAR_HOST_URL = "http://localhost:9000" et saisir le token localement ($env:SONAR_TOKEN). Exécuter sonar-scanner "-Dsonar.qualitygate.wait=true". Retirer la variable de session ensuite.
5. Contrôler que les fichiers Python et React sont analysés, que les lignes de couverture Python sont correctement importées et que les tests ne sont pas analysés comme du code applicatif. La couverture globale Sonar peut différer de la couverture Python, faute de rapport de couverture frontend.
6. Relever le Quality Gate, la duplication, les problèmes de fiabilité/maintenabilité, les vulnérabilités et les hotspots. Configurer un Quality Gate adapté (nouveau code, seuils et édition). Conserver le SHA, la date, les captures et les mesures.
## CI GitHub facultative
Le job sonarqube est ajouté au pipeline mais s'exécute uniquement sur push main si la variable SONAR_ENABLED vaut true. Pour l'activer : Settings > Secrets and variables > Actions, créer le secret SONAR_TOKEN et les variables SONAR_HOST_URL (URL HTTPS accessible au runner) et SONAR_ENABLED=true. La livraison GHCR attend alors un Quality Gate réussi. Un runner GitHub hébergé ne peut pas accéder au localhost de l'étudiante. Ne pas exposer SonarQube local sur Internet ni connecter un runner personnel aux PR publiques. En mode local, le job est ignoré et la validation Sonar doit être effectuée manuellement avant fusion. Community Build : une branche analysée par projet, analyser la branche candidate dans un projet de laboratoire puis main dans le projet de référence si nécessaire.
## KPI et preuves
| Indicateur | Cible proposée | Dernier résultat mesuré |
|---|---|---|
| Couverture lignes Python hors tests | >=80% | 94,33% pytest-cov |
| Duplication SonarQube | <=3% | à mesurer |
| Vulnérabilités hautes/critiques non traitées | 0 | scans CI réussis, résultat Sonar à mesurer |
| Latence p95 catalogue (50 utilisateurs) | <=500 ms | à mesurer JMeter |
Indicateurs complémentaires : taux de tests réussis (19/19 sur le dernier pipeline validé), hotspots revus (100% visés). Ne pas confondre couverture backend avec couverture globale Sonar, ni résultat de scan avec absence absolue de faille.
## Processus de remédiation
Pour chaque finding : identifiant/règle, fichier, risque et exploitabilité, gravité, responsable, échéance, correction, nouveau scan et preuve. Revoir les hotspots avec le RSSI, justifier les faux positifs ou risques acceptés, ne pas masquer les alertes pour rendre un gate vert. Prioriser les risques élevés et critiques avant livraison.
