# Charge JMeter
Le plan catalogue.jmx est paramétrable : utilisateurs (50), ramp-up (20 s), durée (120 s), host (localhost), port (8443) et protocole (https). Cible uniquement le laboratoire autorisé.
Depuis la racine, Git Bash :
```bash
mkdir -p jmeter/results
jmeter -n -t jmeter/catalogue.jmx -Jusers=50 -Jramp=20 -Jduration=120 -l jmeter/results/50.jtl -e -o jmeter/results/report-50
```
Ouvrir jmeter/results/report-50/index.html. Relancer avec 10, 25, 100 utilisateurs et un chemin de rapport distinct. Certificat auto-signé uniquement pour laboratoire; importer certs/tls.crt dans un truststore Java si nécessaire. Mesurer p95, débit, erreur; garde-fou <1% erreurs, cible p95 <=500 ms à 50 utilisateurs. Noter configuration, jeu de données et commit. Le plan mesure GET catalogue, pas le parcours authentifié. Résultats à collecter, aucun résultat simulé.

Le job GitHub Actions laboratory exécute automatiquement ces quatre profils sur Minikube et produit l'artefact kubernetes-jmeter-evidence (JTL, rapports HTML, load-summary.md). Résultats à vérifier après exécution. Le port-forward et la base du laboratoire limitent la représentativité de la mesure; aucun SLA production n'est déduit.

## Démonstration courte Windows PowerShell
Avec JMeter et keytool installés, cluster de laboratoire démarré et port-forward 8443 actif. Importer le certificat du labo dans un truststore Java distinct; ne pas modifier le truststore global. Utiliser un dossier de résultats neuf.
```powershell
$run = 'jmeter/results/demo-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
New-Item -ItemType Directory -Force $run | Out-Null
keytool -importcert -noprompt -alias lab -file certs/tls.crt -keystore "$run/trust.p12" -storetype PKCS12 -storepass changeit
jmeter -n -t jmeter/catalogue.jmx -Jusers=25 -Jramp=5 -Jduration=30 "-Djavax.net.ssl.trustStore=$run/trust.p12" -Djavax.net.ssl.trustStorePassword=changeit -l "$run/demo.jtl" -e -o "$run/report"
Start-Process "$run/report/index.html"
```
Ce test court sert à la démonstration; il n'est pas comparable aux paliers de 120 s. Dans un autre terminal : kubectl -n petite-maison-lab get hpa -w. Afficher Grafana avec port-forward local.
