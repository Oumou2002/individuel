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
