# Documentation interactive de l’API (laboratoire)
Docker Compose monte gateway/local-docs.conf uniquement sur le gateway local, lié à 127.0.0.1:8443. Le manifeste Kubernetes n'expose pas ces routes. Le backend reste sur le réseau interne et les règles JWT/RBAC restent inchangées.

Après git pull :
```powershell
docker compose up -d --build
docker compose restart gateway
Start-Process "https://localhost:8443/docs"
```

- /docs : Swagger UI
- /openapi.json : contrat OpenAPI
- /redoc : documentation alternative
- /health : disponibilité du processus
- /ready : accès PostgreSQL et tables métier

Tester GET /api/products avec Try it out puis Execute. Les routes panier/commandes exigent un access token Keycloak valide (Authorize, champ HTTPBearer), et les routes de gestion exigent le rôle order-manager. Ne pas partager les jetons ni les enregistrer dans des captures. Les commandes restent simulées. Les ressources JS/CSS de Swagger et ReDoc utilisent le CDN par défaut de FastAPI : un accès réseau à ces ressources est nécessaire. Le schéma JSON et les requêtes curl restent disponibles hors ligne. Le certificat auto-signé reste réservé au laboratoire.

La recette HTTPS vérifie le HTML Swagger, le contrat OpenAPI, la présence du mécanisme Bearer et les refus anonymes HTTP 401. Pas de publication ni d'ouverture de port supplémentaire.
