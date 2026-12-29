// Smoke test: server-renders Overview, Analytics (every report) and each division workspace against the seed.
import { describe, it, expect, vi, beforeAll } from 'vitest'
const store: Record<string, string> = {}
const mem = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v }, removeItem: (k: string) => { delete store[k] } }
;(globalThis as any).window = { location: { hash: '' }, addEventListener() {}, removeEventListener() {}, innerWidth: 1200, innerHeight: 800 }
;(globalThis as any).localStorage = mem
;(globalThis as any).sessionStorage = mem
;(globalThis as any).document = { title: '' }
vi.mock('@/data/db', async (orig) => {
  const m: any = await orig()
  return { ...m, useDB: (sel: any) => sel(m.getDB()), useVersion: () => 0 }
})
describe('smoke render', () => {
  let render: (el: any) => string, React: any, pages: any
  beforeAll(async () => {
    const { createSeed } = await import('@/data/seed'); const db = await import('@/data/db'); db.__setDB(createSeed())
    render = (await import('react-dom/server')).renderToString; React = await import('react')
    pages = { ov: (await import('./Overview')).default, an: (await import('@/pages/analytics/Analytics')).default, dw: (await import('@/pages/divisions/DivisionWorkspace')).default }
  })
  const q = (s: string) => new URLSearchParams(s)
  for (const period of ['', 'period=today', 'period=week', 'period=year', 'period=custom&from=2026-01-01&to=2026-12-29'])
    it('overview ' + period, () => { const h = render(React.createElement(pages.ov, { params: [], query: q(period) })); expect(h).toContain('Needs you') })
  for (const r of ['overview', 'revenue', 'registrations', 'applications', 'occupancy', 'training', 'classes', 'football', 'orders', 'community', 'marketing', 'tasks'])
    for (const per of ['', 'period=year&compare=1'])
      it(`analytics ${r} ${per}`, () => { const h = render(React.createElement(pages.an, { params: [], query: q(`report=${r}&${per}`) })); expect(h.length).toBeGreaterThan(500) })
  for (const sc of ['soul', 'strength', 'strikers', 'academy'])
    it('scoped ' + sc, async () => {
      store['sc:scope'] = sc
      const { DivisionProvider } = await import('@/shell/division')
      for (const pg of [pages.ov, pages.an]) for (const r of ['', 'report=revenue', 'report=applications', 'report=tasks', 'report=marketing']) render(React.createElement(DivisionProvider, null, React.createElement(pg, { params: [], query: q(r) })))
      delete store['sc:scope']
    })
  for (const id of ['soul', 'strength', 'strikers', 'academy', 'nope'])
    it('division ' + id, () => { const h = render(React.createElement(pages.dw, { params: [id], query: q('') })); expect(h.length).toBeGreaterThan(200) })
})
