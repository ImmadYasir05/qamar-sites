import type { DB, Contact, Segment, SegmentRule, DivisionId, Activity } from '@/data/types'
import { getDB, mutate } from '@/data/db'
import { uid } from '@/lib/ids'
import { audit, activity, require, emit } from './core'
import { fullName } from '@/lib/format'

export const DMV_REGIONS = ['VA', 'MD', 'DC']
export const contactById = (id: string, d: DB = getDB()) => d.contacts.find(c => c.id === id)
export const contactName = (id?: string, d: DB = getDB()) => (id ? fullName(contactById(id, d)) : '—')

export function findDuplicates(c: Pick<Contact, 'firstName' | 'lastName' | 'email' | 'phone'> & { id?: string }, d: DB = getDB()) {
  const n = (s: string) => s.trim().toLowerCase()
  return d.contacts.filter(x => x.id !== c.id && x.status === 'active' && (n(x.email) === n(c.email) || (n(x.firstName) === n(c.firstName) && n(x.lastName) === n(c.lastName)) || (!!c.phone && x.phone === c.phone && n(x.lastName) === n(c.lastName))))
}
export function duplicateGroups(d: DB = getDB()) {
  const seen = new Set<string>(); const groups: Contact[][] = []
  for (const c of d.contacts.filter(x => x.status === 'active')) {
    if (seen.has(c.id)) continue
    const dup = findDuplicates(c, d)
    if (dup.length) { const g = [c, ...dup]; g.forEach(x => seen.add(x.id)); groups.push(g) }
  }
  return groups
}

export type ContactInput = Pick<Contact, 'firstName' | 'lastName' | 'email' | 'city' | 'region' | 'divisions' | 'tags' | 'ownerId' | 'source' | 'newsletter' | 'communityMember'> & { phone?: string; marketingEmail?: boolean; whatsapp?: boolean }
export function createContact(input: ContactInput): Contact {
  require('contacts.write')
  const now = new Date().toISOString()
  const c: Contact = { id: uid('con'), firstName: input.firstName.trim(), lastName: input.lastName.trim(), email: input.email.trim().toLowerCase(), phone: input.phone, city: input.city, region: input.region, divisions: input.divisions, tags: input.tags, ownerId: input.ownerId, source: input.source, communityMember: input.communityMember, newsletter: input.newsletter, consent: { marketingEmail: !!input.marketingEmail && input.newsletter, whatsapp: !!input.whatsapp, sms: false, updatedAt: now, source: 'Added by staff (demo)', unsubscribed: false }, status: 'active', createdAt: now, lastActivityAt: now }
  mutate(d => { d.contacts.unshift(c); audit(d, 'contact.create', { type: 'contact', id: c.id, label: fullName(c) }); activity(d, { contactId: c.id, type: 'created', label: 'Contact created', division: c.divisions[0] }); emit(d, 'contact.created', { type: 'contact', id: c.id }, { contactId: c.id }) })
  return c
}
export function updateContact(id: string, patch: Partial<Contact>, label = 'Profile updated') {
  require('contacts.write')
  mutate(d => { const c = d.contacts.find(x => x.id === id)!; Object.assign(c, patch); audit(d, 'contact.update', { type: 'contact', id, label: fullName(c) }, Object.keys(patch).join(', ')); activity(d, { contactId: id, type: 'updated', label }) })
}
export function setConsent(id: string, patch: Partial<Contact['consent']>) {
  require('contacts.write')
  mutate(d => {
    const c = d.contacts.find(x => x.id === id)!
    c.consent = { ...c.consent, ...patch, updatedAt: new Date().toISOString(), source: 'Updated by staff at the member\'s request (demo)' }
    if (patch.unsubscribed) { c.consent.marketingEmail = false; c.newsletter = false }
    audit(d, 'contact.consent', { type: 'contact', id, label: fullName(c) }, JSON.stringify(patch)); activity(d, { contactId: id, type: 'consent', label: 'Communication preferences updated' })
  })
}
export function archiveContacts(ids: string[], archived = true) {
  require('contacts.write')
  mutate(d => ids.forEach(id => { const c = d.contacts.find(x => x.id === id); if (c) { c.status = archived ? 'archived' : 'active'; audit(d, archived ? 'contact.archive' : 'contact.restore', { type: 'contact', id, label: fullName(c) }) } }))
}
export function tagContacts(ids: string[], tag: string, add = true) {
  require('contacts.write')
  mutate(d => ids.forEach(id => { const c = d.contacts.find(x => x.id === id); if (!c) return; c.tags = add ? [...new Set([...c.tags, tag])] : c.tags.filter(t => t !== tag) }))
}
export function assignOwner(ids: string[], ownerId: string) { require('contacts.write'); mutate(d => ids.forEach(id => { const c = d.contacts.find(x => x.id === id); if (c) c.ownerId = ownerId })) }
/** Merge `dupId` into `keepId`: moves every linked record, unions tags and divisions, archives the duplicate. */
export function mergeContacts(keepId: string, dupId: string) {
  require('contacts.write')
  mutate(d => {
    const keep = d.contacts.find(c => c.id === keepId)!, dup = d.contacts.find(c => c.id === dupId)!
    const move = <T extends { contactId?: string }>(arr: T[]) => arr.forEach(r => { if (r.contactId === dupId) r.contactId = keepId })
    ;[d.applications, d.participants, d.registrations, d.attendance, d.passes, d.coachingClients, d.footballMembers, d.orders, d.entitlements, d.invoices, d.payments, d.communications, d.notes, d.activity, d.threads].forEach(a => move(a as { contactId?: string }[]))
    keep.tags = [...new Set([...keep.tags, ...dup.tags])]; keep.divisions = [...new Set([...keep.divisions, ...dup.divisions])]
    dup.status = 'archived'; dup.duplicateOf = undefined
    audit(d, 'contact.merge', { type: 'contact', id: keepId, label: fullName(keep) }, `Merged ${dup.email} into ${keep.email}`)
    activity(d, { contactId: keepId, type: 'merged', label: `Merged duplicate record (${dup.email})` })
  })
}
export function addNote(contactId: string, body: string) { require('contacts.write'); mutate(d => { d.notes.unshift({ id: uid('note'), contactId, body, authorId: d.settings.currentUserId, at: new Date().toISOString() }); activity(d, { contactId, type: 'note', label: 'Note added' }) }) }

export function exportContacts(ids: string[]) {
  require('contacts.export')
  const d = getDB()
  mutate(dd => audit(dd, 'contact.export', { type: 'contact', id: 'bulk', label: `${ids.length} contacts` }, 'CSV export of fictional demo data'))
  return [['First name', 'Last name', 'Email', 'City', 'Region', 'Divisions', 'Tags', 'Newsletter', 'Marketing email consent', 'Status'], ...ids.map(id => d.contacts.find(c => c.id === id)!).map(c => [c.firstName, c.lastName, c.email, c.city, c.region, c.divisions.join(' '), c.tags.join(' '), c.newsletter ? 'yes' : 'no', c.consent.marketingEmail ? 'yes' : 'no', c.status])]
}
/** Parses a CSV (header row) and returns a preview with duplicate flags. Nothing is written until confirmImport. */
export function previewImport(text: string) {
  const lines = text.trim().split(/\r?\n/)
  const head = lines.shift()!.split(',').map(h => h.trim().toLowerCase())
  const col = (row: string[], ...names: string[]) => { const i = head.findIndex(h => names.includes(h)); return i >= 0 ? (row[i] ?? '').trim() : '' }
  return lines.filter(Boolean).map(l => {
    const r = l.split(',')
    const c = { firstName: col(r, 'first name', 'first', 'firstname'), lastName: col(r, 'last name', 'last', 'lastname'), email: col(r, 'email', 'e-mail'), city: col(r, 'city') || '—', region: col(r, 'region', 'state') || '' }
    const valid = !!c.firstName && /.+@.+\..+/.test(c.email)
    return { ...c, valid, duplicates: valid ? findDuplicates({ ...c, phone: undefined }) : [] }
  })
}
export function confirmImport(rows: ReturnType<typeof previewImport>, skipDuplicates = true) {
  require('contacts.import')
  const ok = rows.filter(r => r.valid && (!skipDuplicates || !r.duplicates.length))
  mutate(d => {
    const now = new Date().toISOString()
    for (const r of ok) d.contacts.unshift({ id: uid('con'), firstName: r.firstName, lastName: r.lastName, email: r.email.toLowerCase(), city: r.city, region: r.region, divisions: ['soul'], tags: ['imported'], ownerId: d.settings.currentUserId, source: 'import', communityMember: false, newsletter: false, consent: { marketingEmail: false, whatsapp: false, sms: false, updatedAt: now, source: 'CSV import (no consent recorded)', unsubscribed: false }, status: 'active', createdAt: now, lastActivityAt: now })
    audit(d, 'contact.import', { type: 'contact', id: 'bulk', label: `${ok.length} contacts` }, 'Imported without marketing consent')
  })
  return ok.length
}

// ---- segments
function matchRule(c: Contact, r: SegmentRule, d: DB) {
  let v: boolean
  switch (r.field) {
    case 'division': v = c.divisions.includes(r.value as DivisionId); break
    case 'tag': v = c.tags.includes(r.value); break
    case 'communityMember': v = String(c.communityMember) === r.value; break
    case 'newsletter': v = String(c.newsletter) === r.value; break
    case 'consent': v = !c.consent.unsubscribed && !!c.consent[r.value as 'marketingEmail' | 'whatsapp' | 'sms']; break
    case 'city': v = r.value === 'DMV' ? DMV_REGIONS.includes(c.region) : c.city === r.value; break
    case 'source': v = c.source === r.value; break
    case 'attendedExperience': v = d.participants.some(p => p.contactId === c.id && p.experienceId === r.value); break
    case 'hasActivePass': v = d.passes.some(p => p.contactId === c.id && p.status === 'active'); break
    default: v = false
  }
  return r.op === 'is-not' ? !v : v
}
export function segmentMembers(seg: Pick<Segment, 'rules' | 'match'>, d: DB = getDB()) {
  return d.contacts.filter(c => c.status === 'active' && (seg.match === 'all' ? seg.rules.every(r => matchRule(c, r, d)) : seg.rules.some(r => matchRule(c, r, d))))
}
export function saveSegment(seg: Segment) { require('marketing.write'); mutate(d => { const i = d.segments.findIndex(s => s.id === seg.id); if (i >= 0) d.segments[i] = seg; else d.segments.unshift(seg) }) }

// ---- the connected journey
export interface JourneyItem { at: string; division?: DivisionId; label: string; type: string; href?: string; source: 'activity' | 'communication' | 'payment' | 'note' }
export function journey(contactId: string, d: DB = getDB()): JourneyItem[] {
  const items: JourneyItem[] = []
  const hrefFor = (a: Activity) => a.related ? (a.related.type === 'experience' ? `/experiences/${a.related.id}` : a.related.type === 'application' ? `/applications/${a.related.id}` : undefined) : undefined
  const seen = new Set<string>()
  d.activity.filter(a => a.contactId === contactId).forEach(a => { const k = a.label + a.at.slice(0, 13); if (seen.has(k)) return; seen.add(k); items.push({ at: a.at, division: a.division, label: a.label, type: a.type, href: hrefFor(a), source: 'activity' }) })
  d.communications.filter(c => c.contactId === contactId).forEach(c => items.push({ at: c.at, label: `${c.direction === 'inbound' ? 'Received' : c.status === 'preview-not-sent' ? 'Prepared (not sent)' : 'Sent'}: ${c.subject}`, type: 'communication', source: 'communication' }))
  return items.sort((a, b) => b.at.localeCompare(a.at))
}
export function contactSummary(contactId: string, d: DB = getDB()) {
  return {
    applications: d.applications.filter(a => a.contactId === contactId),
    participations: d.participants.filter(p => p.contactId === contactId),
    registrations: d.registrations.filter(r => r.contactId === contactId && r.experienceId),
    attendance: d.attendance.filter(a => a.contactId === contactId),
    passes: d.passes.filter(p => p.contactId === contactId),
    coaching: d.coachingClients.find(c => c.contactId === contactId),
    football: d.footballMembers.find(f => f.contactId === contactId),
    orders: d.orders.filter(o => o.contactId === contactId),
    entitlements: d.entitlements.filter(e => e.contactId === contactId),
    invoices: d.invoices.filter(i => i.contactId === contactId),
    payments: d.payments.filter(p => p.contactId === contactId),
    notes: d.notes.filter(n => n.contactId === contactId),
    threads: d.threads.filter(t => t.contactId === contactId),
  }
}
