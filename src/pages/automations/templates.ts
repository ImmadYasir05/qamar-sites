// Starting points for new automations. They mirror the workflows in the specification and only use internal actions.
import type { Automation, AutomationActionType, AutomationEvent } from '@/data/types'
import { uid } from '@/lib/ids'

export interface AutomationTemplate { key: string; name: string; description: string; trigger: AutomationEvent; conditions: Automation['conditions']; actions: { type: AutomationActionType; config?: Record<string, string> }[] }

export const TEMPLATES: AutomationTemplate[] = [
  { key: 'app-received', name: 'Retreat application received', description: 'File the application, assign a reviewer, prepare the confirmation email for review and create a review task.', trigger: 'application.submitted', conditions: [{ field: 'kind', op: 'equals', value: 'retreat' }], actions: [{ type: 'upsert-contact' }, { type: 'add-to-pipeline' }, { type: 'assign-reviewer', config: { reviewer: 'u_noor' } }, { type: 'prepare-email', config: { template: 'app_received' } }, { type: 'create-task', config: { title: 'Review application {{ref}}', dueInDays: '3', assignee: 'u_noor' } }] },
  { key: 'accepted', name: 'Participant accepted', description: 'Runs only after a person accepts an application: participant record, capacity, payment instructions, welcome email preview and checklist.', trigger: 'application.accepted', conditions: [{ field: 'kind', op: 'equals', value: 'retreat' }], actions: [{ type: 'create-participant' }, { type: 'update-capacity' }, { type: 'prepare-payment-instructions' }, { type: 'prepare-email', config: { template: 'app_accepted' } }, { type: 'create-checklist' }] },
  { key: 'upcoming', name: 'Upcoming event', description: 'Seven days before an event: reminder preview and a notification for the coordinator.', trigger: 'experience.approaching', conditions: [{ field: 'daysUntil', op: 'lte', value: '7' }], actions: [{ type: 'prepare-email', config: { template: 'event_reminder' } }, { type: 'notify', config: { who: 'lead' } }] },
  { key: 'overdue', name: 'Payment overdue', description: 'When a payment date passes with a balance: flag the account, create a follow-up task and prepare a gentle reminder.', trigger: 'payment.overdue', conditions: [{ field: 'daysOverdue', op: 'gte', value: '1' }], actions: [{ type: 'flag-account' }, { type: 'create-task', config: { title: 'Follow up balance for {{name}}', dueInDays: '2', assignee: 'u_rania' } }, { type: 'prepare-email', config: { template: 'payment_reminder' } }] },
  { key: 'pass-expiring', name: 'Class pass expiring', description: 'Three days before a pass expires: notify the training team and mark a renewal opportunity.', trigger: 'pass.expiring', conditions: [{ field: 'daysLeft', op: 'lte', value: '3' }], actions: [{ type: 'notify', config: { who: 'training' } }, { type: 'update-opportunity', config: { label: 'Renewal' } }] },
  { key: 'partial', name: 'Unfinished application follow-up', description: 'When someone starts an application and stops, create a gentle follow-up task. No automatic email.', trigger: 'partial.abandoned', conditions: [{ field: 'step', op: 'gte', value: '2' }], actions: [{ type: 'create-task', config: { title: 'Check in with {{name}} about their unfinished form', dueInDays: '2', assignee: 'u_noor' } }] },
]

export function fromTemplate(t: AutomationTemplate | null): Automation {
  const now = new Date().toISOString()
  if (!t) return { id: uid('auto'), name: 'New automation', description: '', trigger: 'contact.created', conditions: [], actions: [{ id: uid('aa'), type: 'notify', config: { who: 'owner' } }], enabled: false, createdAt: now, updatedAt: now }
  return { id: uid('auto'), name: t.name, description: t.description, trigger: t.trigger, conditions: structuredClone(t.conditions), actions: t.actions.map(a => ({ id: uid('aa'), type: a.type, config: { ...(a.config ?? {}) } })), enabled: false, createdAt: now, updatedAt: now, templateKey: t.key }
}

/** Triggers that a scheduler checks (daily in production) rather than an event firing them. */
export const SCHEDULED: AutomationEvent[] = ['payment.overdue', 'experience.approaching', 'pass.expiring', 'partial.abandoned']

/** Fields that each trigger's payload carries, offered as suggestions in the conditions editor. */
export const FIELDS: Record<AutomationEvent, string[]> = {
  'application.submitted': ['kind', 'experienceId', 'source'],
  'application.accepted': ['kind', 'experienceId'],
  'experience.approaching': ['daysUntil', 'experienceId'],
  'payment.overdue': ['daysOverdue', 'experienceId'],
  'pass.expiring': ['daysLeft'],
  'contact.created': ['source', 'city'],
  'attendance.recorded': ['sessionKind'],
  'partial.abandoned': ['step', 'formKey'],
}
export const OPS: { id: Automation['conditions'][number]['op']; label: string }[] = [{ id: 'equals', label: 'is' }, { id: 'not-equals', label: 'is not' }, { id: 'in', label: 'is one of' }, { id: 'gte', label: 'at least' }, { id: 'lte', label: 'at most' }]

/** Which settings each action takes. */
export const ACTION_FIELDS: Partial<Record<AutomationActionType, { key: string; label: string; kind: 'template' | 'user' | 'text' | 'number'; hint?: string }[]>> = {
  'prepare-email': [{ key: 'template', label: 'Email template', kind: 'template', hint: 'Prepared as a preview for review. Never sent automatically.' }],
  'create-task': [{ key: 'title', label: 'Task title', kind: 'text', hint: 'Placeholders: {{ref}}, {{name}}, {{experience}}' }, { key: 'dueInDays', label: 'Due in (days)', kind: 'number' }, { key: 'assignee', label: 'Assignee', kind: 'user' }],
  'assign-reviewer': [{ key: 'reviewer', label: 'Reviewer', kind: 'user', hint: 'Only assigns. The reviewer still decides.' }],
  notify: [{ key: 'who', label: 'Who to notify', kind: 'text', hint: 'For example lead, training or finance.' }],
  'update-opportunity': [{ key: 'label', label: 'Opportunity label', kind: 'text' }],
}
export const ACTION_ORDER: AutomationActionType[] = ['upsert-contact', 'add-to-pipeline', 'assign-reviewer', 'prepare-email', 'create-task', 'create-participant', 'update-capacity', 'prepare-payment-instructions', 'create-checklist', 'notify', 'flag-account', 'update-opportunity']
export const ACTION_ICON: Record<AutomationActionType, string> = { 'upsert-contact': 'user', 'add-to-pipeline': 'layers', 'assign-reviewer': 'people', 'prepare-email': 'mail', 'create-task': 'checks', 'create-participant': 'user', 'update-capacity': 'chart', 'prepare-payment-instructions': 'wallet', 'create-checklist': 'checks', notify: 'bell', 'flag-account': 'flag', 'update-opportunity': 'star' }
