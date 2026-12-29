// Automation engine. Internal actions only: it can create tasks, notifications, previews and records inside
// Command. It never sends a message, moves money, publishes content or calls an external system.
import type { DB, Automation, AutomationEvent, AutomationRun, Ref, AutomationActionType, AutomationCondition } from '@/data/types'
import { mutate, getDB } from '@/data/db'
import { uid } from '@/lib/ids'
import { onDomainEvent, notify, audit, userName, require } from './core'
import { addDays, today, fullName, fmtMoney } from '@/lib/format'

export const EVENT_LABEL: Record<AutomationEvent, string> = {
  'application.submitted': 'New application submitted',
  'application.accepted': 'Application accepted by an authorised person',
  'experience.approaching': 'Event or retreat date approaches',
  'payment.overdue': 'Payment deadline passed with a balance',
  'pass.expiring': 'Class pass about to expire',
  'contact.created': 'New contact created',
  'attendance.recorded': 'Attendance recorded',
  'partial.abandoned': 'Someone started a form and stopped',
}
export const ACTION_LABEL: Record<AutomationActionType, string> = {
  'upsert-contact': 'Create or update contact', 'add-to-pipeline': 'Add to review pipeline', 'assign-reviewer': 'Assign reviewer',
  'prepare-email': 'Prepare email preview (not sent)', 'create-task': 'Create task', 'create-participant': 'Create or update participant',
  'update-capacity': 'Update capacity', 'prepare-payment-instructions': 'Prepare payment instructions', 'create-checklist': 'Create preparation checklist',
  notify: 'Notify team member', 'flag-account': 'Flag customer account', 'update-opportunity': 'Update renewal opportunity',
}

function check(cond: AutomationCondition, payload: Record<string, unknown>) {
  const v = payload[cond.field]
  if (v === undefined) return true // unknown field: don't block in the demo, shown in test run
  const s = String(v)
  switch (cond.op) {
    case 'equals': return s === cond.value
    case 'not-equals': return s !== cond.value
    case 'in': return cond.value.split(',').map(x => x.trim()).includes(s)
    case 'gte': return Number(v) >= Number(cond.value)
    case 'lte': return Number(v) <= Number(cond.value)
  }
}
const fill = (t: string, p: Record<string, unknown>) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => String(p[k] ?? `{{${k}}}`))

function execute(d: DB, a: Automation, event: AutomationEvent, subject: Ref | undefined, payload: Record<string, unknown>, test: boolean): AutomationRun {
  const key = `${a.id}:${event}:${subject?.id ?? payload.key ?? 'none'}`
  const run: AutomationRun = { id: uid('run'), automationId: a.id, event, subject, status: 'success', steps: [], at: new Date().toISOString(), idempotencyKey: key, test }
  if (!test && d.automationRuns.some(r => !r.test && r.idempotencyKey === key && r.status !== 'error')) {
    run.status = 'duplicate-prevented'
    run.steps = [{ action: a.actions[0]?.type ?? 'notify', status: 'skipped', detail: 'Already ran for this record. Skipped so nothing happens twice.' }]
    return run
  }
  const failed = a.conditions.filter(c => !check(c, payload))
  if (failed.length) { run.status = 'skipped'; run.steps = [{ action: a.actions[0]?.type ?? 'notify', status: 'skipped', detail: `Conditions not met: ${failed.map(c => `${c.field} ${c.op} ${c.value}`).join(', ')}` }]; return run }
  const app = subject?.type === 'application' ? d.applications.find(x => x.id === subject.id) : undefined
  const contact = d.contacts.find(c => c.id === (payload.contactId ?? app?.contactId))
  const exp = d.experiences.find(e => e.id === (payload.experienceId ?? app?.experienceId))
  const p = { ...payload, ref: app?.ref ?? payload.ref, name: contact ? fullName(contact) : payload.name ?? 'contact', experience: exp?.title }
  for (const act of a.actions) {
    const step = (status: AutomationRun['steps'][number]['status'], detail: string) => run.steps.push({ action: act.type, status, detail })
    try {
      if (test) { step('preview', `Would ${ACTION_LABEL[act.type].toLowerCase()}${act.type === 'create-task' ? `: “${fill(act.config.title ?? 'Task', p)}”` : ''}.`); continue }
      switch (act.type) {
        case 'upsert-contact': step('done', contact ? `Linked to ${fullName(contact)}.` : 'No contact on this event.'); break
        case 'add-to-pipeline': step('done', app ? `${app.ref} is in the ${exp?.title ?? app.kind} pipeline.` : 'Nothing to add.'); break
        case 'assign-reviewer': {
          if (app && !app.reviewerId) { app.reviewerId = act.config.reviewer ?? 'u_noor'; step('done', `Assigned to ${userName(app.reviewerId, d)}.`) }
          else step('skipped', app ? `Already assigned to ${userName(app.reviewerId, d)}.` : 'No application.')
          break
        }
        case 'prepare-email': {
          const tpl = d.emailTemplates.find(t => t.key === act.config.template)
          if (!contact || !tpl) { step('skipped', 'No recipient or template.'); break }
          d.communications.unshift({ id: uid('com'), contactId: contact.id, channel: 'email', direction: 'outbound', subject: fill(tpl.subject.replace('{{first_name}}', contact.firstName).replace('{{experience_title}}', exp?.title ?? ''), p), body: `${tpl.name} (template)`, status: 'preview-not-sent', templateKey: tpl.key, category: tpl.category, at: new Date().toISOString(), by: 'system', related: subject })
          step('preview', `“${tpl.name}” prepared for ${contact.firstName}. Preview only; not sent.`)
          break
        }
        case 'create-task': {
          const title = fill(act.config.title ?? 'Follow up', p)
          d.tasks.unshift({ id: uid('tsk'), title, description: `Created by the automation “${a.name}”.`, status: 'todo', priority: 'medium', assigneeId: act.config.assignee, dueDate: addDays(today(), Number(act.config.dueInDays ?? 2)), division: app?.division ?? exp?.division, related: subject, subtasks: [], dependsOn: [], comments: [], createdAt: new Date().toISOString(), createdBy: 'system', source: 'automation' })
          step('done', `Task created: “${title}”, assigned to ${userName(act.config.assignee, d)}.`)
          break
        }
        case 'create-participant': {
          const par = d.participants.find(x => x.applicationId === app?.id)
          step(par ? 'done' : 'skipped', par ? `Participant record linked to ${exp?.title}.` : 'No participant needed.')
          break
        }
        case 'update-capacity': {
          if (!exp) { step('skipped', 'No experience.'); break }
          const taken = d.participants.filter(x => x.experienceId === exp.id && x.status !== 'cancelled').length
          step('done', `${exp.title}: ${taken} of ${exp.capacity} places taken.`)
          break
        }
        case 'prepare-payment-instructions': {
          if (!contact || !exp?.deposit) { step('skipped', 'No deposit configured.'); break }
          step('preview', `Deposit of ${fmtMoney(exp.deposit)} ready to request. A real payment link needs Stripe to be connected.`)
          break
        }
        case 'create-checklist': {
          const par = d.participants.find(x => x.applicationId === app?.id)
          step(par ? 'done' : 'skipped', par ? `Preparation checklist with ${par.checklist.length} items.` : 'No participant.')
          break
        }
        case 'notify': {
          notify(d, { kind: 'automation', title: a.name, body: String(p.experience ?? p.name ?? ''), href: subject ? `/${subject.type === 'experience' ? 'experiences' : subject.type + 's'}/${subject.id}` : '/automations' })
          step('done', 'Notification added to the notification centre.')
          break
        }
        case 'flag-account': {
          if (contact && !contact.tags.includes('balance overdue')) contact.tags.push('balance overdue')
          step(contact ? 'done' : 'skipped', contact ? `${fullName(contact)} flagged “balance overdue”.` : 'No contact.')
          break
        }
        case 'update-opportunity': {
          if (contact && !contact.tags.includes('renewal opportunity')) contact.tags.push('renewal opportunity')
          step(contact ? 'done' : 'skipped', contact ? 'Tagged as a renewal opportunity.' : 'No contact.')
          break
        }
      }
    } catch (e) { run.status = 'error'; run.error = String(e); step('error', String(e)) }
  }
  return run
}

onDomainEvent((d, event, subject, payload) => {
  for (const a of d.automations.filter(x => x.enabled && x.trigger === event)) {
    const run = execute(d, a, event, subject, payload, false)
    d.automationRuns.unshift(run)
  }
})

export function testRun(automationId: string): AutomationRun {
  const d = getDB(); const a = d.automations.find(x => x.id === automationId)!
  const sample = d.applications.find(x => x.kind === 'retreat')
  const run = execute(d, a, a.trigger, sample ? { type: 'application', id: sample.id } : undefined, { kind: 'retreat', daysUntil: 5, daysOverdue: 3, daysLeft: 2, step: 3, contactId: sample?.contactId, experienceId: sample?.experienceId }, true)
  mutate(dd => { dd.automationRuns.unshift(run) })
  return run
}
export function setEnabled(id: string, enabled: boolean) { require('automations.manage'); mutate(d => { const a = d.automations.find(x => x.id === id)!; a.enabled = enabled; a.updatedAt = new Date().toISOString(); audit(d, 'automation.toggle', { type: 'automation', id, label: a.name }, enabled ? 'Enabled' : 'Disabled') }) }
export function saveAutomation(a: Automation) { require('automations.manage'); mutate(d => { const i = d.automations.findIndex(x => x.id === a.id); a.updatedAt = new Date().toISOString(); if (i >= 0) d.automations[i] = a; else d.automations.unshift(a); audit(d, 'automation.save', { type: 'automation', id: a.id, label: a.name }) }) }
export function deleteAutomation(id: string) { require('automations.manage'); mutate(d => { d.automations = d.automations.filter(a => a.id !== id) }) }
/** Simulate a scheduled trigger firing now (e.g. the daily overdue check) across matching records. */
export function runScheduled(event: AutomationEvent) {
  require('automations.manage')
  let count = 0
  mutate(d => {
    if (event === 'payment.overdue') {
      // relies on finance service shape; computed inline to keep the engine self-contained
      for (const inv of d.invoices.filter(i => i.status !== 'void' && i.status !== 'paid' && i.dueDate < today())) {
        const paid = d.payments.filter(p => p.invoiceId === inv.id && (p.status === 'succeeded' || p.status === 'partially-refunded')).reduce((a, p) => a + p.amount.amount, 0)
        const total = inv.lines.reduce((a, l) => a + Math.round(l.quantity * l.unit * (1 - l.discountPct / 100) * (1 + l.taxRate / 100)), 0)
        if (total - paid > 0) { count++; for (const a of d.automations.filter(x => x.enabled && x.trigger === event)) d.automationRuns.unshift(execute(d, a, event, { type: 'invoice', id: inv.id }, { daysOverdue: 3, contactId: inv.contactId, experienceId: inv.experienceId, key: inv.id }, false)) }
      }
    }
    if (event === 'experience.approaching') {
      for (const e of d.experiences.filter(x => x.status === 'published' && x.startDate >= today() && x.startDate <= addDays(today(), 7))) { count++; for (const a of d.automations.filter(x => x.enabled && x.trigger === event)) d.automationRuns.unshift(execute(d, a, event, { type: 'experience', id: e.id }, { daysUntil: 5, experienceId: e.id }, false)) }
    }
    if (event === 'pass.expiring') {
      for (const p of d.passes.filter(x => x.status === 'active' && x.expiresAt && new Date(x.expiresAt).getTime() - Date.now() < 3 * 86400000)) { count++; for (const a of d.automations.filter(x => x.enabled && x.trigger === event)) d.automationRuns.unshift(execute(d, a, event, { type: 'pass', id: p.id }, { daysLeft: 2, contactId: p.contactId }, false)) }
    }
    if (event === 'partial.abandoned') {
      for (const p of d.partials.filter(x => x.status === 'abandoned')) { count++; for (const a of d.automations.filter(x => x.enabled && x.trigger === event)) d.automationRuns.unshift(execute(d, a, event, { type: 'partial', id: p.id }, { step: p.step, name: p.name ?? p.email }, false)) }
    }
  })
  return count
}
