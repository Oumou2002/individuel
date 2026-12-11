# Pilotage – La Petite Maison de l'Épouvante
## Exigences et contraintes
Entreprise fictive: boutique, fanzine, recommandations, espace communautaire, modération, suivi des commandes; versions futures enchères et diffusion. V1 POC: catalogue/recherche et panier persistant; commande simulée, historique et suivi. Hébergement européen souhaité, protection des données, accessibilité RGAA demandée, sécurité forte, SI fragmenté, stock multi-magasins. Hors POC: paiement, expédition réelle, chat, vente effective et synchronisation des magasins.
## Backlog
| US | En tant que | Je veux | Critères d'acceptation |
|---|---|---|---|
| US01 | visiteur | consulter le catalogue | GET 200, produits et stocks visibles; DB indisponible = 503 |
| US02 | client | me connecter | Keycloak OIDC/PKCE; jeton invalide = 401 |
| US03 | client | ajouter/modifier un produit | quantité entière 1-99; produit inconnu 404; stock insuffisant 409; total calculé serveur |
| US04 | client | retrouver mon panier | données persistées après rechargement; autre sujet JWT ne voit ni ne modifie mon panier |
| US05 | client | supprimer un article | DELETE 204; total recalculé |
| US06 | visiteur | rechercher un produit | filtre nom, catégorie ou description; état sans résultat |
| US07 | client | valider mon panier | transaction stock/commande/panier; 201, panier vide ou stock insuffisant 409 |
| US08 | client | consulter mes commandes | historique et statut, isolation par sujet JWT |
| US09 | gestionnaire | avancer le statut | rôle order-manager requis; transitions séquentielles, sinon 403/409 |
## 4 KPI qualité (cibles proposées)
| KPI | Calcul / mesure | Cible | Action en cas d'écart |
|---|---|---|---|
| Couverture | lignes exécutées/lignes mesurables, pytest-cov | >=80% | ajouter tests sur branches non couvertes |
| Duplication | lignes dupliquées/lignes analysées, SonarCloud | <=3% | extraire logique commune sans sur-abstraction |
| Vulnérabilités hautes/critiques ouvertes | nombre, pip-audit/Trivy après triage | 0 non acceptée | bloquer livraison et corriger |
| Latence p95 | 95e percentile GET catalogue, JMeter à 50 utilisateurs, 2 min | <=500 ms | profilage, index, pool, tests répétés |
Mesurer à chaque MR pour les trois premiers, à chaque release pour la latence. Conserver les rapports, comparer tendances et traiter dette dans backlog. Cibles, pas résultats observés.
## RACI et contraintes
R réalise; A rend compte/valide; C consulté; I informé. PO produit; LD Lead Developer; DEV développeurs; OPS DevOps; QA test; RSSI sécurité.
| Activité | PO | LD | DEV | OPS | QA | RSSI | Contrainte associée |
|---|---|---|---|---|---|---|---|
| Besoins | A | R | C | I | C | C | métier, RGAA |
| Architecture | C | A/R | C | C | C | C | intégration SI, évolutivité |
| Politique sécurité | I | R | C | C | C | A | confidentialité, RGPD |
| Développement | I | A | R | C | C | C | qualité, délais |
| Tests | I | A | R | C | R | C | non-régression |
| Pipeline/déploiement | I | A | C | R | C | C | disponibilité, traçabilité |
| Risque sécurité | I | R | R | R | C | A | acceptation formelle selon mandat |
## Compétences et formation
| Profil | Attendu | Action |
|---|---|---|
| Lead | architecture, revue, pilotage | coaching et revues |
| 2 développeurs juniors | React/Python/SQL | binômage, atelier tests et OWASP |
| DevOps 0,5 ETP | GitHub Actions, Docker, K8s | laboratoire Minikube |
| QA 0,5 ETP | tests automatisés, JMeter | atelier scénarios et interprétation |
| RSSI 0,2 ETP | analyse de risques, sécurité | revue des menaces |
| PO 0,5 ETP | priorisation, acceptation | atelier user stories |
Formation 3 jours: jour 1 Git et tests, jour 2 OIDC/OWASP et scans, jour 3 Docker/K8s et incident simulé. Validation: MR revue, test automatisé, déploiement de labo et restitution; questionnaire avant/après.
## Budget estimatif 6 mois
Coûts chargés hypothétiques, sans contrainte imposée par l'évaluation.
| Poste | EUR |
|---|---:|
| Lead | 42000 |
| Deux juniors | 54000 |
| DevOps mi-temps | 19500 |
| QA mi-temps | 15000 |
| RSSI 20% | 9600 |
| PO mi-temps | 18000 |
| Infra/outils | 3000 |
| Formation | 3000 |
| Audit | 5000 |
| Sous-total | 169100 |
| Réserve 10% | 16910 |
| Total | 186010 |
## Gantt
```mermaid
gantt
 title Roadmap entreprise (hypothèse)
 dateFormat YYYY-MM-DD
 axisFormat %b
 section V1 (6 mois)
 Cadrage :2027-01-01, 30d
 Architecture et CI :2027-01-15, 60d
 POC catalogue/panier/commandes :2027-02-01, 60d
 MVP et intégrations :2027-03-01, 90d
 Tests et sécurité :2027-03-01, 120d
 Remédiation et recette :2027-05-01, 60d
 Livraison V1 :milestone, 2027-06-30, 0d
 section V2 (12 mois)
 Communauté et modération :2027-07-01, 90d
 Enchères (si validé) :2027-09-01, 60d
 Etude diffusion Evil Ed :2027-10-01, 60d
 Recette et livraison :2027-12-01, 30d
```

## Cartographie des compétences — hypothèses pour l'équipe fictive
Échelle 1 découverte, 2 autonome avec accompagnement, 3 autonome, 4 référent. Niveaux initiaux hypothétiques, à confirmer par entretien et exercice; aucun niveau réel d'un salarié n'est affirmé.
| Rôle | Domaine | Initial | Cible | Action et preuve |
|---|---|---:|---:|---|
| Lead | Architecture distribuée, revue qualité | 3 | 4 | ADR, revue PR, justification des frontières |
| DEV frontend | React, tests, accessibilité | 2 | 3 | Atelier Vitest et axe, recette clavier |
| DEV backend | Python, SQL, messagerie | 2 | 3 | Atelier transaction/outbox et test de panne |
| DevOps | CI/CD, Kubernetes, observabilité | 2 | 3 | Déploiement Minikube, HPA et alertes |
| QA | Automatisation et performance | 2 | 3 | Recette Playwright/JMeter, restitution p95 |
| RSSI | IAM, scans et remédiation | 3 | 4 | Triage CVE et revue des droits |
| PO | Backlog et acceptation | 3 | 3 | Validation des critères métier |
Formation sur trois jours : J1 Git/tests/qualité, J2 OIDC/OWASP/outbox, J3 Kubernetes/RabbitMQ/monitoring. Évaluation initiale et finale par réalisation, objectif >=80 % au quiz et validation de la tâche pratique.
## KPI de référence 10 décembre (run 48568075910)
Couverture nouveau code 95,9 % (>=80 %); duplication 0 % (<=3 %); 0 constat HIGH/CRITICAL bloquant sur les 4 images développées au scan (pas sur toute l'infrastructure); p95 492 ms à 50 utilisateurs (<=500 ms). Le 11 décembre : pool SQL et contrôles supplémentaires, nouvelles mesures requises.
