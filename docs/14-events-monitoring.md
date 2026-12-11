# Architecture événementielle et observabilité — candidate
Trois services métier : Catalogue, Commerce, Notifications. Commerce conserve la transaction stock/panier/commande dans sa base PostgreSQL. Un relais outbox (processus distinct de Commerce) publie les événements order.confirmed, order.preparing, order.shipped et order.delivered vers RabbitMQ. Notifications persiste les reçus de simulation dans sa propre base SQLite; aucune adresse personnelle ni envoi réel de mail.
```mermaid
flowchart LR
 G[Gateway] --> C[Catalogue]
 G --> B[Commerce]
 C -->|REST| B
 B --> D[(PostgreSQL / outbox)]
 D --> R[Relais outbox]
 R -->|AMQP confirm| Q[RabbitMQ]
 Q -->|ack après commit| N[Notifications]
 N --> S[(SQLite reçus)]
 C --> P[Prometheus]
 B --> P
 R --> P
 N --> P
 Q --> P
 P --> F[Grafana]
```
## Cohérence et résilience
Outbox écrite dans la transaction de commande ou de changement de statut. Le relais utilise FOR UPDATE SKIP LOCKED et confirmation de publication, puis marque published_at. Une panne entre confirmation et commit peut entraîner une rediffusion : livraison au moins une fois, déduplication sur event_id, pas de promesse exactly-once de bout en bout. Les messages invalides sont rejetés dans notifications.dead; panne de stockage = nack et retry. Pas de Saga car stock et commande partagent le même domaine transactionnel. Pas de données personnelles dans les événements. RabbitMQ durable avec volume, authentification par secret; AMQP interne non chiffré dans ce labo. Production : comptes AMQP distincts, TLS, broker HA, quotas, rétention, alertes et rotation des secrets.
## Observabilité
Prometheus collecte shop_http_requests_total (méthode, route normalisée, statut), shop_http_duration_seconds (histogramme), shop_events_published_total, shop_outbox_failures_total, shop_notifications_stored et métriques RabbitMQ. Grafana provisionne le dashboard shop-microservices et huit panneaux (débit, p95, erreurs, disponibilité, événements, notifications, échecs, messages en attente). Les métriques ne sont pas exposées via le gateway. En local, interfaces liées à 127.0.0.1 uniquement, HTTP de laboratoire.
## Recette
CI : tests des trois services, audits SAST/SCA et scans des images développées; arrêt RabbitMQ pendant la recette navigateur puis redémarrage, vérification des quatre événements uniques réels et des cibles Prometheus/Grafana. Kubernetes : événement de test explicitement synthétique, vérification des reçus et métriques, puis JMeter. Ne pas réutiliser les anciens chiffres de charge comme preuve de la version actuelle. Dashboard et rapports à capturer après succès.
## Migration locale sans perte
Ajouter à .env deux secrets distincts RABBITMQ_PASSWORD et GRAFANA_ADMIN_PASSWORD. Démarrer db puis appliquer database/outbox.sql sur le volume existant, ensuite docker compose up -d --build. Ne pas supprimer les volumes. Sur un volume neuf le script SQL est automatiquement appliqué.
Grafana : http://localhost:3000 (admin / secret .env); RabbitMQ : http://localhost:15672 (shop / secret .env); Prometheus : http://localhost:9090. Ne pas publier ces interfaces sur Internet.

## Consolidation 11 décembre
Pool PostgreSQL 1–8 connexions par processus, quatre règles Prometheus (cible down, 5xx, p95 catalogue, erreurs outbox). Les règles sont consultables sur /alerts ou /rules; pas d'Alertmanager ni d'envoi d'alerte externe. Scans tiers et accessibilité axe sont ajoutés au workflow. Référence de validation du 10 décembre : docs/07-preuves-ci.md; nouveaux résultats à confirmer.

Mise à niveau de sécurité : Grafana 12.4.17 et Prometheus 3.13.7 LTS. Sauvegarder le volume Grafana avant mise à niveau locale (arrêter Grafana avant copie de sa base SQLite), préserver les volumes, vérifier les panneaux et les règles. Aucun gain de sécurité chiffré avant les nouveaux scans.
