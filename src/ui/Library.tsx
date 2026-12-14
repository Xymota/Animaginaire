import { useMemo, useState } from 'react'
import { adventures, catalog } from '../content'
import type { Adventure } from '../schema/adventure'
import { loadFavorites, loadGame, saveFavorites } from '../storage/storage'
import { LOCATION_LABEL, DYNAMISM_LABEL, minutesLabel } from './format'
import { Logo } from './Logo'
import { href } from './router'

const DURATIONS = [
  { id: 'court', label: '≤ 45 min', test: (m: number) => m <= 45 },
  { id: 'heure', label: '≈ 1h', test: (m: number) => m > 45 && m < 80 },
  { id: 'long', label: '1h30 et +', test: (m: number) => m >= 80 },
]

function normalize(s: string) {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

function matches(a: Adventure, q: string) {
  if (!q) return true
  const hay = normalize([a.title, a.tagline, a.summary, ...a.themes, ...Object.values(a.activities).map((x) => x.name)].join(' '))
  return normalize(q).split(/\s+/).every((w) => hay.includes(w))
}

export function Library() {
  const [query, setQuery] = useState('')
  const [age, setAge] = useState<string | null>(null)
  const [duration, setDuration] = useState<string | null>(null)
  const [theme, setTheme] = useState<string | null>(null)
  const [onlyFav, setOnlyFav] = useState(false)
  const [noPrep, setNoPrep] = useState(false)
  const [favorites, setFavorites] = useState(loadFavorites)

  const ages = useMemo(() => [...new Set(adventures.flatMap((a) => a.ages))].sort(), [])
  const themes = useMemo(() => [...new Set(adventures.flatMap((a) => a.themes))].sort(), [])
  const invalid = catalog.filter((c) => !c.adventure)

  const list = adventures.filter(
    (a) =>
      matches(a, query) &&
      (!age || a.ages.includes(age)) &&
      (!theme || a.themes.includes(theme)) &&
      (!duration || DURATIONS.find((d) => d.id === duration)!.test(a.durationMinutes)) &&
      (!onlyFav || favorites.includes(a.id)) &&
      (!noPrep || a.prepMinutes === 0),
  )

  const toggleFav = (id: string) => {
    const next = favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id]
    setFavorites(next)
    saveFavorites(next)
  }

  return (
    <div className="page">
      <header className="hero">
        <Logo size={40} />
        <p className="slogan">Quand l'imagination devient animation.</p>
      </header>

      <div className="filters">
        <input
          className="search"
          type="search"
          placeholder="Rechercher une aventure, un thème, une activité…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Rechercher"
        />
        <div className="chips" role="group" aria-label="Âge">
          {ages.map((a) => (
            <button key={a} className="chip" aria-pressed={age === a} onClick={() => setAge(age === a ? null : a)}>
              {a} ans
            </button>
          ))}
          {DURATIONS.map((d) => (
            <button key={d.id} className="chip" aria-pressed={duration === d.id} onClick={() => setDuration(duration === d.id ? null : d.id)}>
              {d.label}
            </button>
          ))}
          <button className="chip" aria-pressed={noPrep} onClick={() => setNoPrep(!noPrep)}>
            Sans préparation
          </button>
          <button className="chip" aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>
            ♥ Favoris
          </button>
        </div>
        {themes.length > 1 && (
          <div className="chips" role="group" aria-label="Thème">
            {themes.map((t) => (
              <button key={t} className="chip chip-soft" aria-pressed={theme === t} onClick={() => setTheme(theme === t ? null : t)}>
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      <ul className="cards">
        {list.map((a) => {
          const saved = loadGame(a.id)
          const fav = favorites.includes(a.id)
          return (
            <li key={a.id} className="card" style={{ ['--card' as string]: a.color ?? 'var(--accent)' }}>
              <a className="card-link" href={href({ name: 'prep', id: a.id })}>
                <div className="card-cover">
                  <span className="card-icon" aria-hidden="true">{a.icon ?? '✦'}</span>
                  {saved && !saved.finished && <span className="badge-live">En cours</span>}
                </div>
                <div className="card-body">
                  <h2>{a.title}</h2>
                  {a.tagline && <p className="tagline">{a.tagline}</p>}
                  <p className="summary">{a.summary}</p>
                  <ul className="meta">
                    <li>{a.ages.join(', ')} ans</li>
                    <li>{minutesLabel(a.durationMinutes)}</li>
                    <li>
                      {a.participants.min}-{a.participants.max} enfants
                    </li>
                    <li>{LOCATION_LABEL[a.location]}</li>
                    <li>{DYNAMISM_LABEL[a.dynamism]}</li>
                    {a.prepMinutes === 0 && <li>Sans préparation</li>}
                  </ul>
                </div>
              </a>
              <button className="fav" aria-pressed={fav} aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} onClick={() => toggleFav(a.id)}>
                {fav ? '♥' : '♡'}
              </button>
            </li>
          )
        })}
      </ul>
      {list.length === 0 && <p className="empty">Aucune aventure ne correspond à ces critères.</p>}

      {invalid.length > 0 && (
        <details className="invalid">
          <summary>{invalid.length} fichier(s) d'aventure invalide(s)</summary>
          {invalid.map((c) => (
            <div key={c.file}>
              <strong>{c.file}</strong>
              <ul>
                {c.issues.filter((i) => i.severity === 'error').map((i, k) => (
                  <li key={k}>{i.message}</li>
                ))}
              </ul>
            </div>
          ))}
        </details>
      )}
      <footer className="foot">Animaginaire · un outil pour les animateurs · fonctionne hors connexion</footer>
    </div>
  )
}
