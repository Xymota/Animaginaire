import { describe, expect, it } from 'vitest'
import { adventure as schema, type Adventure } from '../schema/adventure'
import data from '../content/adventures/carnaval-des-bloups.json'
import { availableChoices, choose, currentScene, proceed, start, visibleBlocks, type PlayState } from './engine'
import { remainingSpan, sceneMinutes } from './graph'

const adv: Adventure = schema.parse(data)
const AGES = { petits: ['p-', '3-5'], moyens: ['m-', '6-7'], grands: ['g-', '8-10'] } as const

/** Joue toutes les combinaisons de choix à partir d'un état. */
function playAll(s: PlayState, minutes = 0, path: string[] = []): { end: PlayState; minutes: number; path: string[] }[] {
  const m = minutes + sceneMinutes(adv, s.sceneId)
  const p = [...path, s.sceneId]
  if (s.finished) return [{ end: s, minutes: m, path: p }]
  const cs = availableChoices(currentScene(adv, s), s.world)
  if (!cs.length) return playAll(proceed(adv, s), m, p)
  return cs.flatMap((c) => playAll(choose(adv, s, c.id, 0), m, p))
}

describe('Le carnaval des Bloups', () => {
  for (const [choice, [prefix, age]] of Object.entries(AGES)) {
    const runs = playAll(choose(adv, start(adv, 0), choice, 0))

    it(`${age} ans : chaque parcours va au bout, reste dans son âge et dure environ 1h30`, () => {
      expect(runs.length).toBeGreaterThan(1)
      for (const r of runs) {
        expect(r.path.every((id) => id.startsWith(prefix))).toBe(true)
        for (const id of r.path) {
          const a = adv.scenes[id].activity
          if (a) expect(adv.activities[a].ages).toEqual([age])
        }
        expect(r.end.world.inventory).toContain('morceau-roue')
        expect(r.minutes).toBeGreaterThanOrEqual(85)
        expect(r.minutes).toBeLessThanOrEqual(100)
      }
    })
  }

  it('le vote des 8-10 ans change la conclusion', () => {
    const ends = playAll(choose(adv, start(adv, 0), 'grands', 0)).map((r) => visibleBlocks(currentScene(adv, r.end), r.end.world)[0].text)
    expect(new Set(ends).size).toBe(3)
  })

  it('répéter le secret de Monsieur Pareil change la pancarte de fin (6-7 ans)', () => {
    const runs = playAll(choose(adv, start(adv, 0), 'moyens', 0))
    for (const r of runs) {
      const text = visibleBlocks(currentScene(adv, r.end), r.end.world).map((b) => b.text).join(' ')
      expect(text.includes('on répare ce qu\'on casse')).toBe(r.path.includes('m-crier'))
    }
  })

  it('le choix de l’âge ne compte pas dans la durée', () => {
    expect(sceneMinutes(adv, adv.start)).toBe(0)
    expect(remainingSpan(adv, adv.start).max).toBeLessThanOrEqual(100)
  })
})
