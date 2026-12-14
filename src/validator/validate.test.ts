import { describe, expect, it } from 'vitest'
import { validate } from './validate'
import data from '../content/adventures/lettre-envolee-bubulix.json'

const clone = () => structuredClone(data) as any
const codes = (d: unknown) => validate(d).issues.map((i) => i.code)

describe('validateur', () => {
  it('accepte l’aventure de référence sans erreur ni alerte', () => {
    const r = validate(data)
    expect(r.issues).toEqual([])
    expect(r.ok).toBe(true)
  })

  it('rejette un JSON qui ne respecte pas le schéma', () => {
    const d = clone(); delete d.title
    expect(validate(d).ok).toBe(false)
    expect(codes(d)).toContain('schema')
  })

  it('détecte un lien vers une scène inexistante', () => {
    const d = clone(); d.scenes['bal'].next = 'nulle-part'
    expect(codes(d)).toContain('dangling-link')
  })

  it('détecte une scène inaccessible', () => {
    const d = clone(); d.scenes['orpheline'] = { type: 'narration', chapter: 'X', next: 'fin' }
    expect(codes(d)).toContain('unreachable')
  })

  it('détecte une aventure sans conclusion', () => {
    const d = clone(); d.scenes['fin'].type = 'narration'; d.scenes['fin'].next = 'ouverture-rituel'
    const c = codes(d)
    expect(c).toContain('no-ending')
    expect(c).toContain('loop')
  })

  it('accepte une boucle marquée volontaire', () => {
    const d = clone()
    d.scenes['bal'].next = undefined
    d.scenes['bal'].type = 'decision'
    d.scenes['bal'].choices = [{ id: 'encore', label: 'Encore', to: 'bal' }, { id: 'fini', label: 'Fini', to: 'retour' }]
    d.scenes['bal'].intentionalLoop = true
    expect(codes(d)).not.toContain('loop')
  })

  it('détecte un objet inexistant et une condition impossible', () => {
    const d = clone(); d.scenes['colline'].branches[0].when = { has: 'licorne' }
    expect(codes(d)).toContain('unknown-item')
    const e = clone(); e.items['clef'] = { name: 'Clef', kind: 'objet' }; e.scenes['colline'].branches[0].when = { has: 'clef' }
    expect(codes(e)).toContain('impossible-condition')
  })

  it('détecte une activité inconnue et une incompatibilité d’âge', () => {
    const d = clone(); d.scenes['bal'].activity = 'inconnue'
    expect(codes(d)).toContain('unknown-activity')
    const e = clone(); e.activities['bal-du-grelot'].ages = ['9-12']
    expect(codes(e)).toContain('age-mismatch')
  })

  it('détecte un écart de durée excessif entre chemins', () => {
    const d = clone(); d.activities['marche-des-pingouins'].duration = { min: 40, recommended: 60, max: 70 }
    expect(codes(d)).toContain('duration-spread')
  })

  it('détecte une décision sans choix et une impasse', () => {
    const d = clone(); d.scenes['depart'].choices = [d.scenes['depart'].choices[0]]
    expect(codes(d)).toContain('decision-without-choices')
    const e = clone(); delete e.scenes['bal'].next
    expect(codes(e)).toContain('dead-end')
  })
})

describe('catalogue', () => {
  const files = import.meta.glob('../content/adventures/*.json', { eager: true, import: 'default' })
  for (const [file, d] of Object.entries(files)) {
    it(`${file} : valide, sans alerte, et clé en main`, () => {
      const r = validate(d)
      expect(r.issues).toEqual([])
      expect(r.adventure?.prepMinutes).toBe(0)
    })
  }
})
