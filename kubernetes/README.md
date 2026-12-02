# Expérimentation Kubernetes (Minikube)
Le manifeste app.yaml déploie les composants applicatifs, pas encore PostgreSQL ni Keycloak. Pour ce bac à sable, fournir une base et un serveur OIDC joignables depuis le cluster; ne pas employer localhost dans les URL internes. Le navigateur doit pouvoir joindre l'issuer OIDC public. Pour l'expérimentation API catalogue seule, OIDC peut rester inutilisé.
1. minikube start
2. minikube addons enable metrics-server
3. minikube image build -t petite-maison-api:local backend
4. minikube image build -t petite-maison-web:local frontend
5. Créer un fichier local non versionné avec DATABASE_URL, OIDC_ISSUER, OIDC_JWKS_URL, OIDC_AUDIENCE; puis kubectl create secret generic backend-config --from-env-file=.env.kube
6. kubectl apply -f kubernetes/app.yaml
7. kubectl get pods,svc,hpa ; kubectl rollout status deployment/backend
8. kubectl port-forward svc/backend 8000:8000 ; tester /health, /ready et /api/products
9. kubectl scale deployment/backend --replicas=3 ; kubectl get pods ; supprimer un pod et observer son remplacement.
10. kubectl logs -l app=backend --prefix ; kubectl top pods.
Preuves à collecter: état Ready, requêtes réussies, remplacement de pod, mesures CPU. Limites: mono-nœud, HPA sans garantie de HA, pas de déploiement complet ni ingress TLS à ce stade. HTTPS est configuré dans Compose; ne pas prétendre avoir testé Kubernetes avant exécution.
