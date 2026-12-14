# Architecture

**Vite + TypeScript + React 19**, application web progressive (PWA, `vite-plugin-pwa`), schéma **Zod 4**, tests **Vitest**.

Pourquoi : TypeScript sécurise un format de données riche ; Zod donne types + validation à l'exécution depuis une seule
source ; React offre l'écosystème le plus solide pour le futur éditeur visuel (graphe) ; Vite produit un site statique
simple pour GitHub Pages.

## Couches
```
src/
  schema/adventure.ts     Schéma Zod : source unique des types et de la validation
  engine/engine.ts        Moteur pur : start, proceed, choose, back, replaceActivity, pause/resume
  engine/graph.ts         Graphe : successeurs, durées par chemin, temps restant, accessibilité
  validator/validate.ts   Contrôles de cohérence (navigateur + CLI)
  content/                Aventures JSON, chargées automatiquement (import.meta.glob)
  storage/storage.ts      localStorage : parties, favoris (sérialisation versionnée)
  ui/                     React : Library, Prep, Play, routeur par ancre, hooks (wake lock, réglages)
scripts/validate.ts       `npm run validate`
.github/workflows/        Vérifications + déploiement GitHub Pages
```
Le moteur n'importe rien de l'UI. L'UI ne modifie l'état qu'au travers des fonctions du moteur.

## État de partie
`PlayState` : scène courante, monde (drapeaux, compteurs, inventaire), **historique d'instantanés** (retour arrière
exact), décisions, activités remplacées, temps écoulé hors pauses. Sauvegardé à chaque changement.

## Temps restant
Somme (minutes de narration + durée recommandée de l'activité) le long des chemins restants : fourchette min-max.

## Hors connexion
Workbox précache tout le site (aventures incluses dans le bundle). Écran maintenu allumé par l'API Wake Lock.
