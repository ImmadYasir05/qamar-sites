import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
export interface PageProps { params: string[]; query: URLSearchParams }
type L = LazyExoticComponent<ComponentType<PageProps>>
const LOADERS: (() => Promise<unknown>)[] = []
const p = (f: () => Promise<{ default: ComponentType<PageProps> }>): L => { LOADERS.push(f); return lazy(f) }
let preloaded = false
/** Fetches every page chunk in the background once the first page is up, so later navigation is instant. */
export function preloadPages() {
  if (preloaded) return
  preloaded = true
  const run = () => { LOADERS.reduce((chain, f) => chain.then(() => f().catch(() => undefined)), Promise.resolve() as Promise<unknown>) }
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }
  if (w.requestIdleCallback) w.requestIdleCallback(run, { timeout: 3000 }); else setTimeout(run, 1500)
}
export const PAGES = {
  overview: p(() => import('@/pages/overview/Overview')),
  analytics: p(() => import('@/pages/analytics/Analytics')),
  division: p(() => import('@/pages/divisions/DivisionWorkspace')),
  community: p(() => import('@/pages/community/Community')),
  contact: p(() => import('@/pages/community/ContactProfile')),
  inbox: p(() => import('@/pages/inbox/Inbox')),
  experiences: p(() => import('@/pages/experiences/Experiences')),
  experience: p(() => import('@/pages/experiences/ExperienceDetail')),
  applications: p(() => import('@/pages/applications/Applications')),
  application: p(() => import('@/pages/applications/ApplicationPage')),
  calendar: p(() => import('@/pages/calendar/Calendar')),
  strength: p(() => import('@/pages/strength/Strength')),
  checkin: p(() => import('@/pages/strength/CheckIn')),
  coaching: p(() => import('@/pages/strength/CoachingClient')),
  football: p(() => import('@/pages/football/Football')),
  player: p(() => import('@/pages/football/Player')),
  academy: p(() => import('@/pages/academy/Academy')),
  finance: p(() => import('@/pages/finance/Finance')),
  invoiceNew: p(() => import('@/pages/finance/InvoiceBuilder')),
  marketing: p(() => import('@/pages/marketing/Marketing')),
  website: p(() => import('@/pages/website/Website')),
  operations: p(() => import('@/pages/operations/Operations')),
  automations: p(() => import('@/pages/automations/Automations')),
  settings: p(() => import('@/pages/settings/Settings')),
  docs: p(() => import('@/pages/docs/Docs')),
}
/** Maps a hash path to a page and its params. */
export function resolve(parts: string[]): { page: keyof typeof PAGES; params: string[] } | null {
  const [a, b, c] = parts
  switch (a) {
    case undefined: case 'overview': return { page: 'overview', params: [] }
    case 'analytics': return { page: 'analytics', params: [] }
    case 'divisions': return { page: 'division', params: [b ?? 'soul'] }
    case 'community': return b ? { page: 'contact', params: [b] } : { page: 'community', params: [] }
    case 'inbox': return { page: 'inbox', params: [] }
    case 'experiences': return b ? { page: 'experience', params: [b, c ?? ''] } : { page: 'experiences', params: [] }
    case 'applications': return b ? { page: 'application', params: [b] } : { page: 'applications', params: [] }
    case 'calendar': return { page: 'calendar', params: [] }
    case 'strength': return b === 'checkin' ? { page: 'checkin', params: [c ?? ''] } : b === 'clients' && c ? { page: 'coaching', params: [c] } : { page: 'strength', params: [] }
    case 'football': return b === 'players' && c ? { page: 'player', params: [c] } : { page: 'football', params: [b ?? ''] }
    case 'academy': return { page: 'academy', params: [] }
    case 'finance': return b === 'invoices' && c === 'new' ? { page: 'invoiceNew', params: [] } : { page: 'finance', params: [] }
    case 'marketing': return { page: 'marketing', params: [] }
    case 'website': return { page: 'website', params: [] }
    case 'operations': return { page: 'operations', params: [] }
    case 'automations': return { page: 'automations', params: [] }
    case 'settings': return { page: 'settings', params: [b ?? ''] }
    case 'docs': return { page: 'docs', params: [b ?? ''] }
  }
  return null
}
