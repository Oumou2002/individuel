# La Petite Maison de l'Épouvante — POC individuel microservices
## Architecture et périmètre
React/Vite, API Gateway Nginx HTTPS, Keycloak OIDC/PKCE, trois services métier : Catalogue (contenu JSON et lecture d'inventaire REST), Commerce (PostgreSQL, prix, stock, panier, commandes), Notifications (reçus SQLite). Relais transactionnel Outbox, RabbitMQ durable, Prometheus/Grafana. Commandes et notifications simulées; aucun paiement réel.
Docker Compose pour la recette locale, Kubernetes/Minikube pour le laboratoire. CI GitHub Actions, SonarCloud, Trivy et tests pytest/Vitest/Playwright/JMeter.
## Démarrage Windows PowerShell
Depuis la racine, sur feat/microservices. Pour un premier démarrage, copier .env.example en .env, renseigner les identifiants PostgreSQL et Keycloak avec des mots de passe aléatoires distincts; la valeur DATABASE_URL doit correspondre au mot de passe PostgreSQL. Pour une installation existante, conserver ses valeurs et volumes.
```powershell
foreach ($key in @("RABBITMQ_PASSWORD","GRAFANA_ADMIN_PASSWORD")) {
    $lines = @(Get-Content .env)
    if (-not ($lines -match "^${key}=.+$")) {
        $lines = @($lines | Where-Object { $_ -notmatch "^${key}=" })
        $lines += "$key=$([guid]::NewGuid().ToString('N'))"
        $lines | Set-Content .env -Encoding ascii
    }
}
New-Item -ItemType Directory -Force certs | Out-Null
if (!(Test-Path certs/tls.crt) -or !(Test-Path certs/tls.key)) {
    docker run --rm -v "${PWD}/certs:/certs" alpine:3.22 sh -c "apk add --no-cache openssl && openssl req -x509 -newkey rsa:2048 -nodes -days 30 -keyout /certs/tls.key -out /certs/tls.crt -subj /CN=localhost -addext subjectAltName=DNS:localhost"
}
docker compose up -d --wait db
Get-Content database/outbox.sql | docker compose exec -T db psql -U app -d petite_maison -v ON_ERROR_STOP=1
docker compose up -d --build
docker compose restart gateway
docker compose ps
```
Adapter le nom de base et l'utilisateur si personnalisés. Ne jamais commiter .env ou supprimer les volumes pour une simple mise à jour. Pour une très ancienne base, appliquer aussi cart.sql et orders.sql avant outbox.sql. Le TLS auto-signé est réservé au laboratoire.
## Interfaces
- https://localhost:8443 : site; /docs : Swagger Commerce; /catalogue/docs : Swagger Catalogue; /auth/admin/ : IAM.
- http://localhost:15672 : RabbitMQ (shop); http://localhost:3000/d/shop-microservices : Grafana (admin); http://localhost:9090 : Prometheus. Mots de passe dans .env, interfaces exclusivement loopback.
## Validation
[Run microservices de référence du 10/12](https://github.com/Oumou2002/individuel/actions/runs/48568075910) : 68 tests, Quality Gate 95,9 %, quatre images scannées, recette RabbitMQ/observabilité et Kubernetes/JMeter réussies. p95 492 ms à 50 utilisateurs. Les ajouts du 11 décembre doivent repasser la CI. Voir docs/07-preuves-ci.md.
## Documentation
- [Pilotage, compétences, backlog et KPI](docs/02-pilotage.md)
- [DevSecOps et CI/CD](docs/03-devsecops.md), [workflow et livraison](docs/06-ci-cd.md)
- [Risques et remédiation](docs/04-risques-remediation.md)
- [Soutenance et démonstration](docs/05-soutenance.md)
- [Journal des preuves](docs/07-preuves-ci.md), [matrice CESI](docs/09-grille-evaluation.md)
- [Architecture microservices](docs/13-microservices.md), [événements et observabilité](docs/14-events-monitoring.md)
- [Minikube](kubernetes/README.md), [JMeter](jmeter/README.md), [SonarCloud](docs/08-sonarqube.md)
## Limites de laboratoire
Pas de production durable, Keycloak start-dev, AMQP interne non chiffré, SQLite Notifications mono-instance, Catalogue éditorial en lecture seule. Pas de preuve de conformité RGAA complète. Scans d'infrastructure inventorient les CVE; triage et correction requis avant production. Les alertes Prometheus ne sont pas envoyées à un destinataire externe. Les PR #1 et #2 sont historiques, seule #3 doit être finalisée après revue.

## Mise à niveau de l'observabilité
Grafana 12.4.17 et Prometheus 3.13.7 LTS : mise à niveau à la suite des constats Trivy. Si Grafana a déjà été utilisé, sauvegarder sa base et ses configurations avant mise à niveau. Voir docs/04-risques-remediation.md. Les nouveaux scans sont à vérifier.
