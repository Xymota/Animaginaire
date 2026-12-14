/**
 * Sauvegarde locale (localStorage) : parties en cours et favoris.
 * Les données restent sur l'appareil ; rien n'est envoyé sur Internet.
 */
import type { PlayState } from '../engine/engine'

const SAVE_PREFIX = 'animaginaire:partie:'
const FAVORITES_KEY = 'animaginaire:favoris'

export function serialize(state: PlayState): string {
  return JSON.stringify(state)
}

export function restore(raw: string | null): PlayState | null {
  if (!raw) return null
  try {
    const s = JSON.parse(raw)
    if (s?.version !== 1 || typeof s.sceneId !== 'string' || typeof s.adventureId !== 'string' || !Array.isArray(s.history)) return null
    return s as PlayState
  } catch {
    return null
  }
}

function store(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export function loadGame(adventureId: string): PlayState | null {
  return restore(store()?.getItem(SAVE_PREFIX + adventureId) ?? null)
}

export function saveGame(state: PlayState): void {
  store()?.setItem(SAVE_PREFIX + state.adventureId, serialize(state))
}

export function deleteGame(adventureId: string): void {
  store()?.removeItem(SAVE_PREFIX + adventureId)
}

export function loadFavorites(): string[] {
  try {
    const v = JSON.parse(store()?.getItem(FAVORITES_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function saveFavorites(ids: string[]): void {
  store()?.setItem(FAVORITES_KEY, JSON.stringify(ids))
}
