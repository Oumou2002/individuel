# La Petite Maison de l'Épouvante – POC individuel
React + Vite, FastAPI, PostgreSQL, Keycloak (OIDC/PKCE), Docker Compose, GitHub Actions et expérimentation Minikube.
## Fonctionnalité
Catalogue public, panier authentifié persistant, modification/suppression, contrôle du stock et calcul du total côté serveur. Pas de paiement ou réservation de stock.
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
```
(adapter utilisateur/base, utiliser Git Bash pour redirection). Pour ancien volume Keycloak sans realm importé, vérifier le realm et les clients avant toute suppression; sauvegarder avant reset.
## Tests
Dans backend: pip install -r requirements-dev.txt ; pytest -m "not integration". Tests d'intégration: définir DATABASE_URL vers une base de test initialisée avec init.sql et cart.sql, puis pytest --cov=app --cov-report=xml. Actions crée sa propre base. Les tests ne prouvent pas encore l'OIDC réel. Sonar scanner: lancer depuis la racine après couverture, renseigner SONAR_HOST_URL et SONAR_TOKEN hors Git. Gate proposé: couverture >=80%, duplication <=3%, aucun finding haut/critique non accepté. Voir Actions pour résultats.
## Documentation
- [Audit initial](docs/01-audit.md)
- [Pilotage, backlog, KPI, RACI, budget, Gantt et formation](docs/02-pilotage.md)
- [Architecture et DevSecOps](docs/03-devsecops.md)
- [Risques et remédiation](docs/04-risques-remediation.md)
- [Soutenance et expérimentation](docs/05-soutenance.md)
- [Minikube](kubernetes/README.md)
- [JMeter](jmeter/README.md)
## Limites
Configuration de laboratoire non validée en exécution lors de la rédaction. Keycloak start-dev/H2 et certificat auto-signé ne sont pas de production; mise à niveau et configuration production nécessaires. GitHub Actions à exécuter, lockfile npm à générer. Manifestes Kubernetes partiels, JMeter plan à créer, résultats Sonar/charge à collecter. Le pipeline GitLab historique est conservé à titre d'archive et non utilisé par GitHub.
