# Audit initial et périmètre
Base auditée: main, commit 1aab5728747cc31c71fd07f3be6982f67b7f1734. Analyse statique, pas un pentest.
| Constat | Risque | Correction proposée |
|---|---|---|
| auth.py non raccordé, clé fictive, audience non contrôlée | usurpation | validation JWKS RS256, issuer/audience/expiration et dépendance sur panier |
| panier React en mémoire | perte, aucune isolation serveur | PostgreSQL, sujet JWT, prix calculé serveur |
| DB publiée et identifiants par défaut | fuite | réseau interne, variables obligatoires |
| Vite en dev, HTTP | exposition | build Nginx et passerelle TLS locale |
| tests dépendants d'une DB absente en CI | fausse confiance | service PostgreSQL dans GitHub Actions et tests unitaires |
| Trivy non bloquant | vulnérabilités non traitées | scans bloquants dans Actions |
| aucune orchestration ni logs structurés | indisponibilité | manifests Minikube et logs JSON |
| absence de verrou npm | builds non reproductibles | générer et versionner package-lock.json après npm install, puis npm ci |
| Keycloak 24 ancien et start-dev | risque de dépendances, H2 non production | mise à niveau testée, PostgreSQL dédié et mode production avant ouverture publique |
Périmètre POC: catalogue et panier authentifié, pas de paiement, commande, enchères ni streaming. Les résultats d'exécution restent à collecter.
