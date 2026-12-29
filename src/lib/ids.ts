let counter = 0
/** Short, sortable, collision-safe id with a readable prefix (e.g. "app_lk3x9a2f"). */
export function uid(prefix: string) {
  counter = (counter + 1) % 1296
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 5)}`
}
/** Deterministic PRNG (mulberry32) so the demonstration seed is identical on every reset. */
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  return {
    next,
    int: (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min,
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    chance: (p: number) => next() < p,
    sample: <T,>(arr: readonly T[], n: number): T[] => { const c = [...arr]; const out: T[] = []; while (out.length < n && c.length) out.push(c.splice(Math.floor(next() * c.length), 1)[0]); return out },
  }
}
