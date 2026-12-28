/**
 * Schéma des aventures Animaginaire.
 * Source unique de vérité : les types TypeScript sont déduits de ce schéma,
 * et le même schéma valide les fichiers JSON à l'exécution.
 * Voir docs/STORY_FORMAT.md.
 */
import { z } from 'zod'

export const SCHEMA_VERSION = 1

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'identifiant en minuscules, chiffres et tirets')

export const AGE_GROUPS = ['3-5', '6-8', '9-12'] as const
export const ageGroup = z.string().min(1) // extensible : '3-5', '6-8', '9-12'…

export const DYNAMISM = ['calme', 'modere', 'dynamique'] as const
export const dynamism = z.enum(DYNAMISM)

export const LOCATIONS = ['interieur', 'exterieur', 'les-deux'] as const

export const SCENE_TYPES = [
  'narration',
  'dialogue',
  'decision',
  'activite',
  'enigme',
  'evenement',
  'rencontre',
  'recompense',
  'pause',
  'conclusion',
] as const

// ---------- Conditions et effets (volontairement simples, sans script) ----------

export type Condition =
  | { has: string }
  | { flag: string }
  | { counter: string; gte?: number; lte?: number }
  | { not: Condition }
  | { all: Condition[] }
  | { any: Condition[] }

export const condition: z.ZodType<Condition> = z.lazy(() =>
  z.union([
    z.strictObject({ has: id }),
    z.strictObject({ flag: id }),
    z.strictObject({ counter: id, gte: z.number().optional(), lte: z.number().optional() }),
    z.strictObject({ not: condition }),
    z.strictObject({ all: z.array(condition).min(1) }),
    z.strictObject({ any: z.array(condition).min(1) }),
  ]),
)

export const effect = z.union([
  z.strictObject({ give: id }),
  z.strictObject({ take: id }),
  z.strictObject({ set: id, value: z.boolean() }),
  z.strictObject({ add: id, value: z.number() }),
])
export type Effect = z.infer<typeof effect>

// ---------- Activités ----------

export const activity = z.strictObject({
  name: z.string().min(1),
  /** Forme d'animation : motricite, danse, chant, mime, dessin, memoire, relaxation… */
  kind: z.string().min(1),
  /** Fonction narrative : deux activités de même fonction sont interchangeables. */
  narrativeFunction: z.string().optional(),
  summary: z.string().min(1),
  instructions: z.array(z.string().min(1)).min(1),
  duration: z
    .strictObject({ min: z.number().positive(), recommended: z.number().positive(), max: z.number().positive() })
    .refine((d) => d.min <= d.recommended && d.recommended <= d.max, 'min ≤ recommandée ≤ max'),
  materials: z.array(z.string()).default([]),
  space: z.string().optional(),
  dynamism,
  ages: z.array(ageGroup).min(1),
  objectives: z.array(z.string()).default([]),
  safety: z.array(z.string()).default([]),
  variants: z
    .strictObject({
      simple: z.string().optional(),
      noMaterial: z.string().optional(),
      calmer: z.string().optional(),
      moreDynamic: z.string().optional(),
    })
    .default({}),
})
export type Activity = z.infer<typeof activity>

// ---------- Scènes ----------

export const block = z.discriminatedUnion('kind', [
  /** Texte à lire à voix haute aux enfants. */
  z.strictObject({ kind: z.literal('read'), text: z.string().min(1), when: condition.optional() }),
  /** Réplique d'un personnage, à lire à voix haute. */
  z.strictObject({ kind: z.literal('dialogue'), speaker: z.string().min(1), text: z.string().min(1), when: condition.optional() }),
  /** Consigne réservée à l'animateur. */
  z.strictObject({ kind: z.literal('note'), text: z.string().min(1), when: condition.optional() }),
])
export type Block = z.infer<typeof block>

export const choice = z.strictObject({
  id,
  label: z.string().min(1),
  hint: z.string().optional(),
  to: id,
  when: condition.optional(),
  effects: z.array(effect).default([]),
})
export type Choice = z.infer<typeof choice>

export const scene = z.strictObject({
  type: z.enum(SCENE_TYPES),
  chapter: z.string().min(1),
  title: z.string().optional(),
  blocks: z.array(block).default([]),
  /** Blocs affichés après l'activité (conclusion narrative de l'activité). */
  after: z.array(block).default([]),
  /** Activité principale de la scène (référence vers `activities`). */
  activity: id.optional(),
  /** Activités de remplacement compatibles proposées à l'animateur. */
  alternatives: z.array(id).default([]),
  /** Minutes de narration/discussion, hors activité. */
  minutes: z.number().min(0).default(1),
  materials: z.array(z.string()).default([]),
  effects: z.array(effect).default([]),
  choices: z.array(choice).default([]),
  /** Titre affiché au-dessus des choix (défaut : « Que décident les enfants ? »). */
  choicesLabel: z.string().min(1).optional(),
  /** Suite conditionnelle : la première branche vraie l'emporte, sinon `next`. */
  branches: z.array(z.strictObject({ when: condition, to: id })).default([]),
  next: id.optional(),
  /** Marque une boucle voulue (ex. réessayer une énigme). */
  intentionalLoop: z.boolean().default(false),
  /** Titre de la fin, pour les scènes de conclusion. */
  ending: z.string().optional(),
})
export type Scene = z.infer<typeof scene>

// ---------- Fiche de préparation ----------

const prepItem = z.union([
  z.string().min(1),
  z.strictObject({ text: z.string().min(1), spoiler: z.boolean().default(false) }),
])
export type PrepItem = z.infer<typeof prepItem>

export const preparation = z.strictObject({
  context: z.string().min(1),
  setup: z.array(prepItem).default([]),
  safety: z.array(prepItem).default([]),
  ageTips: z.array(prepItem).default([]),
  groupSize: z.array(prepItem).default([]),
  missingMaterial: z.array(prepItem).default([]),
  notes: z.array(prepItem).default([]),
  /** Déroulé indicatif : étapes et durées, pour préparer sans lire tout l'arbre. */
  outline: z.array(z.strictObject({ step: z.string(), minutes: z.number().positive(), spoiler: z.boolean().default(false) })).default([]),
})

// ---------- Aventure ----------

export const item = z.strictObject({
  name: z.string().min(1),
  kind: z.enum(['objet', 'pouvoir', 'compagnon', 'evenement', 'personnage']),
  description: z.string().optional(),
  icon: z.string().optional(),
})
export type Item = z.infer<typeof item>

export const adventure = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    id,
    title: z.string().min(1),
    tagline: z.string().optional(),
    summary: z.string().min(1),
    ages: z.array(ageGroup).min(1),
    durationMinutes: z.number().positive(),
    themes: z.array(z.string()).min(1),
    difficulty: z.enum(['facile', 'moyen', 'difficile']),
    dynamism,
    participants: z.strictObject({ min: z.number().int().positive(), max: z.number().int().positive() }),
    location: z.enum(LOCATIONS),
    /** Temps de préparation avant la séance, en minutes (0 = clé en main). */
    prepMinutes: z.number().min(0).default(0),
    objectives: z.array(z.string()).default([]),
    materials: z.array(z.string()).default([]),
    /** Fichiers facultatifs à imprimer, rangés dans `public/` (chemin relatif au site). */
    printables: z
      .array(z.strictObject({ label: z.string().min(1), file: z.string().regex(/^[a-z0-9][a-z0-9/-]*\.pdf$/, 'chemin relatif vers un PDF') }))
      .default([]),
    /** Couleur d'accent de la carte (pas d'illustration). */
    color: z.string().optional(),
    icon: z.string().optional(),
    preparation,
    flags: z.record(id, z.strictObject({ label: z.string(), initial: z.boolean().default(false) })).default({}),
    counters: z.record(id, z.strictObject({ label: z.string(), initial: z.number().default(0) })).default({}),
    items: z.record(id, item).default({}),
    activities: z.record(id, activity).default({}),
    start: id,
    scenes: z.record(id, scene),
  })

export type Adventure = z.infer<typeof adventure>
export type AdventureInput = z.input<typeof adventure>

export function parseAdventure(data: unknown) {
  return adventure.safeParse(data)
}
