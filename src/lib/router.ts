import { useSyncExternalStore } from 'react'

// Hash routing keeps the app working from any static folder with no server rewrites.
export interface Route { path: string; parts: string[]; query: URLSearchParams }
function parse(): Route {
  const raw = window.location.hash.replace(/^#/, '') || '/overview'
  const [p, q = ''] = raw.split('?')
  const path = p.startsWith('/') ? p : '/' + p
  return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(q) }
}
let current = parse()
const subs = new Set<() => void>()
window.addEventListener('hashchange', () => { current = parse(); subs.forEach(f => f()) })
export function useRoute() { return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb) }, () => current) }
export function navigate(to: string, opts: { replace?: boolean } = {}) {
  const h = '#' + (to.startsWith('/') ? to : '/' + to)
  if (opts.replace) history.replaceState(null, '', h); else if (window.location.hash !== h) history.pushState(null, '', h)
  current = parse(); subs.forEach(f => f())
}
export function setQuery(patch: Record<string, string | undefined | null>, replace = true) {
  const r = parse(); const q = new URLSearchParams(r.query)
  for (const [k, v] of Object.entries(patch)) if (v === undefined || v === null || v === '') q.delete(k); else q.set(k, v)
  const s = q.toString()
  navigate(r.path + (s ? '?' + s : ''), { replace })
}
export const href = (to: string) => '#' + (to.startsWith('/') ? to : '/' + to)
