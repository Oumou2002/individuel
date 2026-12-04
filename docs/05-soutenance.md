# Soutenance 20 min + 15 min de questions
2 min contexte et enjeux, 4 min pilotage (RACI, risques, budget, Gantt), 4 min architecture et qualité (4 KPI, DevSecOps), 7 min démonstration (catalogue, login, panier, isolation, CI, Kubernetes et charge), 3 min résultats réels, limites et plan de remédiation.
## Questions jury
- Contrainte associée au RSSI ? confidentialité, intégrité, disponibilité, protection des données; il définit la politique, le LD l'applique.
- Pourquoi PostgreSQL ? contraintes, transactions et persistance; panier ne réserve pas le stock.
- Authentification vs autorisation ? identité vérifiée par Keycloak; API isole les ressources par sub vérifié.
- Pourquoi audience JWT ? empêcher l'utilisation d'un jeton destiné à une autre API.
- Pourquoi PKCE ? l'interception du code ne suffit pas à l'échanger sans vérificateur.
- KISS/DRY/SOLID ? montrer fonctions partagées et séparation; pas de surarchitecture.
- Unitaires vs intégration ? logique isolée vs accès réel à PostgreSQL; injection du principal ne teste pas Keycloak.
- Comment limiter dette ? suivre tendances, quality gate, refactoring et tests.
- HPA vs haute disponibilité ? HPA ajuste réplicas; mono-nœud ne protège pas de panne du nœud.
- Comment rollback ? kubectl rollout undo deployment/backend; migrations rétrocompatibles à prévoir.
- Pourquoi aucun paiement ? périmètre POC, pas de stockage de données bancaires.
## Expérimentation
Minikube: suivre kubernetes/README.md. Hypothèse: plusieurs pods accessibles via service et remplacement automatique d'un pod; mesurer, noter environnement, difficultés, limites. Réaliser aussi la configuration OIDC/TLS locale. Conserver captures, versions, commandes, dates et observations réelles. Préparer vidéo de secours.
