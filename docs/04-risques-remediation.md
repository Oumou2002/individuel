# Risques et remédiation
P et I de 1 à 4; criticité=P×I. 1-4 faible, 5-8 moyen, 9-12 élevé, 13-16 critique. Estimations initiales; évaluer le résiduel après preuve.
| Risque | P | I | Score | Mesure | Responsable |
|---|---:|---:|---:|---|---|---|
| Compromission compte | 3 | 4 | 12 | OIDC, MFA, limitation tentatives | RSSI/OPS |
| Accès panier tiers | 3 | 4 | 12 | sujet JWT et tests isolation | LD |
| Dépendance vulnérable | 3 | 4 | 12 | scans bloquants, mises à jour | LD/RSSI |
| Fuite secrets | 3 | 4 | 12 | secrets non versionnés, rotation | OPS |
| Surcharge | 3 | 4 | 12 | JMeter, pool DB, HPA | OPS |
| Perte données | 2 | 4 | 8 | sauvegarde, restauration | OPS |
| Non-accessibilité | 3 | 3 | 9 | revue RGAA, recette clavier | QA |
| Retard | 3 | 3 | 9 | priorisation, points sprint | PO |
## Remédiation priorisée
P0 avant exposition: valider OIDC de bout en bout, TLS, isolation, corriger les findings critiques/hauts et mettre à niveau Keycloak. P1 avant mise en production: DB IAM dédiée, gestion des secrets, sauvegardes/restauration, limitation débit, audit RGAA et logs centralisés. P2: pool PostgreSQL, HPA après mesures, analyse coûts/latence, tests E2E et SBOM.
| Mesure | Résultat actuel | Preuve attendue |
|---|---|---|
| Tests | non exécutés lors de l'audit statique | rapport Actions |
| Sonar | non mesuré | quality gate et duplication |
| SAST/SCA/Trivy | non mesuré | rapports, tickets et scans après correctif |
| Charge | non mesurée | JTL, p95, débit, erreur |
| K8s | non exécuté | pods Ready et reprise |
Ne jamais présenter une cible comme un résultat. Après mesures, documenter écart, cause, action, responsable, échéance et mesure de contrôle.
