import { useEffect, useState } from 'react'

/** Routage par ancre (#/…) : compatible GitHub Pages sans configuration serveur. */
export type Route =
  | { name: 'library' }
  | { name: 'prep'; id: string }
  | { name: 'play'; id: string }

export function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent)
  if (parts[0] === 'aventure' && parts[1]) return { name: 'prep', id: parts[1] }
  if (parts[0] === 'jouer' && parts[1]) return { name: 'play', id: parts[1] }
  return { name: 'library' }
}

export function href(r: Route): string {
  if (r.name === 'prep') return `#/aventure/${encodeURIComponent(r.id)}`
  if (r.name === 'play') return `#/jouer/${encodeURIComponent(r.id)}`
  return '#/'
}

export function go(r: Route) {
  location.hash = href(r)
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parse(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}
