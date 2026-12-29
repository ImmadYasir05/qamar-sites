// Local demonstration store.
// This is NOT a production backend: it keeps fictional data in the browser's localStorage so changes survive
// page navigation and reloads, and can be reset at any time. Every read and write goes through the service
// layer in src/services, which is the seam where a secured API (see docs/API.md) would be plugged in.
import { useMemo, useSyncExternalStore } from 'react'
import type { DB } from './types'
import { createSeed, DEMO_VERSION } from './seed'

const KEY = 'sahra-command:demo-db'
let db: DB
let version = 0
const subs = new Set<() => void>()

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DB
      if (parsed?.settings?.demoVersion === DEMO_VERSION) return parsed
    }
  } catch { /* ignore corrupt state and reseed */ }
  const fresh = createSeed()
  persist(fresh)
  return fresh
}
let saveTimer: ReturnType<typeof setTimeout> | undefined
function persist(d: DB) {
  try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* quota: keep in memory */ }
}
function schedulePersist() { clearTimeout(saveTimer); saveTimer = setTimeout(() => persist(db), 120) }

export function initDB() { if (!db) db = typeof localStorage === 'undefined' ? createSeed() : load(); return db }
export const getDB = () => db ?? initDB()

/** Apply a change. The recipe mutates a draft; subscribers re-render after the commit. */
export function mutate(recipe: (draft: DB) => void) {
  const draft = getDB()
  recipe(draft)
  // collections are mutated in place; bump version so selectors re-run
  version++
  schedulePersist()
  subs.forEach(f => f())
}
export function replaceDB(next: DB) { db = next; version++; persist(db); subs.forEach(f => f()) }
export function resetDemo() { replaceDB(createSeed()) }
export function subscribe(cb: () => void) { subs.add(cb); return () => { subs.delete(cb) } }
export const getVersion = () => version

/** Select from the store. Recomputes when the store changes or when a dependency changes. */
export function useDB<T>(selector: (d: DB) => T, deps: unknown[] = []): T {
  const v = useVersion()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => selector(getDB()), [v, ...deps])
}
export const useVersion = () => useSyncExternalStore(subscribe, () => version)

// Test helper: start from an in-memory seed.
export function __setDB(d: DB) { db = d; version++ }
