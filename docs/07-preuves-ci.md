# Journal de validation CI/CD
## Exécution 46855239055
Échec collecte Pytest (ModuleNotFoundError: app), frontend et initialisation PostgreSQL réussis. Corrigé via pythonpath et python -m pytest.
## Exécution 46857172734 – commit ffa000f
- 16 tests hors intégration réussis, 1 test d'intégration PostgreSQL réussi (17 au total).
- Couverture affichée 96,49 %, mais incluant les fichiers de tests : mesure à recalculer sur le seul code applicatif. Configuration .coveragerc ajoutée.
- Frontend build et audit npm réussis.
- Bandit réussi. pip-audit : 34 vulnérabilités dans 2 paquets, livraison bloquée. Mise à niveau FastAPI et PyJWT proposée, à confirmer au prochain scan.
- Trivy : job bloqué par référence action 0.33.1 introuvable. Correction vers v0.36.0, référence documentée dans le dépôt officiel Trivy Action.
- Résultats de déploiement temporaire : consulter les logs du job preproduction.
Source : https://github.com/Oumou2002/individuel/actions/runs/46857172734
## Reproductibilité
Générer le verrou npm et l'intégrer à Git ; vérifier la couverture de code hors tests, la sécurité, les tests de bout en bout et les résultats de charge. Ne pas confondre résultats précédents et résultats de la version actuelle.
