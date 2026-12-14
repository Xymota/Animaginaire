/**
 * Moteur narratif Animaginaire.
 * TypeScript pur : aucune dépendance à l'interface ni au navigateur.
 * Toutes les fonctions sont pures : elles renvoient un nouvel état.
 */
import type { Adventure, Block, Choice, Condition, Effect, Scene } from '../schema/adventure'

export interface World {
  flags: Record<string, boolean>
  counters: Record<string, number>
  /** Inventaire collectif : objets, pouvoirs, compagnons… (identifiants). */
  inventory: string[]
}

export interface DecisionRecord {
  sceneId: string
  choiceId: string
  label: string
  chapter: string
  at: number
}

export interface Snapshot {
  sceneId: string
  world: World
  decisions: DecisionRecord[]
}

export interface PlayState {
  version: 1
  adventureId: string
  sceneId: string
  world: World
  /** Instantanés des étapes précédentes, pour revenir en arrière proprement. */
  history: Snapshot[]
  decisions: DecisionRecord[]
  /** Activité choisie à la place de l'activité prévue, par scène. */
  activityOverrides: Record<string, string>
  /** Temps écoulé cumulé (ms) hors pauses. */
  elapsedMs: number
  /** Horodatage de reprise ; null quand l'aventure est en pause. */
  runningSince: number | null
  startedAt: number
  finished: boolean
}

// ---------- Conditions et effets ----------

export function evaluate(cond: Condition | undefined, world: World): boolean {
  if (!cond) return true
  if ('has' in cond) return world.inventory.includes(cond.has)
  if ('flag' in cond) return world.flags[cond.flag] === true
  if ('counter' in cond) {
    const v = world.counters[cond.counter] ?? 0
    if (cond.gte !== undefined && v < cond.gte) return false
    if (cond.lte !== undefined && v > cond.lte) return false
    return true
  }
  if ('not' in cond) return !evaluate(cond.not, world)
  if ('all' in cond) return cond.all.every((c) => evaluate(c, world))
  return cond.any.some((c) => evaluate(c, world))
}

export function applyEffects(world: World, effects: Effect[]): World {
  let w: World = { flags: { ...world.flags }, counters: { ...world.counters }, inventory: [...world.inventory] }
  for (const e of effects) {
    if ('give' in e) {
      if (!w.inventory.includes(e.give)) w.inventory.push(e.give)
    } else if ('take' in e) {
      w.inventory = w.inventory.filter((i) => i !== e.take)
    } else if ('set' in e) {
      w.flags[e.set] = e.value
    } else {
      w.counters[e.add] = (w.counters[e.add] ?? 0) + e.value
    }
  }
  return w
}

// ---------- Lecture de l'état ----------

export function currentScene(adv: Adventure, state: PlayState): Scene {
  const s = adv.scenes[state.sceneId]
  if (!s) throw new Error(`Scène inconnue : ${state.sceneId}`)
  return s
}

export function visibleBlocks(scene: Scene, world: World, part: 'blocks' | 'after' = 'blocks'): Block[] {
  return scene[part].filter((b) => evaluate(b.when, world))
}

export function availableChoices(scene: Scene, world: World): Choice[] {
  return scene.choices.filter((c) => evaluate(c.when, world))
}

export function activityIdFor(state: PlayState, sceneId: string, scene: Scene): string | undefined {
  return state.activityOverrides[sceneId] ?? scene.activity
}

/** Destination d'une scène sans choix (première branche vraie, sinon `next`). */
export function resolveNext(scene: Scene, world: World): string | undefined {
  for (const b of scene.branches) if (evaluate(b.when, world)) return b.to
  return scene.next
}

// ---------- Transitions ----------

function now() {
  return Date.now()
}

export function start(adv: Adventure, at: number = now()): PlayState {
  const world: World = {
    flags: Object.fromEntries(Object.entries(adv.flags).map(([k, v]) => [k, v.initial])),
    counters: Object.fromEntries(Object.entries(adv.counters).map(([k, v]) => [k, v.initial])),
    inventory: [],
  }
  const first = adv.scenes[adv.start]
  return {
    version: 1,
    adventureId: adv.id,
    sceneId: adv.start,
    world: applyEffects(world, first?.effects ?? []),
    history: [],
    decisions: [],
    activityOverrides: {},
    elapsedMs: 0,
    runningSince: at,
    startedAt: at,
    finished: first?.type === 'conclusion',
  }
}

function enter(adv: Adventure, state: PlayState, to: string, world: World, decisions: DecisionRecord[]): PlayState {
  const target = adv.scenes[to]
  if (!target) throw new Error(`Lien vers une scène inexistante : ${to}`)
  return {
    ...state,
    history: [...state.history, { sceneId: state.sceneId, world: state.world, decisions: state.decisions }],
    sceneId: to,
    world: applyEffects(world, target.effects),
    decisions,
    finished: target.type === 'conclusion',
  }
}

/** Bouton « Continuer » (scènes sans choix, ou activité terminée / passée). */
export function proceed(adv: Adventure, state: PlayState): PlayState {
  const scene = currentScene(adv, state)
  if (availableChoices(scene, state.world).length > 0) throw new Error('Cette scène attend une décision')
  const to = resolveNext(scene, state.world)
  if (!to) return { ...state, finished: true }
  return enter(adv, state, to, state.world, state.decisions)
}

export function choose(adv: Adventure, state: PlayState, choiceId: string, at: number = now()): PlayState {
  const scene = currentScene(adv, state)
  const c = availableChoices(scene, state.world).find((x) => x.id === choiceId)
  if (!c) throw new Error(`Choix indisponible : ${choiceId}`)
  const world = applyEffects(state.world, c.effects)
  const record: DecisionRecord = { sceneId: state.sceneId, choiceId, label: c.label, chapter: scene.chapter, at }
  return enter(adv, state, c.to, world, [...state.decisions, record])
}

/** Revenir à l'étape précédente : restaure l'inventaire et les décisions de l'époque. */
export function back(state: PlayState): PlayState {
  const prev = state.history[state.history.length - 1]
  if (!prev) return state
  return {
    ...state,
    sceneId: prev.sceneId,
    world: prev.world,
    decisions: prev.decisions,
    history: state.history.slice(0, -1),
    finished: false,
  }
}

export function canGoBack(state: PlayState): boolean {
  return state.history.length > 0
}

export function replaceActivity(adv: Adventure, state: PlayState, sceneId: string, activityId: string): PlayState {
  const scene = adv.scenes[sceneId]
  if (!scene) throw new Error(`Scène inconnue : ${sceneId}`)
  if (activityId !== scene.activity && !scene.alternatives.includes(activityId)) {
    throw new Error(`Activité non compatible avec cette scène : ${activityId}`)
  }
  const overrides = { ...state.activityOverrides }
  if (activityId === scene.activity) delete overrides[sceneId]
  else overrides[sceneId] = activityId
  return { ...state, activityOverrides: overrides }
}

// ---------- Temps ----------

export function pause(state: PlayState, at: number = now()): PlayState {
  if (state.runningSince === null) return state
  return { ...state, elapsedMs: state.elapsedMs + (at - state.runningSince), runningSince: null }
}

export function resume(state: PlayState, at: number = now()): PlayState {
  if (state.runningSince !== null) return state
  return { ...state, runningSince: at }
}

export function elapsedMs(state: PlayState, at: number = now()): number {
  return state.elapsedMs + (state.runningSince === null ? 0 : at - state.runningSince)
}
