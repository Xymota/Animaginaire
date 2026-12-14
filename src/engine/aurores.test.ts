import { describe, expect, it } from 'vitest'
import { adventure as schema } from '../schema/adventure'
import data from '../content/adventures/aurores-perdues.json'
import { availableChoices, choose, currentScene, proceed, start, visibleBlocks, type PlayState } from './engine'

const adv = schema.parse(data)
function playTo(picks: Record<string, string>): PlayState {
  let s = start(adv, 0)
  for (let i = 0; i < 200 && !s.finished; i++) {
    const c = availableChoices(currentScene(adv, s), s.world)
    s = c.length ? choose(adv, s, picks[s.sceneId] ?? c[0].id, 0) : proceed(adv, s)
  }
  return s
}

describe('Bubulix et les aurores perdues', () => {
  it('la règle votée au conseil choisit la fin', () => {
    expect(playTo({ vote: 'proprete' }).sceneId).toBe('fin-montagne')
    expect(playTo({ vote: 'parole' }).sceneId).toBe('fin-conseil')
    expect(playTo({ vote: 'fete' }).sceneId).toBe('fin-fete')
  })

  it('accuser Sven trop vite change ses paroles au conseil', () => {
    let s = start(adv, 0)
    while (s.sceneId !== 'village-dispute') s = proceed(adv, s)
    s = choose(adv, s, 'accuser', 0)
    while (s.sceneId !== 'conseil') {
      const c = availableChoices(currentScene(adv, s), s.world)
      s = c.length ? choose(adv, s, c[0].id, 0) : proceed(adv, s)
    }
    const texts = visibleBlocks(currentScene(adv, s), s.world).map((b) => b.text)
    expect(texts.some((t) => t.includes('cette fois, on écoute tout le monde'))).toBe(true)
  })

  it('la chouette libérée raconte le secret de Grimolf au refuge', () => {
    const avec = playTo({ 'nuit-hulotte': 'aider' })
    const sans = playTo({ 'nuit-hulotte': 'continuer' })
    expect(avec.world.inventory).toContain('hulotte')
    expect(sans.world.inventory).not.toContain('hulotte')
  })
})
