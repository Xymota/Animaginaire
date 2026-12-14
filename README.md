# Animaginaire

*Quand l'imagination devient animation.*

Animaginaire est un outil pour animateurs : il guide une séance d'aventure narrative interactive avec des enfants.
L'animateur lit l'histoire sur son téléphone, les enfants décident, puis vivent physiquement la suite
(motricité, danse, chant, mime, dessin, relaxation…). Ce n'est pas un jeu vidéo pour enfants.

## Utiliser

- Ouvrir le site sur le téléphone, choisir une aventure, lire la **fiche de préparation**, puis **Lancer l'aventure**.
- Textes en grand sérif avec un trait coloré : **à lire à voix haute**. Encadrés verts « Animateur » : **consignes pour vous**.
- Chronomètre facultatif par activité (±1 min), retour arrière, pause, remplacement d'activité, historique des décisions.
- La partie est sauvegardée automatiquement sur l'appareil. L'écran reste allumé pendant la séance.
- Après une première visite, le site fonctionne **hors connexion**. Sur Android : menu Chrome → « Ajouter à l'écran d'accueil ».

## Développer

```bash
npm install
npm run dev        # serveur local
npm run check      # types + validation des aventures + tests
npm run validate   # valider seulement les aventures
npm run build      # site statique dans dist/
```

Ajouter une aventure : déposer un fichier JSON dans `src/content/adventures/` (format : `docs/STORY_FORMAT.md`),
puis `npm run validate`. Aucun code à modifier.

## Documentation

- `CLAUDE.md` : contexte et règles de développement
- `docs/PROJECT.md` : cahier des charges
- `docs/ARCHITECTURE.md` : architecture technique
- `docs/STORY_FORMAT.md` : format des aventures
- `docs/ROADMAP.md`, `docs/DECISIONS.md`, `docs/CHANGELOG.md`

## Licence

Code sous MIT, aventures sous CC BY-SA 4.0. Voir `LICENSE`.
