import { describe, it, expect, beforeEach } from 'vitest'
import { createSeed } from '@/data/seed'
import { __setDB, getDB } from '@/data/db'
import '@/services/automations'
import { setStatus, capacity, submitPublicForm, savePartial } from '@/services/applications'
import { checkIn, undoCheckIn, creditsLabel, sellPass } from '@/services/programmes'
import { invoiceTotals, invoiceBalance, recordSimulatedPayment, outstandingTotal, simulateRefund, experienceFinance } from '@/services/finance'
import { sumSame, convert } from '@/lib/format'
import { mergeContacts, segmentMembers, duplicateGroups } from '@/services/contacts'
import { publicApi, saveContent } from '@/services/workspace'

beforeEach(() => { __setDB(createSeed()) })

describe('seed consistency', () => {
  it('pass credits equal recorded usage', () => {
    const d = getDB()
    for (const p of d.passes) {
      const used = d.passUsage.filter(u => u.passId === p.id).reduce((a, u) => a + u.credits, 0)
      expect(p.creditsUsed).toBe(p.creditsTotal === null ? 0 : used)
      if (p.creditsTotal !== null) expect(p.creditsUsed).toBeLessThanOrEqual(p.creditsTotal)
    }
  })
  it('no duplicate attendance per person per session', () => {
    const d = getDB(); const keys = d.attendance.filter(a => a.sessionId).map(a => a.sessionId + a.contactId)
    expect(new Set(keys).size).toBe(keys.length)
  })
  it('story records exist', () => {
    const d = getDB()
    expect(d.applications.find(a => a.id === 'app_amira')?.status).toBe('under-review')
    const sara = d.passes.find(p => p.id === 'pass_sara')!
    expect(sara.creditsUsed).toBe(2)
    expect(d.participants.filter(p => p.experienceId === 'exp_umrah').length).toBe(20)
    expect(duplicateGroups().length).toBeGreaterThan(0)
  })
})

describe('scene 2: accept application', () => {
  it('updates participant, capacity, tasks and automation runs', () => {
    const before = capacity('exp_bangladesh')
    const tasksBefore = getDB().tasks.length
    setStatus('app_amira', 'accepted')
    const after = capacity('exp_bangladesh')
    expect(after.taken).toBe(before.taken + 1)
    expect(after.pending).toBe(before.pending - 1)
    expect(getDB().participants.some(p => p.applicationId === 'app_amira')).toBe(true)
    expect(getDB().tasks.length).toBeGreaterThan(tasksBefore)
    expect(getDB().automationRuns.some(r => r.automationId === 'auto_accepted' && r.subject?.id === 'app_amira' && r.status === 'success')).toBe(true)
    // re-accepting after a change does not duplicate the participant or automation
    setStatus('app_amira', 'under-review'); setStatus('app_amira', 'accepted')
    expect(getDB().participants.filter(p => p.applicationId === 'app_amira').length).toBe(1)
    expect(getDB().automationRuns.some(r => r.automationId === 'auto_accepted' && r.status === 'duplicate-prevented')).toBe(true)
  })
  it('refuses to accept into a full retreat', () => {
    const w = getDB().applications.find(a => a.experienceId === 'exp_umrah' && a.status === 'waitlisted')!
    expect(() => setStatus(w.id, 'accepted')).toThrow(/full/)
  })
  it('viewer cannot decide', () => {
    getDB().settings.viewAsRoleId = 'viewer'
    expect(() => setStatus('app_amira', 'accepted')).toThrow(/role/)
  })
})

describe('scene 4: check-in', () => {
  it('uses one credit, blocks a second check-in, and undo returns the credit', () => {
    const d = getDB()
    const s = d.sessions.filter(x => x.kind === 'fajr' && !d.attendance.some(a => a.sessionId === x.id && a.contactId === 'con_sara') && x.start > d.passes.find(p => p.id === 'pass_sara')!.activatedAt! && x.start < d.passes.find(p => p.id === 'pass_sara')!.expiresAt!)[0]
    const r = checkIn('con_sara', s.id)
    expect(r.passId).toBe('pass_sara')
    expect(creditsLabel(getDB().passes.find(p => p.id === 'pass_sara')!)).toBe('1 of 4 left')
    expect(() => checkIn('con_sara', s.id)).toThrow(/Already checked in/)
    expect(getDB().passes.find(p => p.id === 'pass_sara')!.creditsUsed).toBe(3)
    undoCheckIn(r.attendanceId)
    expect(getDB().passes.find(p => p.id === 'pass_sara')!.creditsUsed).toBe(2)
  })
  it('sells a daily pass and checks in', () => {
    const d = getDB(); const c = d.contacts.find(x => !d.passes.some(p => p.contactId === x.id))!
    const s = d.sessions.find(x => x.kind === 'fajr' && x.start > new Date().toISOString())!
    expect(() => checkIn(c.id, s.id)).toThrow(/No valid pass/)
    sellPass(c.id, 'pt_daily', new Date(new Date(s.start).getTime() - 3600000).toISOString())
    const r = checkIn(c.id, s.id)
    expect(r.creditsLeft).toBe('0 of 1 left')
  })
})

describe('finance', () => {
  it('never sums mixed currencies', () => {
    expect(() => sumSame([{ amount: 100, currency: 'USD' }, { amount: 100, currency: 'SAR' }], 'USD')).toThrow()
    expect(convert({ amount: 10000, currency: 'SAR' }, 'USD', getDB().settings.fxToUSD).amount).toBe(2667)
  })
  it('simulated payment reduces balance and confirms participant', () => {
    const inv = getDB().invoices.find(i => invoiceBalance(i) > 0 && getDB().participants.some(p => p.contactId === i.contactId && p.experienceId === i.experienceId && p.status === 'pending-payment'))!
    const bal = invoiceBalance(inv)
    recordSimulatedPayment({ contactId: inv.contactId, invoiceId: inv.id, division: inv.division, experienceId: inv.experienceId, amount: { amount: bal, currency: inv.currency }, method: 'bank-transfer', kind: 'full', description: 'test' })
    expect(invoiceBalance(inv)).toBe(0)
    expect(getDB().participants.find(p => p.contactId === inv.contactId && p.experienceId === inv.experienceId)!.status).toBe('confirmed')
  })
  it('refund cannot exceed payment', () => {
    const p = getDB().payments.find(x => x.status === 'succeeded')!
    expect(() => simulateRefund(p.id, { amount: p.amount.amount + 1, currency: p.amount.currency }, 'x')).toThrow()
  })
  it('invoice totals with discount and tax', () => {
    expect(invoiceTotals({ currency: 'USD', lines: [{ id: '1', description: 'a', quantity: 2, unit: 10000, discountPct: 10, taxRate: 5 }] })).toMatchObject({ subtotal: 20000, discount: 2000, tax: 900, total: 18900 })
  })
  it('retreat finance keeps currencies separate', () => {
    const f = experienceFinance('exp_umrah')
    expect(f.cats.find(c => c.category === 'accommodation')!.actual[0].currency).toBe('SAR')
    expect(outstandingTotal().byCurrency.every(m => m.currency === 'USD')).toBe(true)
  })
})

describe('website + public forms', () => {
  it('public form creates application, matches contact by email, converts partial', () => {
    const pid = savePartial({ formKey: 'retreat-application', step: 1, answers: { a: 'b' }, email: 'layla.rahman@example.com' })
    const r = submitPublicForm({ formKey: 'retreat-application', partialId: pid, experienceId: 'exp_bangladesh', person: { firstName: 'Layla', lastName: 'Rahman', email: 'layla.rahman@example.com' }, answers: [{ q: 'Why', a: 'Test' }] })
    expect(r.matched).toBe(true); expect(r.contactId).toBe('con_layla')
    expect(getDB().partials.find(p => p.id === pid)!.status).toBe('converted')
    expect(getDB().automationRuns.some(x => x.subject?.id === r.applicationId)).toBe(true)
  })
  it('content edits flow to the public listing and strip internal data', () => {
    saveContent('cnt_exp_bangladesh', { excerpt: 'Edited summary' })
    const l = publicApi.listings().find(x => x.experienceId === 'exp_bangladesh')!
    expect(l.excerpt).toBe('Edited summary')
    expect(JSON.stringify(l)).not.toMatch(/internalNote|email/)
    expect(getDB().experiences.find(e => e.id === 'exp_bangladesh')!.summary).toBe('Edited summary')
  })
  it('segments respect consent', () => {
    const m = segmentMembers(getDB().segments.find(s => s.id === 'seg_newsletter')!)
    expect(m.every(c => c.consent.marketingEmail && !c.consent.unsubscribed)).toBe(true)
  })
  it('merging moves records', () => {
    mergeContacts('con_layla', 'con_layla_dup')
    expect(getDB().contacts.find(c => c.id === 'con_layla_dup')!.status).toBe('archived')
  })
})
