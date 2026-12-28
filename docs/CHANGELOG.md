# Changelog

## 0.1.3 — 2026-12-28
- Nouvelle aventure « Le carnaval des Bloups » (respect des différences, 1h30) avec trois parcours au choix au
  lancement : 3-5, 6-7 et 8-10 ans.
- Une pochette PDF à imprimer par âge, téléchargeable depuis la fiche (champ `printables`), fabriquée par
  `scripts/pochettes/carnaval-des-bloups.cjs`.
- Champ de scène `choicesLabel` ; âge affiché sur les activités quand une aventure vise plusieurs tranches.

## 0.1.2 — 2026-12-14
- Nouvelle aventure « Bubulix et les aurores perdues » (3-5 ans, 1h30, citoyenneté, 3 fins selon le vote du conseil).
- Tests : toutes les aventures du catalogue doivent être valides, sans alerte et clé en main.

## 0.1.1 — 2026-12-14
- Aventure clé en main : les enfants dessinent la lettre de Bubulix en ouverture ; l'animateur cache les 3 feuilles
  pendant « Devenir le vent ». Plus d'enveloppes, de cerceaux, de plateau ni de grelot réel.
- Nouveau champ `prepMinutes`, affichage « Aucune préparation » et filtre « Sans préparation ».
- Champ `after` : texte affiché après l'activité.

## 0.1.0 — 2026-12-14
- Moteur narratif (graphe de scènes, conditions, inventaire, retour arrière, remplacement d'activité, temps).
- Schéma Zod et validateur (erreurs et alertes), commande `npm run validate`, 21 tests automatisés.
- Bibliothèque (recherche, filtres, favoris), fiche de préparation (surprises masquées, impression).
- Mode aventure mobile : texte à lire, dialogues, consignes, activités avec chrono, choix, pause, historique,
  trésors, mode nuit, taille du texte, écran maintenu allumé, sauvegarde automatique.
- Hors connexion (PWA installable).
- Aventure « La lettre envolée de Bubulix ».
