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

## Mise à jour microservices — 11 décembre 2026
Les tableaux initiaux ci-dessus sont historiques. Référence validée 8feef9e / 48568075910 : gate OK 95,9 %, 68 tests, 4 images applicatives scannées, 30/30 pendant reprise pod, 492 ms à 50 utilisateurs, 1691 ms et 0,07 % erreurs à 100. Panne RabbitMQ : quatre événements stockés sans doublon dans la recette. Voir docs/07-preuves-ci.md.
| Risque résiduel | P x I (hypothèse) | Action, responsable et échéance | Vérification |
|---|---:|---|---|
| Saturation catalogue | 3x3=9 | P1 LD/OPS : pool borné 8 connexions par processus, avant gel POC | Rejouer même JMeter; ne pas inventer gain |
| CVE infrastructure | 3x4=12 | P1 RSSI : scan 6 images avec digest et triage HIGH/CRITICAL, avant exposition | rapports par image; corriger ou accepter formellement |
| Secrets accidentels | 2x4=8 | P1 OPS : scan Trivy secret bloquant et rapports expurgés | CI; rotation si détection |
| Panne broker | 2x3=6 | Outbox + retry + DLQ + reçus idempotents déjà validés; OPS surveille alertes | rejeu panne, absence de doublons observés |
| Accès interservice | 3x4=12 | P1 RSSI/OPS avant production : TLS interne, identités AMQP distinctes, NetworkPolicies vérifiées | test d'accès interdit |
| Perte de données | 2x4=8 | P1 OPS : sauvegarde/restauration PostgreSQL et SQLite, broker HA avant production | exercice restauration |
| Accessibilité | 3x3=9 | P1 QA : axe desktop/mobile et clavier, audit RGAA complet avant production | rapport JSON et grille manuelle |
| Monitoring incomplet | 2x3=6 | P1 OPS : règles Prometheus ajoutées, destinataire Alertmanager, Loki et traces à décider avant production | alertes présentes, test réception futur |
Les règles Prometheus sont configurées mais aucune notification d'astreinte n'est déployée. Le scan d'infrastructure est informatif pour le laboratoire, aucune dérogation production implicite. Ne pas présenter le projet comme homologué.

## Audit infrastructure — 11 décembre 2026 (avant mise à niveau)
Run [48743427255](https://github.com/Oumou2002/individuel/actions/runs/48743427255), commit 94956b7. Comptages par occurrence paquet/CVE et cible, pas CVE uniques. Les scans ont réussi techniquement; ils révèlent des constats.
| Image | HIGH | CRITICAL | Total |
|---|---:|---:|---:|
| Grafana 12.1.1 | 183 | 14 | 197 |
| Prometheus 3.5.0 | 106 | 4 | 110 |
| PostgreSQL 16 Alpine | 25 | 1 | 26 |
| RabbitMQ 4-management | 3 | 0 | 3 |
| Nginx Alpine | 3 | 0 | 3 |
| Keycloak 26.8.2 | 2 | 0 | 2 |
| Total | 322 | 19 | 341 |
Le scan secret dédié et les quatre images applicatives sont réussis sur ce run; les tests Commerce passent 31/31 (dont 4 PostgreSQL), couverture 96,85 %. Ce run a été remplacé par des commits ultérieurs avant validation intégrale.
Remédiation prioritaire : Grafana 12.4.17 (branche 12.4 maintenue jusqu'au 24/05/2027) et Prometheus 3.13.7 (branche LTS jusqu'au 31/07/2027), versions explicites dans Compose, Kubernetes et matrice Trivy. Les nouveaux scans doivent confirmer les résultats; les autres images restent à trier, sans dérogation implicite. Ne pas exposer les interfaces de laboratoire hors loopback. Examiner aussi les occurrences liées à des versions Go pseudo-versionnées avant de conclure à l'exploitabilité.
Sources : https://grafana.com/docs/grafana/latest/upgrade-guide/when-to-upgrade/ ; https://github.com/grafana/grafana/releases ; https://prometheus.io/docs/introduction/release-cycle/ ; https://prometheus.io/download/ .
