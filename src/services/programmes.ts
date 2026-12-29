// Fajr Move Club passes and check-in, coaching, football and Academy.
import type { DB, ClassPass, PassType, Session, CoachingClient, FootballMember, Resource, Contact } from '@/data/types'
import { getDB, mutate } from '@/data/db'
import { uid } from '@/lib/ids'
import { audit, activity, require, emit } from './core'
import { addDays, dateInTz, endOfMonth, fullName, zonedToISO, fmtMoney } from '@/lib/format'

// ------------------------------------------------------------------ passes
export function passType(id: string, d: DB = getDB()) { return d.passTypes.find(p => p.id === id)! }
export function creditsLeft(p: ClassPass) { return p.creditsTotal === null ? Infinity : p.creditsTotal - p.creditsUsed }
export function creditsLabel(p: ClassPass) { return p.creditsTotal === null ? 'Unlimited' : `${p.creditsTotal - p.creditsUsed} of ${p.creditsTotal} left` }
export function isPassValidFor(p: ClassPass, s: Session, d: DB = getDB()) {
  const pt = passType(p.passTypeId, d)
  if (p.status !== 'active') return { ok: false, reason: p.status === 'pending-payment' ? 'Payment not confirmed yet.' : 'Pass is not active.' }
  if (p.activatedAt && s.start < p.activatedAt && pt.validity !== 'calendar-month') return { ok: false, reason: 'Class is before this pass starts.' }
  if (p.expiresAt && s.start >= p.expiresAt) return { ok: false, reason: `Pass expired ${dateInTz(p.expiresAt)}.` }
  if (creditsLeft(p) <= 0) return { ok: false, reason: 'No classes left on this pass.' }
  if (pt.eligibleLocationIds !== 'all' && s.locationId && !pt.eligibleLocationIds.includes(s.locationId)) return { ok: false, reason: 'Not valid at this location.' }
  return { ok: true, reason: '' }
}
export function passesFor(contactId: string, d: DB = getDB()) { return d.passes.filter(p => p.contactId === contactId).sort((a, b) => b.purchasedAt.localeCompare(a.purchasedAt)) }
export function bestPass(contactId: string, s: Session, d: DB = getDB()) {
  const cands = passesFor(contactId, d).filter(p => isPassValidFor(p, s, d).ok)
  // use the pass that expires soonest, and prefer limited credits before unlimited
  return cands.sort((a, b) => (a.creditsTotal === null ? 1 : 0) - (b.creditsTotal === null ? 1 : 0) || (a.expiresAt ?? '').localeCompare(b.expiresAt ?? ''))[0]
}
export function memberLookup(q: string, d: DB = getDB()): Contact[] {
  const s = q.trim().toLowerCase(); if (s.length < 2) return []
  return d.contacts.filter(c => c.status === 'active' && (`${c.firstName} ${c.lastName}`.toLowerCase().includes(s) || c.email.includes(s) || (c.phone ?? '').replace(/\D/g, '').includes(s.replace(/\D/g, '') || '§'))).slice(0, 8)
}
export class CheckInError extends Error { constructor(message: string, public code: 'duplicate' | 'no-pass' | 'cancelled' | 'full') { super(message) } }
/** Records attendance and uses one credit. Idempotent per person per class: a second check-in is refused, so credits are never deducted twice. */
export function checkIn(contactId: string, sessionId: string, opts: { passId?: string; dropIn?: boolean } = {}) {
  require('classes.checkin')
  let result = { attendanceId: '', passId: '' as string | undefined, creditsLeft: '' }
  mutate(d => {
    const s = d.sessions.find(x => x.id === sessionId)!
    if (s.status === 'cancelled') throw new CheckInError('This class was cancelled.', 'cancelled')
    const existing = d.attendance.find(a => a.sessionId === sessionId && a.contactId === contactId)
    if (existing) throw new CheckInError(`Already checked in at ${new Date(existing.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}. No second credit was used.`, 'duplicate')
    const count = d.attendance.filter(a => a.sessionId === sessionId).length
    if (count >= s.capacity) throw new CheckInError('Class is at capacity.', 'full')
    let pass = opts.passId ? d.passes.find(p => p.id === opts.passId) : bestPass(contactId, s, d)
    if (pass && !isPassValidFor(pass, s, d).ok) pass = undefined
    if (!pass && !opts.dropIn && s.kind === 'fajr') throw new CheckInError('No valid pass. Sell a daily pass or record a drop-in.', 'no-pass')
    const att = { id: uid('att'), sessionId, contactId, at: new Date().toISOString(), by: d.settings.currentUserId, passId: pass?.id, method: 'check-in' as const }
    d.attendance.push(att)
    if (pass) {
      const credits = pass.creditsTotal === null ? 0 : 1
      pass.creditsUsed += credits
      d.passUsage.push({ id: uid('pu'), passId: pass.id, attendanceId: att.id, sessionId, at: att.at, credits })
      if (pass.creditsTotal !== null && pass.creditsUsed >= pass.creditsTotal) pass.status = 'expired'
    }
    if (!d.registrations.some(r => r.sessionId === sessionId && r.contactId === contactId)) d.registrations.push({ id: uid('reg'), sessionId, contactId, status: 'registered', at: att.at, source: 'walk-in' })
    const loc = d.locations.find(l => l.id === s.locationId)
    activity(d, { contactId, division: s.division, type: 'attended', label: `Checked in: ${s.title}${loc ? ` at ${loc.name}` : ''}`, related: { type: 'session', id: sessionId } })
    emit(d, 'attendance.recorded', { type: 'session', id: sessionId }, { contactId, key: att.id })
    result = { attendanceId: att.id, passId: pass?.id, creditsLeft: pass ? creditsLabel(pass) : 'Drop-in (no pass)' }
  })
  return result
}
/** Undo a check-in and give the credit back. */
export function undoCheckIn(attendanceId: string) {
  require('classes.checkin')
  mutate(d => {
    const a = d.attendance.find(x => x.id === attendanceId); if (!a) return
    const u = d.passUsage.find(x => x.attendanceId === attendanceId)
    if (u) { const p = d.passes.find(x => x.id === u.passId); if (p) { p.creditsUsed -= u.credits; if (p.status === 'expired' && (!p.expiresAt || p.expiresAt > new Date().toISOString())) p.status = 'active' } d.passUsage = d.passUsage.filter(x => x.id !== u.id) }
    d.attendance = d.attendance.filter(x => x.id !== attendanceId)
    audit(d, 'attendance.undo', { type: 'session', id: a.sessionId ?? '', label: 'Check-in undone' }, 'Credit returned')
  })
}
/** Sells a pass with a clearly simulated payment. A real sale goes through Stripe Checkout and a verified webhook. */
export function sellPass(contactId: string, passTypeId: string, startISO = new Date().toISOString()) {
  require('classes.checkin')
  let id = ''
  mutate(d => {
    const pt = d.passTypes.find(p => p.id === passTypeId)!
    const day = dateInTz(startISO)
    const expiresAt = pt.validity === 'day' ? zonedToISO(addDays(day, 1), '00:00') : pt.validity === 'week' ? zonedToISO(addDays(day, pt.validityDays ?? 7), '00:00') : zonedToISO(addDays(endOfMonth(day), 1), '00:00')
    const pay = { id: uid('pay'), reference: `DEMO-PAY-${Math.floor(Math.random() * 90000 + 10000)}`, contactId, division: 'strength' as const, amount: pt.price, method: 'stripe-link' as const, status: 'succeeded' as const, at: startISO, kind: 'pass' as const, simulated: true as const, recordedBy: d.settings.currentUserId, description: `${pt.name} (simulated sale)` }
    d.payments.unshift(pay)
    const pass: ClassPass = { id: uid('pass'), contactId, passTypeId, status: 'active', purchasedAt: startISO, activatedAt: startISO, expiresAt, creditsTotal: pt.credits, creditsUsed: 0, paymentId: pay.id }
    d.passes.push(pass); id = pass.id
    const c = d.contacts.find(x => x.id === contactId)!; if (!c.divisions.includes('strength')) c.divisions.push('strength')
    activity(d, { contactId, division: 'strength', type: 'payment', label: `${pt.name} purchased (simulated ${fmtMoney(pt.price)})` })
    d.communications.unshift({ id: uid('com'), contactId, channel: 'email', direction: 'outbound', subject: `Your ${pt.name} is active`, body: 'Class pass confirmation (template).', status: 'preview-not-sent', templateKey: 'pass_confirmation', category: 'transactional', at: startISO, by: 'system' })
  })
  return id
}
export function savePassType(pt: PassType) { require('classes.write'); mutate(d => { const i = d.passTypes.findIndex(x => x.id === pt.id); if (i >= 0) d.passTypes[i] = pt; else d.passTypes.push(pt); audit(d, 'passtype.save', { type: 'pass', id: pt.id, label: pt.name }, fmtMoney(pt.price)) }) }
export function sessionStats(s: Session, d: DB = getDB()) {
  const att = d.attendance.filter(a => a.sessionId === s.id)
  const regs = d.registrations.filter(r => r.sessionId === s.id && r.status === 'registered')
  return { attended: att.length, registered: regs.length, capacity: s.capacity }
}

// ------------------------------------------------------------------ coaching
export const STAGES: CoachingClient['stage'][] = ['enquiry', 'consultation', 'onboarding', 'active', 'paused', 'completed']
export function setStage(id: string, stage: CoachingClient['stage']) { require('coaching.write'); mutate(d => { const c = d.coachingClients.find(x => x.id === id)!; c.stage = stage; if (stage === 'active' && !c.startDate) c.startDate = dateInTz(new Date()); activity(d, { contactId: c.contactId, division: 'strength', type: 'coaching', label: `Coaching stage: ${stage}` }); audit(d, 'coaching.stage', { type: 'coaching', id, label: fullName(d.contacts.find(x => x.id === c.contactId)) }, stage) }) }
export function toggleOnboarding(id: string, key: string) { require('coaching.write'); mutate(d => { const c = d.coachingClients.find(x => x.id === id)!; const it = c.onboarding.find(i => i.key === key)!; it.done = !it.done }) }
export function updateCoaching(id: string, patch: Partial<CoachingClient>) { require('coaching.write'); mutate(d => { Object.assign(d.coachingClients.find(x => x.id === id)!, patch) }) }
export function addCoachingClient(contactId: string, programmeId: string, coachId: string) { require('coaching.write'); let id = ''; mutate(d => { id = uid('cc'); d.coachingClients.unshift({ id, contactId, programmeId, coachId, stage: 'enquiry', goals: '', onboarding: ['Welcome call', 'Goals form reviewed', 'Programme shared', 'Community invite sent'].map(label => ({ key: label.toLowerCase().replace(/\W+/g, '-'), label, done: false })), paymentStatus: 'n/a', checkInDay: 'Sunday', notes: '' }); const c = d.contacts.find(x => x.id === contactId)!; if (!c.divisions.includes('strength')) c.divisions.push('strength') }); return id }

// ------------------------------------------------------------------ football
export function setMemberStatus(id: string, status: FootballMember['status']) { require('football.write'); mutate(d => { const m = d.footballMembers.find(x => x.id === id)!; const prev = m.status; m.status = status; if (status === 'active' && !m.renewalDue) m.renewalDue = addDays(dateInTz(new Date()), 120); activity(d, { contactId: m.contactId, division: 'strikers', type: 'membership', label: `Soul Strikers membership: ${status}` }); audit(d, 'football.status', { type: 'football', id, label: fullName(d.contacts.find(x => x.id === m.contactId)) }, `${prev} → ${status}`) }) }
export function updateMember(id: string, patch: Partial<FootballMember>) { require('football.write'); mutate(d => { Object.assign(d.footballMembers.find(x => x.id === id)!, patch) }) }
export function toggleFootballAttendance(sessionId: string, contactId: string) {
  require('classes.checkin')
  mutate(d => {
    const i = d.attendance.findIndex(a => a.sessionId === sessionId && a.contactId === contactId)
    if (i >= 0) d.attendance.splice(i, 1)
    else { d.attendance.push({ id: uid('att'), sessionId, contactId, at: new Date().toISOString(), by: d.settings.currentUserId, method: 'check-in' }); activity(d, { contactId, division: 'strikers', type: 'attended', label: 'Attended Soul Strikers training', related: { type: 'session', id: sessionId } }) }
  })
}
export function updateEquipment(id: string, patch: Partial<import('@/data/types').Equipment>) { require('football.write'); mutate(d => { Object.assign(d.equipment.find(x => x.id === id)!, patch) }) }

// ------------------------------------------------------------------ academy
export function saveResource(r: Resource, note?: string) {
  require('academy.write')
  mutate(d => {
    const i = d.resources.findIndex(x => x.id === r.id)
    r.updatedAt = new Date().toISOString()
    if (note) { r.version += 1; r.versions = [...r.versions, { v: r.version, at: r.updatedAt, by: d.settings.currentUserId, note, body: r.description }] }
    if (i >= 0) d.resources[i] = r; else d.resources.unshift(r)
    audit(d, 'resource.save', { type: 'resource', id: r.id, label: r.title }, note ?? 'Saved')
  })
}
export function setResourceStatus(id: string, status: Resource['status']) { require('academy.write'); mutate(d => { const r = d.resources.find(x => x.id === id)!; r.status = status; audit(d, 'resource.status', { type: 'resource', id, label: r.title }, status) }) }
export function grantAccess(contactId: string, resourceId: string) { require('academy.write'); mutate(d => { if (d.entitlements.some(e => e.contactId === contactId && e.resourceId === resourceId && !e.revokedAt)) throw new Error('Already has access.'); d.entitlements.push({ id: uid('ent'), contactId, resourceId, grantedAt: new Date().toISOString(), source: 'manual', downloads: 0 }); activity(d, { contactId, division: 'academy', type: 'access', label: `Access granted: ${d.resources.find(r => r.id === resourceId)?.title}` }) }) }
export function revokeAccess(entId: string) { require('academy.write'); mutate(d => { const e = d.entitlements.find(x => x.id === entId)!; e.revokedAt = new Date().toISOString(); activity(d, { contactId: e.contactId, division: 'academy', type: 'access', label: `Access revoked: ${d.resources.find(r => r.id === e.resourceId)?.title}` }) }) }
