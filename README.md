# La Petite Maison de l'Épouvante – POC individuel microservices
React + Vite, FastAPI, PostgreSQL, Keycloak (OIDC/PKCE), Docker Compose, GitHub Actions et expérimentation Minikube.
## Architecture candidate microservices
Deux services métier déployables indépendamment : Catalogue (données éditoriales versionnées, recherche, API publique) et Commerce (prix, stocks, paniers et commandes dans PostgreSQL). Le catalogue appelle le contrat interne HTTP de Commerce; aucune connexion directe à PostgreSQL. Nginx conserve les URL publiques existantes et bloque /internal/. Les deux services disposent d'images, tests et HPA indépendants. Keycloak reste le fournisseur d'identité.
- Swagger Commerce : https://localhost:8443/docs
- Swagger Catalogue : https://localhost:8443/catalogue/docs
- [Architecture et limites de la migration](docs/13-microservices.md)
Les résultats du 7 décembre sont ceux du monolithe; la branche microservices doit repasser toutes les validations.
## Fonctionnalités métier
1. Catalogue public avec recherche et panier authentifié persistant (quantités, suppression, total).
2. Commande simulée transactionnelle, historique et suivi; rôle Keycloak order-manager pour les transitions de statut. Aucun paiement, aucune expédition réelle.
## Démarrage local
Copier .env.example en .env; remplacer les deux occurrences du mot de passe PostgreSQL par la même valeur alphanumérique aléatoire et choisir un mot de passe admin Keycloak différent. Ne jamais commiter .env.
Créer un dossier certs puis générer un certificat de laboratoire (OpenSSL ou Git Bash):
```bash
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes -days 30 -keyout certs/tls.key -out certs/tls.crt -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost"
docker compose up --build -d
docker compose ps
docker compose logs keycloak
```
Sur Windows PowerShell, utiliser Copy-Item .env.example .env, puis Git Bash pour OpenSSL. Faire confiance au certificat uniquement pour ce laboratoire. Naviguer sur https://localhost:8443 ; attendre que Keycloak soit prêt. Connexion puis inscription via Keycloak. Tester panier avec deux comptes. Administration IAM: https://localhost:8443/auth/admin/ ; uniquement local.
Si volume PostgreSQL existe déjà, appliquer la migration sans supprimer les données:
```bash
docker compose exec -T db psql -U app -d petite_maison < database/cart.sql
docker compose exec -T db psql -U app -d petite_maison < database/orders.sql
```
(adapter utilisateur/base, utiliser Git Bash pour redirection). Pour ancien volume Keycloak sans realm importé, vérifier le realm et les clients avant toute suppression; sauvegarder avant reset.
## Tests
Dans backend: pip install -r requirements-dev.txt ; pytest -m "not integration". Tests d'intégration: définir DATABASE_URL vers une base de test initialisée avec init.sql, cart.sql et orders.sql, puis pytest --cov=app --cov-report=xml. Actions crée sa propre base. Les tests ne prouvent pas encore l'OIDC réel. SonarCloud analyse les rapports de couverture dans GitHub Actions. Configurer SONAR_TOKEN, SONAR_ORGANIZATION et SONAR_PROJECT_KEY selon docs/08-sonarqube.md. Cibles: couverture Python >=80%, duplication <=3%, aucun finding haut/critique non accepté. Voir Actions pour résultats.
## CI/CD et déploiement
[Pipeline et étapes de livraison](docs/06-ci-cd.md), [preuves réelles](docs/07-preuves-ci.md). La livraison GHCR est déclenchée sur main uniquement si tous les contrôles réussissent. La préproduction CI est temporaire, pas une production permanente. Voir kubernetes/README.md pour Minikube. Pour la mise à niveau Keycloak 24 vers 26, sauvegarder l'ancien volume et exporter le realm avant toute migration; ne pas supprimer un volume contenant des données importantes.
## Documentation
- [Audit initial](docs/01-audit.md)
- [Pilotage, backlog, KPI, RACI, budget, Gantt et formation](docs/02-pilotage.md)
- [Architecture et DevSecOps](docs/03-devsecops.md)
- [Risques et remédiation](docs/04-risques-remediation.md)
- [Soutenance et expérimentation](docs/05-soutenance.md)
- [Minikube](kubernetes/README.md)
- [JMeter](jmeter/README.md)
## Limites
Configuration de laboratoire non validée en exécution lors de la rédaction. Keycloak start-dev/H2 et certificat auto-signé ne sont pas de production; mise à niveau et configuration production nécessaires. GitHub Actions actif; consulter les résultats récents. Lockfile npm à générer et versionner. Laboratoire Kubernetes complet et plan JMeter fournis, à exécuter. Résultats Sonar/charge à collecter. Le pipeline GitLab historique est conservé à titre d'archive et non utilisé par GitHub.

## Grille et SonarCloud
[Connexion SonarCloud et CI](docs/08-sonarqube.md) · [Matrice de conformité sur 20](docs/09-grille-evaluation.md). SonarCloud remplace le serveur local. La livraison GHCR exige un Quality Gate réussi; renseigner le secret et les deux variables GitHub avant de relancer la PR.

[Recette des deux fonctionnalités et rôle gestionnaire](docs/10-commandes.md).

## Événements et observabilité
Voir [architecture RabbitMQ / Prometheus / Grafana et migration locale](docs/14-events-monitoring.md). Les mesures historiques ne valident pas encore la nouvelle architecture.
