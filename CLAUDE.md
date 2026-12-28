# Animaginaire — contexte permanent

Outil web pour **animateurs périscolaires** : conduire des aventures narratives interactives (type « livre dont vous
êtes le héros » + grand jeu). L'animateur lit, les enfants décident collectivement, puis réalisent physiquement
l'activité. Usage personnel du propriétaire (Xymota), sur **smartphone Android**, en séance. Répondre en **français**.

## Règles produit (non négociables sans validation)
- Le site est l'outil de l'animateur, pas un jeu pour enfants. L'animateur garde toujours le contrôle.
- Chaque activité a une justification narrative. Coopération, inclusion, **aucun jeu à élimination**.
- **Clé en main, zéro préparation** : l'animateur arrive n'importe où avec des feuilles et des crayons et lance
  l'aventure. Pas d'enveloppes, d'accessoires ni de matériel spécifique ; on utilise ce qu'on trouve sur place
  (feuilles, vêtements, objets de la salle) ou l'imaginaire. Tout autre matériel est facultatif.
  Une **pochette PDF à imprimer** (cartes, affiches, accessoires) peut enrichir une aventure, sans jamais être obligatoire.
- Peu de bricolage : imagination, corps, voix, collectif. Pas d'illustrations (les enfants dessinent s'il le faut).
- Texte à lire (`read`, `dialogue`) visuellement distinct des consignes animateur (`note`).
- Mascotte récurrente : **Bubulix**, extraterrestre, tic de langage « Bloup ! ». Il ne connaît rien à la Terre et apprend,
  comme un enfant apprend les codes sociaux. Thème de l'an dernier : les émotions. **Thème de l'année : la citoyenneté**
  (règles communes, respect, entraide, vivre ensemble, décider ensemble).
- Fin réussie = des enfants heureux et fiers d'eux. Méchants pour enfants : quelqu'un qui a fait quelque chose de mal,
  rédemption possible.
- Décisions importantes (produit, identité, philosophie) : à valider avec Xymota. Détails techniques : autonomie.

## Règles techniques
- Site statique sur GitHub Pages, aucun backend, aucune API payante, **aucun secret dans le code**.
- Séparation stricte : `src/engine` (TS pur, aucun import UI) · `src/schema` (Zod, source des types) ·
  `src/validator` · `src/content` (JSON) · `src/storage` · `src/ui` (React).
- Ajouter une aventure ne doit **jamais** nécessiter de modifier le moteur : un fichier JSON dans `src/content/adventures/`.
- Routage par ancre (`#/…`) et `base: './'` : compatible avec n'importe quel nom de dépôt Pages.
- Avant tout commit : `npm run check` (types + validation des aventures + tests) puis `npm run build`.
- Toute évolution du format : mettre à jour `src/schema/adventure.ts`, `docs/STORY_FORMAT.md`, le validateur et les tests.
- Ne pas créer de dépôt distant ni publier sans l'accord explicite de Xymota.

## Documentation à maintenir
`docs/PROJECT.md`, `docs/ARCHITECTURE.md`, `docs/STORY_FORMAT.md`, `docs/ROADMAP.md`, `docs/DECISIONS.md`,
`docs/CHANGELOG.md` — à mettre à jour avec chaque changement significatif.
