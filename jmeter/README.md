# Charge JMeter
Le plan catalogue.jmx est paramétrable : utilisateurs (50), ramp-up (20 s), durée (120 s), host (localhost), port (8443) et protocole (https). Cible uniquement le laboratoire autorisé.
Depuis la racine, Git Bash :
```bash
mkdir -p jmeter/results
jmeter -n -t jmeter/catalogue.jmx -Jusers=50 -Jramp=20 -Jduration=120 -l jmeter/results/50.jtl -e -o jmeter/results/report-50
```
Ouvrir jmeter/results/report-50/index.html. Relancer avec 10, 25, 100 utilisateurs et un chemin de rapport distinct. Certificat auto-signé uniquement pour laboratoire; importer certs/tls.crt dans un truststore Java si nécessaire. Mesurer p95, débit, erreur; garde-fou <1% erreurs, cible p95 <=500 ms à 50 utilisateurs. Noter configuration, jeu de données et commit. Le plan mesure GET catalogue, pas le parcours authentifié. Résultats à collecter, aucun résultat simulé.
