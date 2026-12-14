import type { PrepItem } from '../schema/adventure'

export const DYNAMISM_LABEL: Record<string, string> = { calme: 'Calme', modere: 'Modéré', dynamique: 'Dynamique' }
export const LOCATION_LABEL: Record<string, string> = { interieur: 'Intérieur', exterieur: 'Extérieur', 'les-deux': 'Intérieur ou extérieur' }
export const KIND_LABEL: Record<string, string> = {
  motricite: 'Motricité', danse: 'Danse', chant: 'Chant', mime: 'Mime', dessin: 'Dessin', relaxation: 'Relaxation',
  cooperation: 'Coopération', memoire: 'Mémoire', adresse: 'Adresse', theatre: 'Théâtre', enigme: 'Énigme',
  observation: 'Observation', expression: 'Expression', musique: 'Musique', sport: 'Jeu sportif', construction: 'Construction', recherche: "Recherche d'objets",
}
export const ITEM_KIND_LABEL: Record<string, string> = { objet: 'Objet', pouvoir: 'Pouvoir', compagnon: 'Compagnon', evenement: 'Événement', personnage: 'Personnage' }

export function minutesLabel(min: number): string {
  const m = Math.round(min)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h}h${String(r).padStart(2, '0')}` : `${h}h`
}

export function clock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function prepText(i: PrepItem): { text: string; spoiler: boolean } {
  return typeof i === 'string' ? { text: i, spoiler: false } : { text: i.text, spoiler: i.spoiler ?? false }
}
