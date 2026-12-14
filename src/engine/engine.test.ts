import { describe, expect, it } from 'vitest'
import { adventure as schema } from '../schema/adventure'
import data from '../content/adventures/lettre-envolee-bubulix.json'
import {
  availableChoices, back, canGoBack, choose, currentScene, elapsedMs, pause, proceed, replaceActivity,
  resume, start, visibleBlocks, activityIdFor, type PlayState,
} from './engine'
import { remainingSpan, chapters } from './graph'
import { restore, serialize } from '../storage/storage'

const adv = schema.parse(data)

function playTo(state: PlayState, picks: Record<string, string>): PlayState {
  let s = state
  for (let i = 0; i < 200 && !s.finished; i++) {
    const scene = currentScene(adv, s)
    const choices = availableChoices(scene, s.world)
    s = choices.length ? choose(adv, s, picks[s.sceneId] ?? choices[0].id, 0) : proceed(adv, s)
  }
  return s
}

describe('moteur narratif', () => {
  it('démarre sur la scène de départ', () => {
    const s = start(adv, 0)
    expect(s.sceneId).toBe('ouverture-rituel')
    expect(s.world.inventory).toEqual([])
  })

  it('termine l’aventure avec les 3 morceaux de lettre, quel que soit le chemin', () => {
    for (const picks of [{}, { 'foret-lapin': 'continuer', depart: 'rennes', 'lac-choix': 'blocs', 'village-choix': 'porter', 'pere-noel': 'mimer' }] as Record<string, string>[]) {
      const s = playTo(start(adv, 0), picks)
      expect(s.finished).toBe(true)
      expect(s.sceneId).toBe('fin')
      expect(s.world.inventory).toEqual(expect.arrayContaining(['morceau-1', 'morceau-2', 'morceau-3', 'grelot']))
    }
  })

  it('le lapin aidé revient plus tard (conséquence différée)', () => {
    const aide = playTo(start(adv, 0), { 'foret-lapin': 'aider' })
    expect(aide.world.inventory).toContain('flocon')
    expect(aide.history.some((h) => h.sceneId === 'colline-flocon')).toBe(true)

    const pasAide = playTo(start(adv, 0), { 'foret-lapin': 'continuer' })
    expect(pasAide.world.inventory).not.toContain('flocon')
    expect(pasAide.history.some((h) => h.sceneId === 'colline-chaine')).toBe(true)
  })

  it('affiche les blocs conditionnels selon l’inventaire', () => {
    const scene = adv.scenes['colline']
    const avec = visibleBlocks(scene, { flags: {}, counters: {}, inventory: ['flocon'] })
    const sans = visibleBlocks(scene, { flags: {}, counters: {}, inventory: [] })
    expect(avec.some((b) => b.kind === 'dialogue' && b.speaker === 'Flocon')).toBe(true)
    expect(sans.some((b) => b.kind === 'dialogue' && b.speaker === 'Flocon')).toBe(false)
  })

  it('revenir en arrière restaure l’inventaire et les décisions', () => {
    let s = start(adv, 0)
    s = playTo(s, {})
    expect(canGoBack(s)).toBe(true)
    // revenir jusqu'à la décision du lapin
    while (s.sceneId !== 'foret-lapin') s = back(s)
    expect(s.world.inventory).not.toContain('flocon')
    expect(s.decisions.map((d) => d.choiceId)).toEqual(['traineau'])
    s = choose(adv, s, 'continuer', 0)
    expect(s.decisions.map((d) => d.choiceId)).toEqual(['traineau', 'continuer'])
  })

  it('refuse un choix indisponible et un « continuer » sur une décision', () => {
    const s = playTo(start(adv, 0), {})
    expect(() => choose(adv, s, 'inexistant')).toThrow()
    let d = start(adv, 0)
    while (d.sceneId !== 'depart') d = proceed(adv, d)
    expect(() => proceed(adv, d)).toThrow()
  })

  it('remplace une activité par une alternative compatible uniquement', () => {
    let s = start(adv, 0)
    s = replaceActivity(adv, s, 'foret-tempete', 'flocons-en-douceur')
    expect(activityIdFor(s, 'foret-tempete', adv.scenes['foret-tempete'])).toBe('flocons-en-douceur')
    expect(() => replaceActivity(adv, s, 'foret-tempete', 'bal-du-grelot')).toThrow()
    s = replaceActivity(adv, s, 'foret-tempete', 'tempete-de-neige')
    expect(s.activityOverrides).toEqual({})
  })

  it('compte le temps hors pauses', () => {
    let s = start(adv, 1000)
    s = pause(s, 61_000)
    expect(elapsedMs(s, 999_999)).toBe(60_000)
    s = resume(s, 100_000)
    expect(elapsedMs(s, 130_000)).toBe(90_000)
  })

  it('sauvegarde et restaure une partie à l’identique', () => {
    const s = playTo(start(adv, 0), { 'foret-lapin': 'aider' })
    const r = restore(serialize(s))
    expect(r).toEqual(s)
    expect(restore('{"pas":"une partie"}')).toBeNull()
    expect(restore('pas du json')).toBeNull()
  })
})

describe('durées', () => {
  it('tous les chemins durent entre 1h30 et 2h', () => {
    const span = remainingSpan(adv, adv.start)
    expect(span.min).toBeGreaterThanOrEqual(90)
    expect(span.max).toBeLessThanOrEqual(120)
  })

  it('liste les chapitres dans l’ordre', () => {
    expect(chapters(adv)[0]).toBe('Ouverture')
    expect(chapters(adv).at(-1)).toBe('Le voyage du retour')
  })
})
