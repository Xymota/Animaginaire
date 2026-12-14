/**
 * Catalogue des aventures : chaque fichier JSON de ./adventures est chargé automatiquement.
 * Ajouter une aventure = déposer un fichier JSON valide dans ce dossier. Aucun code à modifier.
 */
import { validate, type Issue } from '../validator/validate'
import type { Adventure } from '../schema/adventure'

const files = import.meta.glob('./adventures/*.json', { eager: true, import: 'default' })

export interface CatalogEntry {
  file: string
  adventure?: Adventure
  issues: Issue[]
}

export const catalog: CatalogEntry[] = Object.entries(files).map(([file, data]) => {
  const r = validate(data)
  return { file, adventure: r.ok ? r.adventure : undefined, issues: r.issues }
})

export const adventures: Adventure[] = catalog.flatMap((e) => (e.adventure ? [e.adventure] : []))

export function getAdventure(id: string): Adventure | undefined {
  return adventures.find((a) => a.id === id)
}
