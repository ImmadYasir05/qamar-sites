// Shared helpers for the Community (CRM) and contact profile pages.
import type { Contact, DB, DivisionId, LeadSource } from '@/data/types'
import { Badge } from '@/ui/kit'
import { contacts as contactsSvc } from '@/services'
import { inScope, type DivisionScope } from '@/shell/division'

export const DIVISIONS: { id: DivisionId; name: string; short: string }[] = [
  { id: 'soul', name: 'Sahra & Soul', short: 'Soul' },
  { id: 'strength', name: 'Sahra & Strength', short: 'Strength' },
  { id: 'strikers', name: 'Soul Strikers FC', short: 'Strikers' },
  { id: 'academy', name: 'Sahra Academy', short: 'Academy' },
]
export const divName = (id?: string) => DIVISIONS.find(d => d.id === id)?.name ?? 'General'

export const SOURCES: { id: LeadSource; label: string }[] = [
  { id: 'website', label: 'Website' }, { id: 'instagram', label: 'Instagram' }, { id: 'referral', label: 'Referral' },
  { id: 'event', label: 'Event' }, { id: 'jotform', label: 'Jotform' }, { id: 'google-forms', label: 'Google Forms' },
  { id: 'whatsapp', label: 'WhatsApp' }, { id: 'manual', label: 'Added by staff' }, { id: 'import', label: 'CSV import' },
]
export const sourceLabel = (s: string) => SOURCES.find(x => x.id === s)?.label ?? s

export function DivDots({ ids }: { ids: DivisionId[] }) {
  if (!ids.length) return <span className="faint">—</span>
  return <span className="row gap4" title={ids.map(divName).join(', ')} aria-label={ids.map(divName).join(', ')}>
    {DIVISIONS.filter(d => ids.includes(d.id)).map(d => <i key={d.id} style={{ width: 8, height: 8, borderRadius: 2, display: 'inline-block', background: `var(--div-${d.id})` }} />)}
    <span className="xs faint hide-m">{DIVISIONS.filter(d => ids.includes(d.id)).map(d => d.short).join(' · ')}</span>
  </span>
}

export type ConsentState = 'yes' | 'none' | 'unsubscribed'
export const consentState = (c: Contact): ConsentState => c.consent.unsubscribed ? 'unsubscribed' : c.consent.marketingEmail ? 'yes' : 'none'
export function ConsentBadge({ c }: { c: Contact }) {
  const s = consentState(c)
  if (s === 'unsubscribed') return <Badge tone="bad" title="Unsubscribed from all marketing">Unsubscribed</Badge>
  if (s === 'yes') return <Badge tone="ok" title={`Marketing email consent · ${c.consent.source}`}>Yes</Badge>
  return <Badge title="No marketing email consent recorded">No</Badge>
}

/** Filter keys that live in the URL query for /community. */
export const FILTER_KEYS = ['q', 'division', 'tag', 'owner', 'source', 'consent', 'member', 'newsletter', 'region', 'segment', 'status'] as const
export type FilterKey = typeof FILTER_KEYS[number]
export type Filters = Partial<Record<FilterKey, string>>
export function readFilters(query: URLSearchParams): Filters {
  const f: Filters = {}
  for (const k of FILTER_KEYS) { const v = query.get(k); if (v) f[k] = v }
  return f
}
export const activeFilterCount = (f: Filters) => FILTER_KEYS.filter(k => k !== 'q' && k !== 'status' && f[k]).length

export function filterContacts(d: DB, f: Filters, scope: DivisionScope): Contact[] {
  const q = (f.q ?? '').trim().toLowerCase()
  const status = f.status === 'archived' ? 'archived' : 'active'
  const segment = f.segment ? d.segments.find(s => s.id === f.segment) : undefined
  const segIds = segment ? new Set(contactsSvc.segmentMembers(segment, d).map(c => c.id)) : undefined
  return d.contacts.filter(c => {
    if (c.status !== status) return false
    if (!inScope(scope, c.divisions)) return false
    if (f.division && !c.divisions.includes(f.division as DivisionId)) return false
    if (f.tag && !c.tags.includes(f.tag)) return false
    if (f.owner && c.ownerId !== f.owner) return false
    if (f.source && c.source !== f.source) return false
    if (f.consent && consentState(c) !== f.consent) return false
    if (f.member && String(c.communityMember) !== (f.member === 'yes' ? 'true' : 'false')) return false
    if (f.newsletter && String(c.newsletter) !== (f.newsletter === 'yes' ? 'true' : 'false')) return false
    if (f.region) { if (f.region === 'DMV' ? !contactsSvc.DMV_REGIONS.includes(c.region) : c.region !== f.region) return false }
    if (segIds && !segIds.has(c.id)) return false
    if (q) { const hay = `${c.firstName} ${c.lastName} ${c.email} ${c.phone ?? ''} ${c.city} ${c.region} ${c.tags.join(' ')}`.toLowerCase(); if (!q.split(/\s+/).every(w => hay.includes(w))) return false }
    return true
  })
}

/** Linked-record counts for a contact, used by the merge comparison. */
export function linkedCounts(d: DB, id: string) {
  const n = <T extends { contactId?: string }>(arr: T[]) => arr.filter(x => x.contactId === id).length
  return { applications: n(d.applications), participations: n(d.participants), registrations: n(d.registrations), attendance: n(d.attendance), passes: n(d.passes), payments: n(d.payments), invoices: n(d.invoices), orders: n(d.orders), communications: n(d.communications), threads: n(d.threads), notes: n(d.notes) }
}
export const allTags = (d: DB) => [...new Set(d.contacts.flatMap(c => c.tags))].sort((a, b) => a.localeCompare(b))

// ---- duplicate detection
// contacts.findDuplicates also matches on phone alone. The demo's placeholder numbers (555-01xx) repeat across many
// fictional people, so phone-only matches are treated as noise here: a match needs the same email or full name
// (or an explicit duplicate flag). A shared phone is still shown as supporting evidence.
const norm = (s: string) => s.trim().toLowerCase()
export function matchReasons(a: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email' | 'phone' | 'duplicateOf'>, b: Contact) {
  const r: string[] = []
  if (a.email && norm(a.email) === norm(b.email)) r.push('Same email')
  if (a.firstName && norm(a.firstName) === norm(b.firstName) && norm(a.lastName) === norm(b.lastName)) r.push('Same name')
  if (a.duplicateOf === b.id || b.duplicateOf === a.id) r.push('Flagged at import')
  if (r.length && a.phone && a.phone === b.phone) r.push('Same phone')
  return r
}
export function likelyDuplicates(c: Pick<Contact, 'id' | 'firstName' | 'lastName' | 'email' | 'phone' | 'duplicateOf'>, d: DB) {
  return d.contacts.filter(x => x.id !== c.id && x.status === 'active' && matchReasons(c, x).length > 0)
}
export function likelyDuplicateGroups(d: DB) {
  const seen = new Set<string>(); const groups: Contact[][] = []
  for (const c of d.contacts.filter(x => x.status === 'active')) {
    if (seen.has(c.id)) continue
    const dup = likelyDuplicates(c, d).filter(x => !seen.has(x.id))
    if (dup.length) { const g = [c, ...dup]; g.forEach(x => seen.add(x.id)); groups.push(g) }
  }
  return groups
}
