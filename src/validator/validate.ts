/**
 * Validation automatique d'une aventure : schéma + cohérence du graphe.
 * Fonctionne dans le navigateur et en ligne de commande (scripts/validate.ts).
 */
import { parseAdventure, type Adventure, type Condition, type Effect } from '../schema/adventure'
import { reachable, remainingSpan, successors } from '../engine/graph'

export type Severity = 'error' | 'warning'
export interface Issue {
  severity: Severity
  code: string
  message: string
  scene?: string
}

export interface ValidationResult {
  ok: boolean
  adventure?: Adventure
  issues: Issue[]
}

/** Écart toléré entre le chemin le plus court et le plus long (fraction du plus long). */
export const MAX_DURATION_SPREAD = 0.25

export function validate(data: unknown): ValidationResult {
  const parsed = parseAdventure(data)
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({
        severity: 'error' as const,
        code: 'schema',
        message: `${i.path.join('.') || '(racine)'} : ${i.message}`,
      })),
    }
  }
  const adv = parsed.data
  const issues = checkAdventure(adv)
  return { ok: !issues.some((i) => i.severity === 'error'), adventure: adv, issues }
}

function conditionRefs(c: Condition | undefined, out: { items: string[]; flags: string[]; counters: string[] }) {
  if (!c) return
  if ('has' in c) out.items.push(c.has)
  else if ('flag' in c) out.flags.push(c.flag)
  else if ('counter' in c) out.counters.push(c.counter)
  else if ('not' in c) conditionRefs(c.not, out)
  else if ('all' in c) c.all.forEach((x) => conditionRefs(x, out))
  else c.any.forEach((x) => conditionRefs(x, out))
}

export function checkAdventure(adv: Adventure): Issue[] {
  const issues: Issue[] = []
  const err = (code: string, message: string, scene?: string) => issues.push({ severity: 'error', code, message, scene })
  const warn = (code: string, message: string, scene?: string) => issues.push({ severity: 'warning', code, message, scene })

  if (!adv.scenes[adv.start]) err('start-missing', `La scène de départ « ${adv.start} » n'existe pas`)

  const given = new Set<string>()
  const setFlags = new Set<string>()
  const checkEffects = (effects: Effect[], sceneId: string) => {
    for (const e of effects) {
      if ('give' in e || 'take' in e) {
        const ref = 'give' in e ? e.give : e.take
        if (!adv.items[ref]) err('unknown-item', `Objet inconnu « ${ref} »`, sceneId)
        if ('give' in e) given.add(e.give)
      } else if ('set' in e) {
        if (!adv.flags[e.set]) err('unknown-flag', `Variable inconnue « ${e.set} »`, sceneId)
        if (e.value) setFlags.add(e.set)
      } else if (!adv.counters[e.add]) err('unknown-counter', `Compteur inconnu « ${e.add} »`, sceneId)
    }
  }

  const condRefs: { scene: string; refs: { items: string[]; flags: string[]; counters: string[] } }[] = []

  for (const [id, s] of Object.entries(adv.scenes)) {
    for (const to of successors(s)) {
      if (!adv.scenes[to]) err('dangling-link', `Lien vers une scène inexistante « ${to} »`, id)
    }
    for (const actId of [s.activity, ...s.alternatives].filter(Boolean) as string[]) {
      const act = adv.activities[actId]
      if (!act) {
        err('unknown-activity', `Activité inconnue « ${actId} »`, id)
        continue
      }
      if (!act.ages.some((a) => adv.ages.includes(a))) {
        warn('age-mismatch', `L'activité « ${act.name} » ne cible pas l'âge de l'aventure (${adv.ages.join(', ')})`, id)
      }
    }
    if (s.alternatives.length && !s.activity) err('alternatives-without-activity', 'Des alternatives sans activité principale', id)
    if (s.alternatives.length && s.activity) {
      const main = adv.activities[s.activity]
      for (const alt of s.alternatives) {
        const a = adv.activities[alt]
        if (main && a && main.narrativeFunction && a.narrativeFunction !== main.narrativeFunction) {
          warn('alternative-function', `L'alternative « ${a.name} » n'a pas la même fonction narrative`, id)
        }
      }
    }
    if (s.type === 'decision' && s.choices.length < 2) err('decision-without-choices', 'Une scène de décision doit proposer au moins 2 choix', id)
    if (s.choices.length > 0 && (s.next || s.branches.length)) err('choices-and-next', 'Une scène ne peut pas avoir à la fois des choix et une suite directe', id)
    if (s.type === 'conclusion' && successors(s).length) err('conclusion-continues', 'Une conclusion ne doit mener nulle part', id)
    if (s.type !== 'conclusion' && successors(s).length === 0) err('dead-end', "Scène sans suite qui n'est pas une conclusion", id)
    if (s.branches.length && !s.next) err('branches-without-fallback', 'Des branches conditionnelles sans suite par défaut (`next`)', id)
    if (s.choices.length) {
      const hasUnconditional = s.choices.some((c) => !c.when)
      if (!hasUnconditional) warn('all-choices-conditional', 'Tous les choix sont conditionnels : la scène peut se retrouver sans choix', id)
    }

    checkEffects(s.effects, id)
    s.choices.forEach((c) => checkEffects(c.effects, id))

    const refs = { items: [] as string[], flags: [] as string[], counters: [] as string[] }
    for (const b of [...s.blocks, ...s.after]) conditionRefs(b.when, refs)
    s.choices.forEach((c) => conditionRefs(c.when, refs))
    s.branches.forEach((b) => conditionRefs(b.when, refs))
    condRefs.push({ scene: id, refs })
  }

  for (const { scene, refs } of condRefs) {
    for (const i of refs.items) {
      if (!adv.items[i]) err('unknown-item', `Condition sur un objet inconnu « ${i} »`, scene)
      else if (!given.has(i)) warn('impossible-condition', `Condition sur l'objet « ${i} » qui n'est jamais donné`, scene)
    }
    for (const f of refs.flags) {
      if (!adv.flags[f]) err('unknown-flag', `Condition sur une variable inconnue « ${f} »`, scene)
      else if (!setFlags.has(f) && !adv.flags[f].initial) warn('impossible-condition', `La variable « ${f} » n'est jamais activée`, scene)
    }
    for (const c of refs.counters) if (!adv.counters[c]) err('unknown-counter', `Condition sur un compteur inconnu « ${c} »`, scene)
  }

  // Scènes inaccessibles
  const seen = reachable(adv)
  for (const id of Object.keys(adv.scenes)) if (!seen.has(id)) warn('unreachable', 'Scène inaccessible depuis le départ', id)

  // Conclusion atteignable
  const endings = [...seen].filter((id) => adv.scenes[id].type === 'conclusion')
  if (endings.length === 0) err('no-ending', 'Aucune conclusion atteignable')

  // Boucles involontaires (DFS)
  const state = new Map<string, 1 | 2>()
  const dfs = (id: string) => {
    state.set(id, 1)
    const s = adv.scenes[id]
    for (const to of s ? successors(s) : []) {
      if (!adv.scenes[to]) continue
      const st = state.get(to)
      if (st === 1 && !adv.scenes[id].intentionalLoop) warn('loop', `Boucle vers « ${to} » non marquée comme volontaire`, id)
      else if (!st) dfs(to)
    }
    state.set(id, 2)
  }
  if (adv.scenes[adv.start]) dfs(adv.start)

  // Écarts de durée entre chemins
  if (adv.scenes[adv.start]) {
    const span = remainingSpan(adv, adv.start)
    if (span.max > 0 && (span.max - span.min) / span.max > MAX_DURATION_SPREAD) {
      warn('duration-spread', `Écart de durée important entre chemins : ${span.min} à ${span.max} min`)
    }
    const target = adv.durationMinutes
    if (span.max < target * 0.75 || span.min > target * 1.25) {
      warn('duration-target', `Durée des chemins (${span.min}-${span.max} min) éloignée de la durée annoncée (${target} min)`)
    }
  }

  // Objets jamais utilisés : simple information
  for (const id of Object.keys(adv.items)) if (!given.has(id)) warn('item-never-given', `L'objet « ${adv.items[id].name} » n'est jamais obtenu`)

  return issues
}
