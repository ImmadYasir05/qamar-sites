import type { DB, Application, ApplicationStatus, PartialSubmission, PublicFormKey, DivisionId, ApplicationKind, Contact } from '@/data/types'
import { getDB, mutate } from '@/data/db'
import { uid } from '@/lib/ids'
import { audit, activity, require, emit, notify, userName, can } from './core'
import { fullName, today, addDays } from '@/lib/format'
import { findDuplicates } from './contacts'

export const STATUS_LABEL: Record<ApplicationStatus, string> = { new: 'New', 'under-review': 'Under review', 'info-requested': 'Info requested', accepted: 'Accepted', waitlisted: 'Waitlisted', declined: 'Declined', withdrawn: 'Withdrawn' }
export const STATUS_ORDER: ApplicationStatus[] = ['new', 'under-review', 'info-requested', 'accepted', 'waitlisted', 'declined', 'withdrawn']
export const DECISIONS: ApplicationStatus[] = ['accepted', 'declined', 'waitlisted']
export const KIND_LABEL: Record<ApplicationKind, string> = { retreat: 'Retreat', training: 'Personal training', football: 'Football', academy: 'Academy', enquiry: 'General enquiry' }

export function capacity(experienceId: string, d: DB = getDB()) {
  const e = d.experiences.find(x => x.id === experienceId)
  const taken = d.participants.filter(p => p.experienceId === experienceId && p.status !== 'cancelled').length
  const pending = d.applications.filter(a => a.experienceId === experienceId && ['new', 'under-review', 'info-requested'].includes(a.status)).length
  const waitlist = d.applications.filter(a => a.experienceId === experienceId && a.status === 'waitlisted').length
  return { capacity: e?.capacity ?? 0, taken, pending, waitlist, left: Math.max(0, (e?.capacity ?? 0) - taken), full: !!e && taken >= e.capacity }
}

/** Status change. Accept, decline and waitlist are decisions: they need the applications.decide permission and are never made automatically. */
export function setStatus(id: string, to: ApplicationStatus, note?: string) {
  if (DECISIONS.includes(to)) require('applications.decide'); else require('applications.write')
  let result: { participantId?: string; warning?: string } = {}
  mutate(d => {
    const a = d.applications.find(x => x.id === id)!
    const from = a.status
    if (from === to) return
    const c = d.contacts.find(x => x.id === a.contactId)!
    const e = a.experienceId ? d.experiences.find(x => x.id === a.experienceId) : undefined
    if (to === 'accepted' && e && a.kind !== 'training' && a.kind !== 'football') {
      const cap = capacity(e.id, d)
      if (cap.full) throw new Error(`${e.title} is full (${cap.taken} of ${cap.capacity}). Raise capacity or waitlist this application.`)
    }
    a.status = to
    a.history.push({ from, to, at: new Date().toISOString(), by: d.settings.currentUserId, note })
    if (!a.reviewerId) a.reviewerId = d.settings.currentUserId
    audit(d, 'application.status', { type: 'application', id, label: `${a.ref} · ${fullName(c)}` }, `${STATUS_LABEL[from]} → ${STATUS_LABEL[to]}${note ? ` (${note})` : ''}`)
    activity(d, { contactId: c.id, division: a.division, type: to === 'accepted' ? 'accepted' : 'application', label: `${e?.title ?? 'Application'}: ${STATUS_LABEL[to]}`, related: { type: 'application', id } })
    // dependent records
    if (to === 'accepted' && e) {
      let par = d.participants.find(p => p.applicationId === id)
      if (!par) {
        par = { id: uid('par'), experienceId: e.id, contactId: c.id, applicationId: id, status: 'pending-payment', checklist: ['Welcome information sent', 'Deposit received', 'Participant instructions reviewed', e.destination.includes('Bangladesh') ? 'Visa guidance shared' : 'Travel details confirmed (secure workflow)', 'Balance received', 'Pre-retreat guidance provided'].map(label => ({ key: label.toLowerCase().replace(/\W+/g, '-'), label, done: false })), transportIds: [], joinedAt: new Date().toISOString(), portalAccess: 'invited' }
        d.participants.push(par)
      } else par.status = par.status === 'cancelled' ? 'pending-payment' : par.status
      result.participantId = par.id
      if (!c.divisions.includes(e.division)) c.divisions.push(e.division)
      d.tasks.unshift({ id: uid('tsk'), title: `Send welcome pack to ${c.firstName} ${c.lastName}`, description: `Accepted for ${e.title}. Welcome information, deposit request and preparation checklist.`, status: 'todo', priority: 'high', assigneeId: e.leadId, dueDate: addDays(today(), 2), division: e.division, related: { type: 'experience', id: e.id }, subtasks: [{ id: uid('st'), title: 'Welcome information', done: false }, { id: uid('st'), title: 'Deposit request (needs Stripe for a real link)', done: false }], dependsOn: [], comments: [], createdAt: new Date().toISOString(), createdBy: d.settings.currentUserId, source: 'manual' })
      if (capacity(e.id, d).full) notify(d, { kind: 'event', title: `${e.title} is now full`, body: 'New applications can be waitlisted.', href: `/experiences/${e.id}`, division: e.division })
      emit(d, 'application.accepted', { type: 'application', id }, { kind: a.kind, contactId: c.id, experienceId: e.id })
    }
    if (from === 'accepted' && to !== 'accepted') {
      const par = d.participants.find(p => p.applicationId === id)
      if (par) { par.status = 'cancelled'; result.warning = 'Participant record cancelled and the place released.' }
    }
  })
  return result
}
export function assignReviewer(id: string, reviewerId: string) { require('applications.write'); mutate(d => { const a = d.applications.find(x => x.id === id)!; a.reviewerId = reviewerId; audit(d, 'application.assign', { type: 'application', id, label: a.ref }, `Reviewer: ${userName(reviewerId, d)}`) }) }
export function setFollowUp(id: string, date?: string) { require('applications.write'); mutate(d => { const a = d.applications.find(x => x.id === id)!; a.followUpDue = date }) }
export function addInternalNote(subjectType: string, subjectId: string, body: string) { mutate(d => { d.internalNotes.unshift({ id: uid('in'), subjectType, subjectId, body, by: d.settings.currentUserId, at: new Date().toISOString() }) }) }
export function bulkStatus(ids: string[], to: ApplicationStatus) { const errors: string[] = []; for (const id of ids) { try { setStatus(id, to) } catch (e) { errors.push(String((e as Error).message)) } } return errors }

// ---- public website forms (simulated public API → Command)
export const FORM_META: Record<PublicFormKey, { title: string; kind?: ApplicationKind; division: DivisionId; steps: number }> = {
  'retreat-application': { title: 'Retreat application', kind: 'retreat', division: 'soul', steps: 4 },
  'training-application': { title: 'Personal training application', kind: 'training', division: 'strength', steps: 3 },
  'football-registration': { title: 'Soul Strikers registration', kind: 'football', division: 'strikers', steps: 3 },
  'academy-interest': { title: 'Academy interest', kind: 'academy', division: 'academy', steps: 2 },
  'fajr-pass': { title: 'Fajr Move Club pass', division: 'strength', steps: 3 },
  'newsletter': { title: 'Newsletter sign-up', division: 'soul', steps: 1 },
  'general-enquiry': { title: 'General enquiry', kind: 'enquiry', division: 'soul', steps: 1 },
}
/** Saves progress on a public form so a half-finished application is visible to the team and can be resumed. */
export function savePartial(p: { id?: string; formKey: PublicFormKey; step: number; answers: Record<string, string>; name?: string; email?: string }) {
  const id = p.id ?? uid('psub')
  mutate(d => {
    const now = new Date().toISOString()
    const ex = d.partials.find(x => x.id === id)
    if (ex) Object.assign(ex, { step: p.step, answers: p.answers, name: p.name ?? ex.name, email: p.email ?? ex.email, updatedAt: now, status: 'in-progress' })
    else d.partials.unshift({ id, formKey: p.formKey, step: p.step, totalSteps: FORM_META[p.formKey].steps, answers: p.answers, name: p.name, email: p.email, startedAt: now, updatedAt: now, status: 'in-progress' })
  })
  return id
}
export function markAbandoned(id: string) { mutate(d => { const p = d.partials.find(x => x.id === id); if (p && p.status === 'in-progress') { p.status = 'abandoned'; emit(d, 'partial.abandoned', { type: 'partial', id }, { step: p.step, name: p.name ?? p.email }) } }) }
export function dismissPartial(id: string) { mutate(d => { const p = d.partials.find(x => x.id === id); if (p) p.status = 'dismissed' }) }

function upsertContact(d: DB, info: { firstName: string; lastName: string; email: string; city?: string; region?: string; phone?: string; newsletter?: boolean }, division: DivisionId, source: Contact['source']): { contact: Contact; matched: boolean } {
  const dup = findDuplicates({ ...info, phone: info.phone }, d).find(c => c.email.toLowerCase() === info.email.toLowerCase()) ?? findDuplicates({ ...info }, d)[0]
  const now = new Date().toISOString()
  if (dup) { if (!dup.divisions.includes(division)) dup.divisions.push(division); return { contact: dup, matched: true } }
  const c: Contact = { id: uid('con'), firstName: info.firstName, lastName: info.lastName, email: info.email.toLowerCase(), phone: info.phone, city: info.city ?? '', region: info.region ?? '', divisions: [division], tags: [], ownerId: 'u_noor', source, communityMember: false, newsletter: !!info.newsletter, consent: { marketingEmail: !!info.newsletter, whatsapp: false, sms: false, updatedAt: now, source: 'Public website form (demo)', unsubscribed: false }, status: 'active', createdAt: now, lastActivityAt: now }
  d.contacts.unshift(c)
  emit(d, 'contact.created', { type: 'contact', id: c.id }, { contactId: c.id })
  return { contact: c, matched: false }
}

/** Receives a completed public form. In production this is POST /public/v1/applications (docs/API.md). */
export function submitPublicForm(p: { formKey: PublicFormKey; partialId?: string; experienceId?: string; person: { firstName: string; lastName: string; email: string; city?: string; region?: string; phone?: string; newsletter?: boolean }; answers: { q: string; a: string }[] }) {
  const meta = FORM_META[p.formKey]
  let out: { applicationId?: string; contactId: string; matched: boolean; ref?: string } = { contactId: '', matched: false }
  mutate(d => {
    const { contact, matched } = upsertContact(d, p.person, meta.division, 'website')
    out = { contactId: contact.id, matched }
    if (meta.kind) {
      const ref = `APP-${1041 + d.applications.length + 1}`
      const now = new Date().toISOString()
      const a: Application = { id: uid('app'), ref, kind: meta.kind, contactId: contact.id, experienceId: p.experienceId, division: meta.division, status: 'new', submittedAt: now, answers: p.answers, source: 'demo-public-form', history: [{ from: null, to: 'new', at: now, by: 'system' }], priority: 'normal' }
      d.applications.unshift(a)
      out.applicationId = a.id; out.ref = ref
      activity(d, { contactId: contact.id, division: meta.division, type: 'application', label: `Applied: ${p.experienceId ? d.experiences.find(e => e.id === p.experienceId)?.title : meta.title}`, related: { type: 'application', id: a.id } })
      notify(d, { kind: 'application', title: `New ${meta.title.toLowerCase()}`, body: `${contact.firstName} ${contact.lastName} applied from the website (demo).`, href: `/applications/${a.id}`, division: meta.division })
      emit(d, 'application.submitted', { type: 'application', id: a.id }, { kind: meta.kind, contactId: contact.id, experienceId: p.experienceId })
    } else {
      activity(d, { contactId: contact.id, division: meta.division, type: 'subscribed', label: meta.title })
    }
    if (p.partialId) { const ps = d.partials.find(x => x.id === p.partialId); if (ps) { ps.status = 'converted'; ps.convertedTo = out.applicationId ?? contact.id } }
    audit(d, 'public.form', { type: out.applicationId ? 'application' : 'contact', id: out.applicationId ?? contact.id, label: meta.title }, matched ? 'Matched an existing contact by email' : 'New contact created')
  })
  return out
}
export const canDecide = () => can('applications.decide')
