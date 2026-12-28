import { useState } from 'react'
import type { Adventure, PrepItem } from '../schema/adventure'
import { deleteGame, loadGame } from '../storage/storage'
import { remainingSpan } from '../engine/graph'
import { DYNAMISM_LABEL, KIND_LABEL, LOCATION_LABEL, minutesLabel, prepText } from './format'
import { go, href } from './router'

function Spoiler({ text, reveal }: { text: string; reveal: boolean }) {
  const [shown, setShown] = useState(false)
  if (reveal || shown) return <>{text}</>
  return (
    <button className="spoiler" onClick={() => setShown(true)}>
      Surprise masquée · toucher pour révéler
    </button>
  )
}

function PrepList({ title, items, reveal }: { title: string; items: PrepItem[]; reveal: boolean }) {
  if (!items.length) return null
  return (
    <section className="prep-section">
      <h3>{title}</h3>
      <ul>
        {items.map((raw, i) => {
          const it = prepText(raw)
          return <li key={i}>{it.spoiler ? <Spoiler text={it.text} reveal={reveal} /> : it.text}</li>
        })}
      </ul>
    </section>
  )
}

export function Prep({ adv }: { adv: Adventure }) {
  const [reveal, setReveal] = useState(false)
  const [saved, setSaved] = useState(() => loadGame(adv.id))
  const span = remainingSpan(adv, adv.start)
  const p = adv.preparation
  const inProgress = saved && !saved.finished
  const activities = Object.values(adv.activities)

  const restart = () => {
    if (!confirm('Recommencer depuis le début ? La partie en cours sera effacée.')) return
    deleteGame(adv.id)
    setSaved(null)
    go({ name: 'play', id: adv.id })
  }

  return (
    <div className="page prep" style={{ ['--card' as string]: adv.color ?? 'var(--accent)' }}>
      <nav className="topnav">
        <a href={href({ name: 'library' })}>← Bibliothèque</a>
        <button className="link" onClick={() => window.print()}>Imprimer</button>
      </nav>

      <header className="prep-head">
        <span className="prep-icon" aria-hidden="true">{adv.icon ?? '✦'}</span>
        <h1>{adv.title}</h1>
        {adv.tagline && <p className="tagline">{adv.tagline}</p>}
        <ul className="meta">
          <li>{adv.ages.join(', ')} ans</li>
          <li>{minutesLabel(adv.durationMinutes)} (chemins : {minutesLabel(span.min)} à {minutesLabel(span.max)})</li>
          <li>{adv.participants.min}-{adv.participants.max} enfants</li>
          <li>{LOCATION_LABEL[adv.location]}</li>
          <li>{DYNAMISM_LABEL[adv.dynamism]}</li>
          <li>Difficulté : {adv.difficulty}</li>
          <li>{adv.prepMinutes === 0 ? 'Aucune préparation' : `Préparation : ${minutesLabel(adv.prepMinutes)}`}</li>
        </ul>
      </header>

      <div className="actions">
        {inProgress ? (
          <>
            <a className="btn btn-primary" href={href({ name: 'play', id: adv.id })}>
              Reprendre l'aventure
            </a>
            <button className="btn" onClick={restart}>Recommencer</button>
          </>
        ) : (
          <a className="btn btn-primary" href={href({ name: 'play', id: adv.id })} onClick={() => deleteGame(adv.id)}>
            Lancer l'aventure
          </a>
        )}
      </div>

      <label className="toggle">
        <input type="checkbox" checked={reveal} onChange={(e) => setReveal(e.target.checked)} />
        Afficher les surprises
      </label>

      <section className="prep-section">
        <h3>Contexte</h3>
        <p>{p.context}</p>
      </section>

      {p.outline.length > 0 && (
        <section className="prep-section">
          <h3>Déroulé</h3>
          <ol className="outline">
            {p.outline.map((o, i) => (
              <li key={i}>
                <span>{o.spoiler ? <Spoiler text={o.step} reveal={reveal} /> : o.step}</span>
                <span className="mins">{minutesLabel(o.minutes)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="prep-section">
        <h3>Matériel</h3>
        <ul>
          {adv.materials.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </section>
      {adv.printables.length > 0 && (
        <section className="prep-section">
          <h3>À imprimer (facultatif)</h3>
          <ul>
            {adv.printables.map((f) => (
              <li key={f.file}>
                <a href={`./${f.file}`} download>
                  {f.label} (PDF)
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <PrepList title="Aménagement de l'espace" items={p.setup} reveal={reveal} />
      <PrepList title="Sécurité" items={p.safety} reveal={reveal} />
      <PrepList title="Conseils selon l'âge" items={p.ageTips} reveal={reveal} />
      <PrepList title="Selon le nombre d'enfants" items={p.groupSize} reveal={reveal} />
      <PrepList title="Si du matériel manque" items={p.missingMaterial} reveal={reveal} />
      <PrepList title="À savoir" items={p.notes} reveal={reveal} />

      {adv.objectives.length > 0 && (
        <section className="prep-section">
          <h3>Objectifs pédagogiques</h3>
          <ul>
            {adv.objectives.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="prep-section">
        <h3>Activités possibles ({activities.length})</h3>
        <ul className="act-list">
          {activities.map((a, i) => (
            <li key={i}>
              <span className="badge">{KIND_LABEL[a.kind] ?? a.kind}</span> {a.name}{' '}
              <span className="mins">
                {adv.ages.length > 1 && `${a.ages.join(', ')} ans · `}
                {a.duration.recommended} min
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
