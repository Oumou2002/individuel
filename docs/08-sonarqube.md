# Assurance qualité et sécurité applicative – SonarQube Cloud (SonarCloud)
SonarCloud remplace le serveur SonarQube local. Analyse SAST standard, maintenabilité, fiabilité, duplication et hotspots; couverture importée de pytest-cov et Vitest. Les capacités avancées dépendent du plan. Bandit, pip-audit, npm audit et Trivy restent complémentaires.
## Connexion (une seule fois)
1. Aller sur https://sonarcloud.io et se connecter avec GitHub.
2. Importer le compte/organisation GitHub Oumou2002 puis autoriser l'application SonarQube Cloud à accéder au seul dépôt individuel.
3. Dans Analyze new project, importer Oumou2002/individuel. Choisir le plan Free s'il convient ou OSS uniquement si éligible. Choisir une définition du nouveau code. Relever les clés EXACTES organization et projectKey dans l'assistant d'intégration; ne pas supposer leur valeur.
4. Si l'analyse automatique est proposée, désactiver dans Administration > Analysis Method avant de lancer une analyse CI. Si une analyse automatique initiale de main est déjà en cours, la laisser terminer pour établir la référence avant désactivation.
5. Choisir GitHub Actions comme méthode d'analyse. Générer un token SonarCloud autorisé à analyser le projet. Ne pas créer un deuxième workflow: ci.yml contient déjà le job sonarcloud.
6. GitHub > Settings > Secrets and variables > Actions: ajouter le repository secret SONAR_TOKEN. Onglet Variables: créer SONAR_ORGANIZATION et SONAR_PROJECT_KEY avec les valeurs exactes de SonarCloud. Aucun secret ni clé ne doit être envoyé dans le chat. URL Europe: https://sonarcloud.io.
7. Relancer le pipeline de la PR #1 (Re-run all jobs) depuis Actions, ou pousser un nouveau commit sur audit-devsecops. Le job PR analyse les changements vers main. Si SonarCloud exige une analyse initiale de main, utiliser l'analyse automatique initiale si disponible ou une initialisation CI de main distincte; ne pas contourner le gate.
## Fonctionnement
Le job sonarcloud dépend des tests backend et frontend, récupère les deux rapports et attend le Quality Gate (300 secondes). Les PR internes vers main et les pushes sur main sont analysés, ce qui convient aux limites du plan Free. Les PR de forks ne reçoivent pas le token. Le job échoue explicitement tant que les trois paramètres manquent. La publication GHCR sur main est bloquée si SonarCloud ne réussit pas. Ne pas fusionner une PR rouge.
Le plan Free utilise le Quality Gate disponible par défaut; les gates personnalisés dépendent du plan. La couverture globale inclut le frontend et peut être différente de la couverture Python. Ne pas exclure du code métier pour atteindre artificiellement un seuil.
## KPI et preuves
| Indicateur | Cible proposée | Dernier résultat |
|---|---|---|
| Couverture Python hors tests | >=80% | 94,33% sur 50d8ee7 |
| Duplication SonarCloud (nouveau code) | <=3% | 0,0% |
| Vulnérabilités hautes/critiques non traitées | 0 | scans CI réussis; 1 avis retiré classé Info à revoir |
| Latence p95 catalogue (50 utilisateurs) | <=500 ms | JMeter à exécuter |
Compléments: taux de tests réussis, hotspots revus (100% visés). SonarCloud importe la couverture, il n'exécute pas les tests. La couverture du nouveau code est de 96,0 % (Quality Gate OK), distincte de la couverture globale du projet.
## Remédiation
Pour chaque finding: règle, fichier, risque, gravité, responsable, échéance, correction, nouveau scan et preuve. Revoir les hotspots avec le RSSI. Un hotspot n'est pas une vulnérabilité confirmée. Conserver les captures avant/après, le commit et la date. Ne pas masquer les alertes.
Documentation officielle : https://docs.sonarsource.com/sonarqube-cloud/getting-started/github

## Résultat de la PR #1
Le 2 décembre 2026, le run 46863182913 confirme 35 tests réussis (17 Python, 18 React), 96,0 % de couverture du nouveau code, duplication 0,0 %, Quality Gate OK. La remédiation a amélioré la couverture de 45,11 points sans abaisser le seuil ni exclure de code métier. Le signal Picomatch de sévérité Info fait l'objet d'une revue documentée (avis retiré), pas d'une correction fictive.
