import type { DB, Experience, ActivityBlock, ItineraryDay, Session, Recurrence, Participant } from '@/data/types'
import { getDB, mutate } from '@/data/db'
import { uid } from '@/lib/ids'
import { audit, activity, require, emit, notify } from './core'
import { addDays, diffDays, slugify, today, zonedToISO, dateInTz, weekday, fullName, ORG_TZ } from '@/lib/format'
import { capacity } from './applications'

export const expById = (id: string, d: DB = getDB()) => d.experiences.find(e => e.id === id)
export function phase(e: Experience): 'draft' | 'upcoming' | 'in-progress' | 'completed' | 'archived' | 'cancelled' {
  if (e.status === 'draft') return 'draft'
  if (e.status === 'archived') return 'archived'
  if (e.status === 'cancelled') return 'cancelled'
  const t = today()
  if (e.status === 'completed' || e.endDate < t) return 'completed'
  if (e.startDate <= t && e.endDate >= t) return 'in-progress'
  return 'upcoming'
}
export function registrationsFor(id: string, d: DB = getDB()) { return d.registrations.filter(r => r.experienceId === id && r.status !== 'cancelled') }
/** Places taken: participants for application-based experiences, registrations for open events. */
export function fill(e: Experience, d: DB = getDB()) {
  if (e.applicationRequired) return capacity(e.id, d)
  const regs = registrationsFor(e.id, d)
  const taken = regs.filter(r => r.status === 'registered').length
  return { capacity: e.capacity, taken, pending: 0, waitlist: regs.filter(r => r.status === 'waitlisted').length, left: Math.max(0, e.capacity - taken), full: taken >= e.capacity }
}

export type ExperienceInput = Omit<Experience, 'id' | 'createdAt' | 'updatedAt' | 'slug' | 'verification' | 'itineraryStatus' | 'tone'> & { slug?: string }
export function createExperience(input: ExperienceInput): Experience {
  require('experiences.write')
  const now = new Date().toISOString()
  const e: Experience = { ...input, id: uid('exp'), slug: input.slug || slugify(input.title), verification: { verified: false, fields: [], note: 'Created in the demonstration.' }, itineraryStatus: 'draft', tone: input.division, createdAt: now, updatedAt: now }
  mutate(d => {
    d.experiences.unshift(e)
    if (e.recurrence) materialiseSeries(d, e)
    d.content.unshift({ id: `cnt_${e.id}`, type: e.type === 'event' ? 'event' : 'experience', title: e.title, slug: e.slug, status: 'draft', excerpt: e.summary, body: e.description, seo: { title: `${e.title} · Sahra & Soul`, description: e.summary.slice(0, 155) }, authorId: d.settings.currentUserId, updatedAt: now, revisions: [], linkedExperienceId: e.id, division: e.division, order: 99 })
    audit(d, 'experience.create', { type: 'experience', id: e.id, label: e.title })
  })
  return e
}
export function updateExperience(id: string, patch: Partial<Experience>) {
  require('experiences.write')
  mutate(d => {
    const e = d.experiences.find(x => x.id === id)!
    Object.assign(e, patch, { updatedAt: new Date().toISOString() })
    // keep the website entry in step: one shared record drives listings, detail pages and calendars
    const c = d.content.find(x => x.linkedExperienceId === id)
    if (c && (patch.title || patch.summary)) { c.title = e.title; c.excerpt = e.summary; c.updatedAt = e.updatedAt }
    audit(d, 'experience.update', { type: 'experience', id, label: e.title }, Object.keys(patch).join(', '))
  })
}
export function setExperienceStatus(id: string, status: Experience['status']) {
  if (status === 'published') require('experiences.publish'); else require('experiences.write')
  mutate(d => {
    const e = d.experiences.find(x => x.id === id)!; const prev = e.status
    e.status = status; e.updatedAt = new Date().toISOString()
    const c = d.content.find(x => x.linkedExperienceId === id)
    if (c) c.status = status === 'published' ? 'published' : status === 'draft' ? 'draft' : 'archived'
    audit(d, 'experience.status', { type: 'experience', id, label: e.title }, `${prev} → ${status}`)
    if (status === 'cancelled') {
      const regs = d.registrations.filter(r => r.experienceId === id && r.status !== 'cancelled')
      regs.forEach(r => { r.status = 'cancelled'; activity(d, { contactId: r.contactId, division: e.division, type: 'cancelled', label: `${e.title} was cancelled`, related: { type: 'experience', id } }) })
      notify(d, { kind: 'event', title: `${e.title} cancelled`, body: `${regs.length} registrations released. Cancellation emails are previews only.`, href: `/experiences/${id}`, division: e.division })
    }
  })
}
export function duplicateExperience(id: string): Experience {
  const src = expById(id)!
  const { id: _i, createdAt: _c, updatedAt: _u, verification: _v, itineraryStatus: _s, tone: _t, ...rest } = src
  const copy = createExperience({ ...rest, title: `${src.title} (copy)`, slug: `${src.slug}-copy`, status: 'draft', publicStatusLabel: undefined, startDate: addDays(src.startDate, 28), endDate: addDays(src.endDate, 28), recurrence: undefined, seriesId: undefined })
  mutate(d => {
    const days = d.itineraryDays.filter(x => x.experienceId === id)
    days.forEach(day => { const nd: ItineraryDay = { ...day, id: uid('day'), experienceId: copy.id, date: addDays(day.date, 28) }; d.itineraryDays.push(nd); d.activities.filter(a => a.dayId === day.id).forEach(a => d.activities.push({ ...a, id: uid('act'), dayId: nd.id, experienceId: copy.id })) })
  })
  return copy
}

/** Experiences or sessions overlapping a date range at the same place, or the same lead on the same day. */
export function conflicts(p: { start: string; end: string; locationId?: string; leadId?: string; excludeId?: string }, d: DB = getDB()) {
  const out: { label: string; when: string; href: string }[] = []
  for (const e of d.experiences) {
    if (e.id === p.excludeId || e.status === 'cancelled' || e.status === 'archived') continue
    const overlap = e.startDate <= p.end && e.endDate >= p.start
    if (overlap && ((p.locationId && e.locationId === p.locationId) || (p.leadId && e.leadId === p.leadId && e.type === 'retreat'))) out.push({ label: e.title, when: `${e.startDate} to ${e.endDate}`, href: `/experiences/${e.id}` })
  }
  for (const s of d.sessions) {
    if (s.id === p.excludeId || s.status === 'cancelled' || !p.locationId || s.locationId !== p.locationId) continue
    const day = dateInTz(s.start)
    if (day >= p.start && day <= p.end) out.push({ label: s.title, when: s.start, href: `/calendar?date=${day}` })
  }
  return out
}

// ---- recurring sessions and events
export function materialiseSeries(d: DB, e: Experience) {
  if (!e.recurrence) return
  e.seriesId = e.seriesId ?? uid('series')
  const r = e.recurrence; const days = r.byWeekday?.length ? r.byWeekday : [weekday(e.startDate)]
  let date = e.startDate, made = 0
  const limit = r.count ?? 52, until = r.until ?? addDays(e.startDate, 120)
  while (date <= until && made < limit) {
    const wk = Math.floor(diffDays(date, e.startDate) / 7)
    if (days.includes(weekday(date)) && wk % r.interval === 0 && date !== e.startDate) {
      d.experiences.push({ ...e, id: uid('exp'), startDate: date, endDate: addDays(date, diffDays(e.endDate, e.startDate)), seriesId: e.seriesId, recurrence: undefined })
      made++
    }
    date = addDays(date, 1)
  }
}
export function createSessions(p: { kind: Session['kind']; division: Session['division']; title: string; locationId?: string; date: string; start: string; end: string; capacity: number; coachId?: string; recurrence?: Recurrence; tz?: string }) {
  require('classes.write')
  const created: string[] = []
  mutate(d => {
    const seriesId = p.recurrence ? uid('series') : undefined
    const days = p.recurrence?.byWeekday?.length ? p.recurrence.byWeekday : [weekday(p.date)]
    const until = p.recurrence?.until ?? (p.recurrence ? addDays(p.date, 7 * (p.recurrence.count ?? 8)) : p.date)
    for (let day = p.date; day <= until; day = addDays(day, 1)) {
      if (!days.includes(weekday(day))) continue
      if (p.recurrence && Math.floor(diffDays(day, p.date) / 7) % p.recurrence.interval !== 0) continue
      const s: Session = { id: uid('ses'), kind: p.kind, division: p.division, title: p.title, locationId: p.locationId, start: zonedToISO(day, p.start, p.tz ?? ORG_TZ), end: zonedToISO(day, p.end, p.tz ?? ORG_TZ), capacity: p.capacity, coachId: p.coachId, status: 'scheduled', seriesId, verified: false }
      d.sessions.push(s); created.push(s.id)
      if (!p.recurrence) break
    }
    audit(d, 'session.create', { type: 'session', id: created[0], label: p.title }, `${created.length} session(s)`)
  })
  return created
}
export function sessionConflicts(start: string, end: string, locationId?: string, excludeId?: string, d: DB = getDB()) {
  if (!locationId) return []
  return d.sessions.filter(s => s.id !== excludeId && s.status !== 'cancelled' && s.locationId === locationId && s.start < end && s.end > start)
}
export function rescheduleSession(id: string, newStartISO: string) {
  require('classes.write')
  mutate(d => {
    const s = d.sessions.find(x => x.id === id)!
    const dur = new Date(s.end).getTime() - new Date(s.start).getTime()
    const old = s.start
    s.start = newStartISO; s.end = new Date(new Date(newStartISO).getTime() + dur).toISOString()
    audit(d, 'session.reschedule', { type: 'session', id, label: s.title }, `${old} → ${s.start}`)
    const regs = d.registrations.filter(r => r.sessionId === id && r.status === 'registered')
    if (regs.length) notify(d, { kind: 'class', title: `${s.title} moved`, body: `${regs.length} registered people would need a change notice (preview only).`, href: '/calendar', division: s.division })
  })
}
export function rescheduleExperience(id: string, newStart: string) {
  require('experiences.write')
  mutate(d => { const e = d.experiences.find(x => x.id === id)!; const len = diffDays(e.endDate, e.startDate); const old = e.startDate; e.startDate = newStart; e.endDate = addDays(newStart, len); e.updatedAt = new Date().toISOString(); audit(d, 'experience.reschedule', { type: 'experience', id, label: e.title }, `${old} → ${newStart}`) })
}
export function cancelSession(id: string) { require('classes.write'); mutate(d => { const s = d.sessions.find(x => x.id === id)!; s.status = 'cancelled'; audit(d, 'session.cancel', { type: 'session', id, label: s.title }) }) }

// ---- registrations
export function register(experienceId: string, contactId: string) {
  let status: 'registered' | 'waitlisted' = 'registered'
  mutate(d => {
    const e = d.experiences.find(x => x.id === experienceId)!
    if (d.registrations.some(r => r.experienceId === experienceId && r.contactId === contactId && r.status !== 'cancelled')) throw new Error('Already registered.')
    if (fill(e, d).full) { if (!e.waitlistEnabled) throw new Error('This event is full.'); status = 'waitlisted' }
    d.registrations.push({ id: uid('reg'), experienceId, contactId, status, at: new Date().toISOString(), source: 'staff' })
    activity(d, { contactId, division: e.division, type: 'registered', label: `${status === 'registered' ? 'Registered for' : 'Waitlisted for'} ${e.title}`, related: { type: 'experience', id: experienceId } })
  })
  return status
}
export function cancelRegistration(regId: string) {
  mutate(d => {
    const r = d.registrations.find(x => x.id === regId)!; r.status = 'cancelled'
    const e = d.experiences.find(x => x.id === r.experienceId)
    const next = d.registrations.filter(x => x.experienceId === r.experienceId && x.status === 'waitlisted').sort((a, b) => a.at.localeCompare(b.at))[0]
    if (next && e) { next.status = 'registered'; activity(d, { contactId: next.contactId, division: e.division, type: 'registered', label: `Moved from waitlist into ${e.title}` }) }
  })
}
export function checkInEvent(experienceId: string, contactId: string) {
  mutate(d => {
    if (d.attendance.some(a => a.experienceId === experienceId && a.contactId === contactId)) throw new Error('Already checked in.')
    d.attendance.push({ id: uid('att'), experienceId, contactId, at: new Date().toISOString(), by: d.settings.currentUserId, method: 'check-in' })
    const e = d.experiences.find(x => x.id === experienceId)!
    activity(d, { contactId, division: e.division, type: 'attended', label: `Checked in: ${e.title}`, related: { type: 'experience', id: experienceId } })
  })
}

// ---- itinerary
export function addDay(experienceId: string) { mutate(d => { const e = d.experiences.find(x => x.id === experienceId)!; const days = d.itineraryDays.filter(x => x.experienceId === experienceId); const i = days.length; d.itineraryDays.push({ id: uid('day'), experienceId, dayIndex: i, date: addDays(e.startDate, i), title: `Day ${i + 1}` }) }) }
export function updateDay(id: string, patch: Partial<ItineraryDay>) { mutate(d => { Object.assign(d.itineraryDays.find(x => x.id === id)!, patch) }) }
export function removeDay(id: string) { mutate(d => { const day = d.itineraryDays.find(x => x.id === id)!; d.itineraryDays = d.itineraryDays.filter(x => x.id !== id); d.activities = d.activities.filter(a => a.dayId !== id); d.itineraryDays.filter(x => x.experienceId === day.experienceId).sort((a, b) => a.dayIndex - b.dayIndex).forEach((x, i) => x.dayIndex = i) }) }
export function saveBlock(b: Partial<ActivityBlock> & { dayId: string; experienceId: string }) {
  require('experiences.write')
  mutate(d => {
    const ex = b.id ? d.activities.find(a => a.id === b.id) : undefined
    if (ex) Object.assign(ex, b)
    else d.activities.push({ id: uid('act'), order: d.activities.filter(a => a.dayId === b.dayId).length, start: '09:00', end: '10:00', title: 'New activity', location: '', description: '', internalNote: '', publicNote: '', kind: 'activity', ...b } as ActivityBlock)
    const e = d.experiences.find(x => x.id === b.experienceId); if (e && e.itineraryStatus === 'published') e.itineraryStatus = 'draft'
  })
}
export function deleteBlock(id: string) { mutate(d => { d.activities = d.activities.filter(a => a.id !== id) }) }
export function moveBlock(id: string, dir: -1 | 1) {
  mutate(d => {
    const a = d.activities.find(x => x.id === id)!
    const list = d.activities.filter(x => x.dayId === a.dayId).sort((x, y) => x.order - y.order)
    const i = list.indexOf(a), j = i + dir
    if (j < 0 || j >= list.length) return
    ;[list[i].order, list[j].order] = [list[j].order, list[i].order]
  })
}
export function reorderBlock(id: string, toDayId: string, toIndex: number) {
  mutate(d => {
    const a = d.activities.find(x => x.id === id)!
    a.dayId = toDayId
    const list = d.activities.filter(x => x.dayId === toDayId && x.id !== id).sort((x, y) => x.order - y.order)
    list.splice(toIndex, 0, a); list.forEach((x, i) => x.order = i)
  })
}
export function publishItinerary(experienceId: string, published: boolean) { require('experiences.publish'); mutate(d => { const e = d.experiences.find(x => x.id === experienceId)!; e.itineraryStatus = published ? 'published' : 'draft'; audit(d, 'itinerary.publish', { type: 'experience', id: experienceId, label: e.title }, published ? 'Published' : 'Unpublished') }) }

// ---- participants, rooms and transport
export function toggleChecklist(participantId: string, key: string) {
  mutate(d => { const p = d.participants.find(x => x.id === participantId)!; const it = p.checklist.find(i => i.key === key)!; it.done = !it.done; it.doneAt = it.done ? new Date().toISOString() : undefined; const c = d.contacts.find(x => x.id === p.contactId); if (it.done) activity(d, { contactId: p.contactId, division: 'soul', type: 'checklist', label: `${it.label}`, related: { type: 'experience', id: p.experienceId } }); void c })
}
export function addChecklistItem(experienceId: string, label: string) { mutate(d => d.participants.filter(p => p.experienceId === experienceId && p.status !== 'cancelled').forEach(p => { if (!p.checklist.some(i => i.label === label)) p.checklist.push({ key: slugify(label), label, done: false }) })) }
export function setParticipantStatus(id: string, status: Participant['status']) { mutate(d => { const p = d.participants.find(x => x.id === id)!; p.status = status; audit(d, 'participant.status', { type: 'participant', id, label: fullName(d.contacts.find(c => c.id === p.contactId)) }, status) }) }
export function setPortalAccess(id: string, portalAccess: Participant['portalAccess']) { mutate(d => { d.participants.find(x => x.id === id)!.portalAccess = portalAccess }) }
export function assignRoom(participantId: string, roomId?: string) {
  mutate(d => {
    const p = d.participants.find(x => x.id === participantId)!
    if (roomId) { const room = d.rooms.find(r => r.id === roomId)!; const n = d.participants.filter(x => x.roomId === roomId && x.status !== 'cancelled' && x.id !== participantId).length; if (n >= room.capacity) throw new Error(`${room.name} is full (${room.capacity}).`) }
    p.roomId = roomId
  })
}
export function addRoom(experienceId: string, property: string, name: string, cap: number) { mutate(d => { d.rooms.push({ id: uid('room'), experienceId, property, name, capacity: cap, notes: '' }) }) }
export function toggleTransport(transportId: string, participantId: string) {
  mutate(d => {
    const t = d.transports.find(x => x.id === transportId)!; const p = d.participants.find(x => x.id === participantId)!
    if (t.participantIds.includes(participantId)) { t.participantIds = t.participantIds.filter(x => x !== participantId); p.transportIds = p.transportIds.filter(x => x !== transportId) }
    else { if (t.participantIds.length >= t.seats) throw new Error(`${t.label} has no seats left.`); t.participantIds.push(participantId); p.transportIds.push(transportId) }
  })
}
export function addTransport(t: Omit<import('@/data/types').Transport, 'id' | 'participantIds'>) { mutate(d => { d.transports.push({ ...t, id: uid('tr'), participantIds: [] }) }) }
export function approaching() { mutate(d => { for (const e of d.experiences.filter(x => x.status === 'published' && x.startDate >= today() && x.startDate <= addDays(today(), 7))) emit(d, 'experience.approaching', { type: 'experience', id: e.id }, { daysUntil: diffDays(e.startDate, today()), experienceId: e.id }) }) }
