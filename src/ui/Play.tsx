import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Activity, Adventure, Block } from '../schema/adventure'
import {
  activityIdFor, availableChoices, back, canGoBack, choose, currentScene, elapsedMs, pause, proceed,
  replaceActivity, resume, start, visibleBlocks, type PlayState,
} from '../engine/engine'
import { remainingSpan } from '../engine/graph'
import { deleteGame, loadGame, saveGame } from '../storage/storage'
import { DYNAMISM_LABEL, ITEM_KIND_LABEL, KIND_LABEL, clock, minutesLabel } from './format'
import { useNow, useWakeLock, type Settings } from './hooks'
import { go, href } from './router'

function BlockView({ b }: { b: Block }) {
  if (b.kind === 'read') return <p className="read">{b.text}</p>
  if (b.kind === 'dialogue')
    return (
      <div className="dialogue">
        <span className="speaker">{b.speaker}</span>
        <p className="read">« {b.text} »</p>
      </div>
    )
  return (
    <p className="note">
      <span className="note-tag">Animateur</span>
      {b.text}
    </p>
  )
}

/** Chronomètre facultatif d'activité : durée cible réglable, alerte en fin. */
function Timer({ activity }: { activity: Activity }) {
  const [target, setTarget] = useState(activity.duration.recommended)
  const [acc, setAcc] = useState(0)
  const [since, setSince] = useState<number | null>(null)
  const now = useNow(500)
  const elapsed = acc + (since ? now - since : 0)
  const total = target * 60_000
  const left = total - elapsed
  const done = left <= 0
  const notified = useRef(false)

  useEffect(() => {
    if (done && since && !notified.current) {
      notified.current = true
      navigator.vibrate?.([300, 150, 300])
    }
    if (!done) notified.current = false
  }, [done, since])

  const toggle = () => {
    if (since) {
      setAcc(acc + Date.now() - since)
      setSince(null)
    } else setSince(Date.now())
  }
  const reset = () => {
    setAcc(0)
    setSince(null)
  }
  const ratio = Math.min(1, elapsed / total)

  return (
    <div className={`timer ${done ? 'timer-done' : ''}`}>
      <div className="timer-bar">
        <span style={{ width: `${ratio * 100}%` }} />
      </div>
      <div className="timer-row">
        <button className="btn-round" onClick={() => setTarget(Math.max(1, target - 1))} aria-label="Raccourcir d'une minute">
          −1
        </button>
        <button className="timer-main" onClick={toggle}>
          <span className="timer-clock">{done ? `+${clock(-left)}` : clock(left)}</span>
          <span className="timer-label">{since ? 'Pause' : elapsed > 0 ? 'Reprendre' : `Lancer ${target} min`}</span>
        </button>
        <button className="btn-round" onClick={() => setTarget(target + 1)} aria-label="Prolonger d'une minute">
          +1
        </button>
      </div>
      <div className="timer-foot">
        <span>
          Conseillé {activity.duration.recommended} min · de {activity.duration.min} à {activity.duration.max} min
        </span>
        {elapsed > 0 && (
          <button className="link" onClick={reset}>
            Remettre à zéro
          </button>
        )}
      </div>
      {target > activity.duration.max && <p className="hint">Au-delà de la durée maximale conseillée.</p>}
      {target < activity.duration.min && <p className="hint">En dessous de la durée minimale conseillée.</p>}
    </div>
  )
}

function ActivityCard({
  adv, activityId, alternatives, onReplace,
}: { adv: Adventure; activityId: string; alternatives: string[]; onReplace: (id: string) => void }) {
  const a = adv.activities[activityId]
  const [showAlt, setShowAlt] = useState(false)
  if (!a) return null
  const variants = Object.entries(a.variants).filter(([, v]) => v) as [string, string][]
  const variantLabel: Record<string, string> = { simple: 'Plus simple', noMaterial: 'Sans matériel', calmer: 'Plus calme', moreDynamic: 'Plus dynamique' }
  return (
    <section className="activity">
      <header className="activity-head">
        <span className="badge">{KIND_LABEL[a.kind] ?? a.kind}</span>
        <span className="badge badge-soft">{DYNAMISM_LABEL[a.dynamism]}</span>
        <h3>{a.name}</h3>
        <p className="activity-summary">{a.summary}</p>
      </header>
      <Timer key={activityId} activity={a} />
      <ol className="instructions">
        {a.instructions.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ol>
      {a.materials.length > 0 && (
        <p className="small">
          <strong>Matériel :</strong> {a.materials.join(' · ')}
        </p>
      )}
      {a.safety.length > 0 && (
        <p className="small safety">
          <strong>Sécurité :</strong> {a.safety.join(' ')}
        </p>
      )}
      {variants.length > 0 && (
        <details className="variants">
          <summary>Variantes</summary>
          <ul>
            {variants.map(([k, v]) => (
              <li key={k}>
                <strong>{variantLabel[k] ?? k} :</strong> {v}
              </li>
            ))}
          </ul>
        </details>
      )}
      {alternatives.length > 0 && (
        <div className="alt">
          <button className="link" onClick={() => setShowAlt(!showAlt)}>
            ⇄ Remplacer cette activité
          </button>
          {showAlt && (
            <ul>
              {alternatives.map((id) => (
                <li key={id}>
                  <button
                    className="btn btn-small"
                    onClick={() => {
                      onReplace(id)
                      setShowAlt(false)
                    }}
                  >
                    {adv.activities[id]?.name} · {DYNAMISM_LABEL[adv.activities[id]?.dynamism ?? 'calme']}
                    {adv.ages.length > 1 && ` · ${adv.activities[id]?.ages.join(', ')} ans`}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2>{title}</h2>
          <button className="btn-round" onClick={onClose} aria-label="Fermer">
            ✕
          </button>
        </header>
        {children}
      </div>
    </div>
  )
}

export function Play({ adv, settings, setSettings }: { adv: Adventure; settings: Settings; setSettings: (s: Partial<Settings>) => void }) {
  const [state, setState] = useState<PlayState>(() => {
    const saved = loadGame(adv.id)
    if (saved && adv.scenes[saved.sceneId] && !saved.finished) return resume(saved)
    return start(adv)
  })
  const [sheet, setSheet] = useState<null | 'menu' | 'history' | 'bag'>(null)
  const now = useNow(1000)
  const paused = state.runningSince === null
  useWakeLock(!paused)

  useEffect(() => saveGame(state), [state])
  useEffect(() => {
    // En quittant l'onglet, on fige le temps dans la sauvegarde.
    const onHide = () => {
      if (document.visibilityState === 'hidden') saveGame(pause(state))
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [state])

  const scene = currentScene(adv, state)
  const blocks = visibleBlocks(scene, state.world)
  const afterBlocks = visibleBlocks(scene, state.world, 'after')
  const choices = availableChoices(scene, state.world)
  const activityId = activityIdFor(state, state.sceneId, scene)
  const alternatives = scene.activity ? [scene.activity, ...scene.alternatives].filter((id) => id !== activityId) : []

  const span = useMemo(() => remainingSpan(adv, state.sceneId, state.activityOverrides), [adv, state.sceneId, state.activityOverrides])
  const total = useMemo(() => remainingSpan(adv, adv.start, state.activityOverrides), [adv, state.activityOverrides])
  const typical = (s: { min: number; max: number }) => (s.min + s.max) / 2
  const progress = Math.max(0, Math.min(1, 1 - typical(span) / typical(total)))
  const elapsed = elapsedMs(state, now)

  const act = (fn: (s: PlayState) => PlayState) => {
    setState((s) => fn(s))
    window.scrollTo({ top: 0 })
  }

  const materials = [...scene.materials]
  const bag = state.world.inventory.map((id) => ({ id, ...adv.items[id] })).filter((x) => x.name)

  const restart = () => {
    if (!confirm('Recommencer l’aventure depuis le début ?')) return
    deleteGame(adv.id)
    setSheet(null)
    act(() => start(adv))
  }

  return (
    <div className="play" style={{ ['--card' as string]: adv.color ?? 'var(--accent)' }}>
      <header className="play-head">
        <div className="play-top">
          <button className="btn-round" onClick={() => setSheet('menu')} aria-label="Menu">
            ☰
          </button>
          <div className="play-title">
            <span className="play-adv">{adv.title}</span>
            <span className="play-chapter">{scene.chapter}</span>
          </div>
          <button className="btn-round" onClick={() => act((s) => (paused ? resume(s) : pause(s)))} aria-label={paused ? 'Reprendre' : 'Pause'}>
            {paused ? '▶' : '❚❚'}
          </button>
        </div>
        <div className="progress" aria-label={`Progression ${Math.round(progress * 100)} %`}>
          <span style={{ width: `${progress * 100}%` }} />
        </div>
        <div className="play-times">
          <span>⏱ {minutesLabel(elapsed / 60000)} écoulées</span>
          <span>
            {state.finished
              ? 'Terminé'
              : span.min === span.max
                ? `≈ ${minutesLabel(span.max)} restantes`
                : `≈ ${minutesLabel(span.min)} à ${minutesLabel(span.max)} restantes`}
          </span>
        </div>
      </header>

      <main className="play-body">
        {scene.title && <h1 className="scene-title">{scene.title}</h1>}
        {blocks.map((b, i) => (
          <BlockView key={`${state.sceneId}-${i}`} b={b} />
        ))}

        {materials.length > 0 && (
          <p className="note">
            <span className="note-tag">Matériel</span>
            {materials.join(' · ')}
          </p>
        )}

        {activityId && (
          <ActivityCard
            key={`${state.sceneId}-${activityId}`}
            adv={adv}
            activityId={activityId}
            alternatives={alternatives}
            onReplace={(id) => act((s) => replaceActivity(adv, s, s.sceneId, id))}
          />
        )}

        {afterBlocks.map((b, i) => (
          <BlockView key={`${state.sceneId}-after-${i}`} b={b} />
        ))}

        {choices.length > 0 && (
          <section className="choices" aria-label={scene.choicesLabel ?? 'Choix des enfants'}>
            <p className="choices-label">{scene.choicesLabel ?? 'Que décident les enfants ?'}</p>
            {choices.map((c) => (
              <button key={c.id} className="choice" onClick={() => act((s) => choose(adv, s, c.id))}>
                <span className="choice-label">{c.label}</span>
                {c.hint && <span className="choice-hint">{c.hint}</span>}
              </button>
            ))}
          </section>
        )}

        {state.finished && (
          <section className="finale">
            <h2>{scene.ending ?? 'Fin'}</h2>
            <p>Aventure terminée en {minutesLabel(elapsed / 60000)}.</p>
            <button className="btn" onClick={() => setSheet('history')}>
              Voir les décisions prises
            </button>
          </section>
        )}

        {bag.length > 0 && (
          <button className="bag-strip" onClick={() => setSheet('bag')}>
            {bag.map((b) => (
              <span key={b.id} title={b.name}>
                {b.icon ?? '✦'}
              </span>
            ))}
            <span className="bag-label">Trésors et compagnons</span>
          </button>
        )}
      </main>

      <footer className="play-foot">
        <button className="btn btn-ghost" disabled={!canGoBack(state)} onClick={() => act(back)}>
          ← Retour
        </button>
        {state.finished ? (
          <button
            className="btn btn-primary"
            onClick={() => {
              saveGame(pause(state))
              go({ name: 'prep', id: adv.id })
            }}
          >
            Terminer
          </button>
        ) : choices.length === 0 ? (
          <button className="btn btn-primary" onClick={() => act((s) => proceed(adv, s))}>
            {activityId ? 'Terminé →' : 'Continuer →'}
          </button>
        ) : null}
        {activityId && !state.finished && choices.length === 0 && (
          <button className="btn btn-ghost btn-skip" onClick={() => act((s) => proceed(adv, s))}>
            Passer
          </button>
        )}
      </footer>

      {paused && !state.finished && (
        <div className="pause-overlay" onClick={() => act(resume)}>
          <div>
            <p className="pause-title">En pause</p>
            <p>Le temps est arrêté. Toucher pour reprendre.</p>
          </div>
        </div>
      )}

      {sheet === 'menu' && (
        <Sheet title="Menu" onClose={() => setSheet(null)}>
          <div className="menu">
            <button className="btn" onClick={() => setSheet('history')}>
              Historique des décisions
            </button>
            <button className="btn" onClick={() => setSheet('bag')}>
              Trésors et compagnons ({bag.length})
            </button>
            <button className="btn" onClick={() => setSettings({ theme: settings.theme === 'jour' ? 'nuit' : 'jour' })}>
              {settings.theme === 'jour' ? '☾ Mode nuit' : '☀ Mode jour'}
            </button>
            <div className="menu-row">
              <span>Taille du texte</span>
              <button className="btn-round" onClick={() => setSettings({ textScale: Math.max(0.85, +(settings.textScale - 0.1).toFixed(2)) })}>
                A−
              </button>
              <button className="btn-round" onClick={() => setSettings({ textScale: Math.min(1.5, +(settings.textScale + 0.1).toFixed(2)) })}>
                A+
              </button>
            </div>
            <a className="btn" href={href({ name: 'prep', id: adv.id })} onClick={() => saveGame(pause(state))}>
              Fiche de préparation
            </a>
            <button className="btn btn-danger" onClick={restart}>
              Recommencer l'aventure
            </button>
            <a className="btn btn-ghost" href={href({ name: 'library' })} onClick={() => saveGame(pause(state))}>
              Quitter (la partie est sauvegardée)
            </a>
          </div>
        </Sheet>
      )}

      {sheet === 'history' && (
        <Sheet title="Décisions prises" onClose={() => setSheet(null)}>
          {state.decisions.length === 0 ? (
            <p className="small">Aucune décision pour l'instant.</p>
          ) : (
            <ol className="history">
              {state.decisions.map((d, i) => (
                <li key={i}>
                  <span className="small">{d.chapter}</span>
                  <strong>{d.label}</strong>
                </li>
              ))}
            </ol>
          )}
        </Sheet>
      )}

      {sheet === 'bag' && (
        <Sheet title="Trésors et compagnons" onClose={() => setSheet(null)}>
          {bag.length === 0 ? (
            <p className="small">Rien pour l'instant.</p>
          ) : (
            <ul className="bag">
              {bag.map((b) => (
                <li key={b.id}>
                  <span className="bag-icon">{b.icon ?? '✦'}</span>
                  <div>
                    <strong>{b.name}</strong>
                    <span className="small"> · {ITEM_KIND_LABEL[b.kind]}</span>
                    {b.description && <p className="small">{b.description}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}
    </div>
  )
}
