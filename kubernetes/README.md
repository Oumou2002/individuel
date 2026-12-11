# Expérimentation Kubernetes – laboratoire complet
Minikube local (Docker Desktop), application React/FastAPI, PostgreSQL (PVC), Keycloak de laboratoire et Nginx TLS via port-forward. La base conserve les données; Keycloak start-dev utilise un stockage éphémère, non production. Aucun accès public.
Depuis la racine dans Git Bash (vérifier le contexte kubectl avant de créer des ressources):
```bash
minikube start --cpus=4 --memory=6144
minikube addons enable metrics-server
minikube image build -t petite-maison-api:local backend
minikube image build -t petite-maison-web:local frontend
minikube image build -t petite-maison-catalogue:local catalogue
kubectl config current-context
bash scripts/deploy-k8s-lab.sh
kubectl -n petite-maison-lab port-forward svc/gateway 8443:8443
```
Arrêter Compose avant d'utiliser le port 8443. Ouvrir https://localhost:8443, accepter uniquement le certificat du laboratoire, inscrire un compte et tester le panier. Dans un autre terminal Git Bash: bash scripts/smoke.sh kubernetes.
Le script refuse de recréer un namespace existant afin de préserver les données. Pour mettre à jour les images locales, reconstruire et kubectl -n petite-maison-lab rollout restart deployment/backend deployment/frontend deployment/catalogue.
## Preuves d'expérimentation
- kubectl -n petite-maison-lab get pods,svc,pvc,hpa
- kubectl -n petite-maison-lab top pods
- kubectl -n petite-maison-lab logs -l app=backend --prefix
- kubectl -n petite-maison-lab delete pod <nom-pod-backend> ; observer la recréation, vérifier le catalogue.
- Test de charge JMeter et comparaison p95; HPA réagit à CPU si metrics-server opérationnel.
Limites: mono-nœud, DB non redondée, IAM non persistant, pas de production, pas de certificat public, port-forward. Nettoyage volontaire uniquement après sauvegarde: supprimer le namespace détruit les données du laboratoire.

Si le namespace existe déjà, appliquer la migration avant de redémarrer les images (Git Bash) :
```bash
kubectl -n petite-maison-lab exec -i deployment/db -- psql -U app -d petite_maison -v ON_ERROR_STOP=1 < database/orders.sql
```
Le realm existant doit aussi recevoir le rôle order-manager (voir docs/10-commandes.md). Ne pas supprimer le PVC.

Le job laboratory de GitHub Actions exécute aussi ce laboratoire sur runner Ubuntu éphémère, avec collecte de preuves Kubernetes et JMeter. Les résultats de ce runner ne sont pas ceux du PC de l'étudiante. Le script refuse tout contexte différent de minikube.

La branche microservices ajoute le Deployment, Service et HPA `catalogue`. Le test de charge est désormais un appel distribué Catalogue → Commerce → PostgreSQL; les mesures historiques du monolithe ne valident pas cette version.
