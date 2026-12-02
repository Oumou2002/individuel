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

## Revue des constats réels – 2 décembre 2026
| Constat | Priorité et responsable | Action | Vérification |
|---|---|---|---|
| Couverture SonarCloud 50,89 % | Bloquant qualité – Lead Developer / QA | Ajouter tests React comportementaux et API, garder seuil 80 % | 96,0 % du nouveau code, Quality Gate OK, run 46863182913 |
| Dépendances Python : 34 constats initiaux | Haute – LD / RSSI | Mise à niveau et nouveau scan | pip-audit réussi |
| Images : constats HIGH initiaux | Haute – DevOps / RSSI | Actualiser images et paquets système | Trivy backend et frontend réussis |
| Picomatch 4.0.7, CVE-2026-112366 | Info – LD / RSSI | Avis retiré : documenter, soumettre à revue et conserver la veille; ne pas imposer de version arbitraire | npm audit 0 vulnérabilité connue; GHSA retiré. Statut SonarCloud non modifié. |
| Performance et disponibilité Kubernetes | À mesurer – DevOps / QA | Exécuter JMeter, suppression d'un pod et vérification de reprise | Non démontré à ce jour |

### Justification Picomatch
La capture SonarCloud affiche un risque ouvert de sévérité Info, dépendance transitive de développement, score historique 8,7 et mention withdrawn. L'avis GitHub GHSA-fc5q-39xc-vjpf indique explicitement son retrait car il ne s'agit pas d'un problème de sécurité; OSV confirme le retrait. La clôture motivée comme faux positif / avis retiré est proposée après validation par le responsable sécurité. Ne pas déclarer une correction de code qui n'a pas eu lieu et ne pas désactiver les règles de scan. Le statut SonarCloud n'a pas été modifié. Le périmètre des scanners et les risques futurs restent à surveiller.
Sources : https://github.com/advisories/GHSA-fc5q-39xc-vjpf ; https://osv.dev/vulnerability/GHSA-fc5q-39xc-vjpf ; https://github.com/Oumou2002/individuel/actions/runs/46863182913 (consultés le 2 décembre 2026).
