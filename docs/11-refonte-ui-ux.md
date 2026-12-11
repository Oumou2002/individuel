# Refonte UI/UX — V1.3
Palette choisie : ivoire #F5F1E8, argent #B5B4BD, émeraude #43B987, vert forêt #216B52 pour les actions accessibles, sauge #DDEAE1. Aucun rouge/noir dans la boutique. Les illustrations SVG locales sont originales et stylisées, non des photographies des produits.

Pages : accueil, boutique, catégorie, détail produit, panier, confirmation avant commande, historique et suivi, gestionnaire, 404. Navigation par History API et liens natifs, fallback Nginx existant; aucune nouvelle dépendance de routage. Filtres et tri côté client adaptés au petit catalogue. L'autorisation reste exclusivement contrôlée par l'API; le front améliore la navigation et masque les sections non pertinentes. États de chargement indépendants et verrou de mutation côté interface. Le paiement et la livraison sont simulés.

Recette : desktop 1440, tablette 768, mobile 320/390, clavier, focus, menu, recherche sans accent, filtres, panier, stock, confirmation, historique, gestionnaire, erreurs HTTP et expiration. Mesurer Lighthouse et axe avant toute déclaration de conformité. Les objectifs de l'audit ne sont pas encore mesurés. Pas de modification des données PostgreSQL ni de suppression des volumes.

## Visualiser sur Windows
```powershell
git fetch origin
git switch feat/frontend-ui-ux-redesign
git pull --ff-only origin feat/frontend-ui-ux-redesign
docker compose up -d --build frontend
Start-Process "https://localhost:8443"
```
Si le projet n'est pas démarré, docker compose up -d --build. Ne pas utiliser down -v. 

## Thème Keycloak
Thème login hérité de keycloak.v2, sans réimplémenter les formulaires. Docker et Minikube montent les fichiers du thème. Pour un realm déjà existant, redémarrer le service Keycloak, ouvrir la console admin du realm petite-maison, Realm settings > Themes > Login theme > petite-maison > Save. Ne pas supprimer les volumes. Un realm neuf importe automatiquement loginTheme.
La recette Playwright utilise Ubuntu 24.04 et installe Chromium avec dépendances. Tests navigateur encore à valider sur cette branche. Les pages sont séparées, mais chargées ensemble (pas de promesse de lazy loading). Pas de Tailwind/TanStack ajoutés : CSS et React natifs limitent le risque de dépendances. Tests de performance et RGAA complets, drawer panier, lint et lockfile restent à finaliser si non validés par CI.

Les feuilles CSS sont réparties en base, layout, catalogue, pages, feedback et responsive. Ajout d'une CSP restrictive au serveur frontend (les pages Keycloak gardent leurs propres en-têtes) et d'un cache pour les ressources versionnées. Tests navigateur requis pour vérifier le bon fonctionnement de la CSP. Le premier passage des tests a relevé un défaut de noms accessibles de boutons; correction par aria-label explicites et réexécution des contrôles.

## Ajustement visuel V1.4
À la demande de l'utilisateur, remplacement de la palette sauge par un fond blanc/ivoire #FAF8F5, surfaces #FFFFFF et bordeaux discret #893E48. Hero photographique de synthèse recadré à partir de la maquette générée, hébergé dans public/images/hero-cinema-v2.webp. Le texte, les liens et le CTA restent des éléments HTML; disposition mobile avec image au-dessus du texte. Les autres illustrations SVG restent stylisées mais sont recolorées. Le visuel hero est une ambiance illustrative, pas une promesse de disponibilité des objets représentés. Aucun changement de données ou de règles métier. Le thème Keycloak est harmonisé. Validation visuelle et CI à confirmer.
