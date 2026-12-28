# Format des aventures (schemaVersion 1)

Une aventure = un fichier JSON dans `src/content/adventures/<id>.json`. Le schéma de référence est
`src/schema/adventure.ts`. Vérifier avec `npm run validate`. Exemple complet : `lettre-envolee-bubulix.json`.

## Racine
| Champ | Rôle |
| --- | --- |
| `schemaVersion` | Toujours `1` |
| `id` | Identifiant (minuscules, chiffres, tirets), identique au nom de fichier |
| `title`, `tagline`, `summary` | Titre, accroche, résumé |
| `ages` | Ex. `["3-5"]` (tranches libres, extensibles) |
| `durationMinutes` | Durée annoncée |
| `themes`, `difficulty`, `dynamism` | Thèmes libres ; `facile/moyen/difficile` ; `calme/modere/dynamique` |
| `participants` | `{ "min": 6, "max": 12 }` |
| `location` | `interieur`, `exterieur`, `les-deux` |
| `prepMinutes` | Temps de préparation avant séance ; `0` = clé en main (attendu par défaut) |
| `objectives`, `materials` | Listes de textes |
| `printables` | Pochettes PDF facultatives : `[{ "label", "file" }]`, fichiers dans `public/pochettes/` |
| `color`, `icon` | Couleur d'accent et emoji de la carte |
| `preparation` | Fiche de préparation (voir plus bas) |
| `flags`, `counters` | Variables : `{ "id": { "label": "…", "initial": false } }` |
| `items` | Objets, pouvoirs, compagnons : `{ "id": { "name", "kind", "description", "icon" } }` |
| `activities` | Activités de l'aventure (voir plus bas) |
| `start` | Scène de départ |
| `scenes` | `{ "id": Scène }` |

## Scène
| Champ | Rôle |
| --- | --- |
| `type` | `narration, dialogue, decision, activite, enigme, evenement, rencontre, recompense, pause, conclusion` |
| `chapter`, `title` | Chapitre affiché en haut, titre de l'étape |
| `blocks` | Contenu avant l'activité : `{ "kind": "read" \| "dialogue" \| "note", "text", "speaker"?, "when"? }` |
| `after` | Contenu affiché après l'activité |
| `activity`, `alternatives` | Activité principale et remplaçants compatibles |
| `minutes` | Temps de narration/discussion hors activité |
| `materials` | Matériel de l'étape |
| `effects` | Effets à l'entrée de la scène |
| `choices` | `{ "id", "label", "hint"?, "to", "when"?, "effects"? }` (2 à 4 en général) |
| `choicesLabel` | Titre au-dessus des choix (défaut : « Que décident les enfants ? ») |
| `branches` + `next` | Suite conditionnelle (`[{ "when", "to" }]`, la première vraie) sinon `next` |
| `intentionalLoop` | Boucle voulue (évite l'alerte) |
| `ending` | Titre de la fin (scènes `conclusion`) |

`read` = à lire aux enfants · `dialogue` = réplique d'un personnage · `note` = consigne pour l'animateur.

## Une aventure, plusieurs âges
Pour adapter l'histoire et pas seulement la difficulté : la première scène est une décision de 0 minute
(`choicesLabel` : « Quel âge ont les enfants ? ») qui mène à un parcours par âge. Préfixer les scènes et activités
(`p-`, `m-`, `g-`), indiquer l'âge visé dans `ages` de chaque activité, et garder des durées proches entre parcours.
L'âge s'affiche alors dans la fiche et dans les activités de remplacement. Exemple : `carnaval-des-bloups.json`.

## Conditions et effets
Conditions : `{ "has": "objet" }`, `{ "flag": "x" }`, `{ "counter": "x", "gte": 2, "lte": 5 }`, `{ "not": … }`,
`{ "all": [ … ] }`, `{ "any": [ … ] }`.
Effets : `{ "give": "objet" }`, `{ "take": "objet" }`, `{ "set": "x", "value": true }`, `{ "add": "x", "value": 1 }`.

## Activité
`name, kind, narrativeFunction?, summary, instructions[], duration {min, recommended, max}, materials[], space?,
dynamism, ages[], objectives[], safety[], variants {simple?, noMaterial?, calmer?, moreDynamic?}`.
Deux activités de même `narrativeFunction` sont interchangeables.

## Fiche de préparation
`context`, `setup`, `safety`, `ageTips`, `groupSize`, `missingMaterial`, `notes` (textes, ou `{ "text", "spoiler": true }`
pour masquer une surprise), `outline` (`[{ "step", "minutes", "spoiler"? }]`).

## Contrôles automatiques
Erreurs : schéma, lien mort, scène de départ absente, objet/variable/activité inconnus, décision à moins de 2 choix,
choix + suite directe, impasse, conclusion qui continue, branches sans `next`, aucune conclusion.
Alertes : scène inaccessible, boucle non marquée, condition impossible, objet jamais obtenu, écart de durée > 25 %
entre chemins, durée éloignée de l'annonce, activité hors tranche d'âge, alternative de fonction différente.
