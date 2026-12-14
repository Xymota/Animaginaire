/**
 * Analyse du graphe de scènes : successeurs, durées par chemin, temps restant.
 * Utilisé par le mode aventure (estimation) et par le validateur.
 */
import type { Adventure, Scene } from '../schema/adventure'

export function successors(scene: Scene): string[] {
  const out = new Set<string>()
  for (const c of scene.choices) out.add(c.to)
  for (const b of scene.branches) out.add(b.to)
  if (scene.next) out.add(scene.next)
  return [...out]
}

/** Durée prévue d'une scène (narration + activité recommandée), en minutes. */
export function sceneMinutes(adv: Adventure, sceneId: string, overrides: Record<string, string> = {}): number {
  const scene = adv.scenes[sceneId]
  if (!scene) return 0
  const actId = overrides[sceneId] ?? scene.activity
  const act = actId ? adv.activities[actId] : undefined
  return scene.minutes + (act?.duration.recommended ?? 0)
}

export interface Span {
  min: number
  max: number
}

/**
 * Durée restante (scène courante incluse) jusqu'à une conclusion, sur tous les chemins.
 * Les conditions sont ignorées (estimation prudente) ; les cycles sont coupés.
 */
export function remainingSpan(adv: Adventure, fromId: string, overrides: Record<string, string> = {}): Span {
  const memo = new Map<string, Span>()
  const visiting = new Set<string>()
  const visit = (id: string): Span => {
    const cached = memo.get(id)
    if (cached) return cached
    const scene = adv.scenes[id]
    if (!scene || visiting.has(id)) return { min: 0, max: 0 }
    visiting.add(id)
    const own = sceneMinutes(adv, id, overrides)
    const next = successors(scene).map(visit)
    visiting.delete(id)
    const span =
      next.length === 0
        ? { min: own, max: own }
        : { min: own + Math.min(...next.map((s) => s.min)), max: own + Math.max(...next.map((s) => s.max)) }
    memo.set(id, span)
    return span
  }
  return visit(fromId)
}

/** Scènes atteignables depuis le départ (conditions ignorées). */
export function reachable(adv: Adventure): Set<string> {
  const seen = new Set<string>()
  const stack = [adv.start]
  while (stack.length) {
    const id = stack.pop()!
    if (seen.has(id) || !adv.scenes[id]) continue
    seen.add(id)
    stack.push(...successors(adv.scenes[id]))
  }
  return seen
}

/** Liste des chapitres dans l'ordre de première apparition (parcours en largeur). */
export function chapters(adv: Adventure): string[] {
  const order: string[] = []
  const seen = new Set<string>()
  const queue = [adv.start]
  while (queue.length) {
    const id = queue.shift()!
    if (seen.has(id) || !adv.scenes[id]) continue
    seen.add(id)
    const ch = adv.scenes[id].chapter
    if (!order.includes(ch)) order.push(ch)
    queue.push(...successors(adv.scenes[id]))
  }
  return order
}
