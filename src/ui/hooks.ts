import { useEffect, useState } from 'react'

/** Garde l'écran allumé pendant une séance (API Wake Lock, si disponible). */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let cancelled = false
    const request = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen')
        if (cancelled) await lock?.release()
      } catch {
        /* refusé : on continue sans */
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request()
    }
    void request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      void lock?.release().catch(() => {})
    }
  }, [active])
}

/** Re-rendu périodique (horloges). */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

const SETTINGS_KEY = 'animaginaire:reglages'
export interface Settings {
  theme: 'jour' | 'nuit'
  textScale: number
}
const DEFAULT_SETTINGS: Settings = { theme: 'jour', textScale: 1 }

function readSettings(): Settings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export function useSettings(): [Settings, (s: Partial<Settings>) => void] {
  const [settings, setSettings] = useState(readSettings)
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    document.documentElement.style.setProperty('--text-scale', String(settings.textScale))
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
    } catch {
      /* stockage indisponible */
    }
  }, [settings])
  return [settings, (s) => setSettings((prev) => ({ ...prev, ...s }))]
}
