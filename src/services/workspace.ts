// Marketing, website content, tasks, inbox, documents and global search.
import type { DB, Campaign, EmailCampaign, EmailBlock, SocialPost, ContentEntry, Task, InboxThread, DocumentFile, Contact, Experience } from '@/data/types'
import { getDB, mutate } from '@/data/db'
import { uid } from '@/lib/ids'
import { audit, activity, require, userName } from './core'
import { addDays, today, fullName, fmtRange, fmtMoney, fmtDate, diffDays } from '@/lib/format'
import { segmentMembers } from './contacts'
import { fill as expFill } from './experiences'

// ------------------------------------------------------------------ marketing
export function saveCampaign(c: Campaign) { require('marketing.write'); mutate(d => { const i = d.campaigns.findIndex(x => x.id === c.id); if (i >= 0) d.campaigns[i] = c; else d.campaigns.unshift(c); audit(d, 'campaign.save', { type: 'campaign', id: c.id, label: c.name }) }) }
export function newCampaignFor(e: Experience | undefined, name: string, segmentId?: string): Campaign {
  return { id: uid('cmp'), name, division: e?.division ?? 'soul', experienceId: e?.id, status: 'draft', goal: e ? `Fill ${e.title}` : '', segmentId, start: today(), end: e?.applicationDeadline ?? addDays(today(), 30), channels: ['email', 'instagram'], utm: { source: 'newsletter', medium: 'email', campaign: (e?.slug ?? name).slice(0, 40) }, ownerId: getDB().settings.currentUserId, milestones: e ? [{ id: uid('ms'), label: 'Announcement', date: today(), done: false }, { id: uid('ms'), label: 'Reminder', date: addDays(today(), 10), done: false }, ...(e.applicationDeadline ? [{ id: uid('ms'), label: 'Applications close', date: e.applicationDeadline, done: false }] : [])] : [], createdAt: new Date().toISOString() }
}
export function saveEmail(e: EmailCampaign) { require('marketing.write'); mutate(d => { e.updatedAt = new Date().toISOString(); const i = d.emailCampaigns.findIndex(x => x.id === e.id); if (i >= 0) d.emailCampaigns[i] = e; else d.emailCampaigns.unshift(e); audit(d, 'email.save', { type: 'email', id: e.id, label: e.name }, e.status) }) }
export function emailFromTemplate(templateId: string, p: { name: string; campaignId?: string; segmentId?: string }): EmailCampaign {
  const t = getDB().emailTemplates.find(x => x.id === templateId)!
  return { id: uid('em'), campaignId: p.campaignId, name: p.name, templateId, subject: t.subject, preview: t.preview, segmentId: p.segmentId, blocks: t.blocks.map(b => ({ ...b, id: uid('blk') })), status: 'draft', updatedAt: new Date().toISOString(), authorId: getDB().settings.currentUserId, category: t.category }
}
/** Resolves {{placeholders}} for a preview. Unknown placeholders stay visible so nothing is guessed. */
export function personalise(text: string, c: Contact | undefined, e: Experience | undefined, extra: Record<string, string> = {}) {
  const v: Record<string, string> = {
    first_name: c?.firstName ?? 'Sister', last_name: c?.lastName ?? '', site_url: 'https://www.sahraandsoul.com',
    experience_title: e?.title ?? '', experience_dates: e ? fmtRange(e.startDate, e.endDate) : '', experience_destination: e?.destination ?? '', experience_summary: e?.summary ?? '',
    experience_url: e ? `https://www.sahraandsoul.com/retreats#${e.slug}` : '', application_deadline: e?.applicationDeadline ? fmtDate(e.applicationDeadline, { year: true }) : 'to be announced', deposit_amount: e?.deposit ? fmtMoney(e.deposit) : '', ...extra,
  }
  return text.replace(/\{\{(\w+)\}\}/g, (m, k) => v[k] ?? m)
}
export function audienceFor(segmentId?: string, category: 'marketing' | 'transactional' = 'marketing', d: DB = getDB()) {
  const seg = d.segments.find(s => s.id === segmentId)
  const members = seg ? segmentMembers(seg, d) : []
  const eligible = category === 'marketing' ? members.filter(c => c.consent.marketingEmail && !c.consent.unsubscribed) : members
  return { members, eligible, excluded: members.length - eligible.length }
}
export function savePost(p: SocialPost) { require('marketing.write'); mutate(d => { const i = d.socialPosts.findIndex(x => x.id === p.id); if (i >= 0) d.socialPosts[i] = p; else d.socialPosts.unshift(p) }) }
export function utmUrl(base: string, u: { source: string; medium: string; campaign: string; content?: string }) {
  const q = new URLSearchParams({ utm_source: u.source, utm_medium: u.medium, utm_campaign: u.campaign, ...(u.content ? { utm_content: u.content } : {}) })
  return `${base}${base.includes('?') ? '&' : '?'}${q}`
}

// ------------------------------------------------------------------ website content
export function saveContent(id: string, patch: Partial<ContentEntry>, note = 'Edited') {
  require('marketing.write')
  mutate(d => {
    const c = d.content.find(x => x.id === id)!
    c.revisions = [{ id: uid('rev'), at: new Date().toISOString(), by: d.settings.currentUserId, title: c.title, body: c.body, excerpt: c.excerpt, status: c.status, note }, ...c.revisions].slice(0, 20)
    Object.assign(c, patch, { updatedAt: new Date().toISOString() })
    if (c.linkedExperienceId) { const e = d.experiences.find(x => x.id === c.linkedExperienceId); if (e) { if (patch.title) e.title = c.title; if (patch.excerpt !== undefined) e.summary = c.excerpt; if (patch.body !== undefined) e.description = c.body; e.updatedAt = c.updatedAt } }
    audit(d, 'content.save', { type: 'content', id, label: c.title }, note)
  })
}
export function publishContent(id: string, status: ContentEntry['status'], publishAt?: string) {
  require('website.publish')
  mutate(d => {
    const c = d.content.find(x => x.id === id)!
    c.revisions = [{ id: uid('rev'), at: new Date().toISOString(), by: d.settings.currentUserId, title: c.title, body: c.body, excerpt: c.excerpt, status: c.status, note: `Status → ${status}` }, ...c.revisions].slice(0, 20)
    c.status = status; c.publishAt = publishAt; c.updatedAt = new Date().toISOString()
    if (c.linkedExperienceId) { const e = d.experiences.find(x => x.id === c.linkedExperienceId); if (e && (status === 'published' || status === 'draft')) e.status = status === 'published' ? (e.status === 'completed' ? 'completed' : 'published') : 'draft' }
    audit(d, 'content.publish', { type: 'content', id, label: c.title }, status + (publishAt ? ` at ${publishAt}` : ''))
  })
}
export function restoreRevision(id: string, revId: string) { const c = getDB().content.find(x => x.id === id)!; const r = c.revisions.find(x => x.id === revId)!; saveContent(id, { title: r.title, body: r.body, excerpt: r.excerpt }, `Restored version from ${r.at.slice(0, 10)}`) }

/** What the public website API would return: published records only, no internal notes, contacts or finance. */
export const publicApi = {
  listings(d: DB = getDB()) {
    return d.content.filter(c => c.status === 'published' && (c.type === 'experience' || c.type === 'event')).sort((a, b) => a.order - b.order).map(c => {
      const e = d.experiences.find(x => x.id === c.linkedExperienceId)
      const f = e ? expFill(e, d) : undefined
      return { slug: c.slug, title: c.title, excerpt: c.excerpt, body: c.body, type: c.type, destination: e?.destination, startDate: e?.startDate, endDate: e?.endDate, applicationRequired: e?.applicationRequired, price: e?.price && !e.isFree ? e.price : undefined, isFree: e?.isFree, statusLabel: e?.publicStatusLabel ?? (f?.full ? (e?.waitlistEnabled ? 'Waitlist open' : 'Full') : e?.applicationRequired ? 'Applications open' : 'Registration open'), placesLeft: f && f.left <= 5 ? f.left : undefined, experienceId: e?.id, verified: !!e?.verification.verified }
    })
  },
  itinerary(experienceId: string, d: DB = getDB()) {
    const e = d.experiences.find(x => x.id === experienceId)
    if (!e || e.itineraryStatus !== 'published') return null
    return d.itineraryDays.filter(x => x.experienceId === experienceId).sort((a, b) => a.dayIndex - b.dayIndex).map(day => ({ title: day.title, date: day.date, blocks: d.activities.filter(a => a.dayId === day.id).sort((a, b) => a.order - b.order).map(a => ({ start: a.start, end: a.end, title: a.title, location: a.location, note: a.publicNote })) }))
  },
  schedule(d: DB = getDB()) {
    const now = new Date().toISOString()
    return d.sessions.filter(s => s.kind === 'fajr' && s.status === 'scheduled' && s.start > now).slice(0, 8).map(s => ({ start: s.start, location: d.locations.find(l => l.id === s.locationId)?.name, verified: s.verified }))
  },
  page(slug: string, d: DB = getDB()) { return d.content.find(c => c.slug === slug && c.status === 'published') },
}

// ------------------------------------------------------------------ tasks
export function saveTask(t: Task) { require('tasks.write'); mutate(d => { const i = d.tasks.findIndex(x => x.id === t.id); if (t.status === 'done' && !t.completedAt) t.completedAt = new Date().toISOString(); if (t.status !== 'done') t.completedAt = undefined; if (i >= 0) d.tasks[i] = t; else d.tasks.unshift(t); audit(d, 'task.save', { type: 'task', id: t.id, label: t.title }, t.status) }) }
export function newTask(p: Partial<Task> = {}): Task { return { id: uid('tsk'), title: '', description: '', status: 'todo', priority: 'medium', subtasks: [], dependsOn: [], comments: [], createdAt: new Date().toISOString(), createdBy: getDB().settings.currentUserId, source: 'manual', ...p } }
export function setTaskStatus(id: string, status: Task['status']) { const t = structuredClone(getDB().tasks.find(x => x.id === id)!); t.status = status; saveTask(t) }
export function deleteTask(id: string) { require('tasks.write'); let removed: Task | undefined; mutate(d => { removed = d.tasks.find(t => t.id === id); d.tasks = d.tasks.filter(t => t.id !== id) }); return removed }
export function restoreTask(t: Task) { mutate(d => { d.tasks.unshift(t) }) }
export function blockedBy(t: Task, d: DB = getDB()) { return t.dependsOn.map(id => d.tasks.find(x => x.id === id)).filter((x): x is Task => !!x && x.status !== 'done') }
export function applyTemplate(key: string, p: { name: string; experienceId?: string; anchorDate: string; ownerId: string }) {
  require('tasks.write')
  let projectId = ''
  mutate(d => {
    const tpl = d.projectTemplates.find(x => x.key === key)!
    projectId = uid('prj')
    d.projects.unshift({ id: projectId, name: p.name, division: tpl.division, templateKey: key, experienceId: p.experienceId, status: 'active', createdAt: new Date().toISOString(), ownerId: p.ownerId })
    const roleUser = (role: string) => d.users.find(u => u.roleId === role)?.id ?? p.ownerId
    let prev: string | undefined
    for (const t of tpl.tasks) {
      const id = uid('tsk')
      d.tasks.push({ id, title: t.title, description: `From the “${tpl.name}” template.`, status: 'todo', priority: t.priority, assigneeId: roleUser(t.role), dueDate: addDays(p.anchorDate, t.offsetDays), division: tpl.division, projectId, related: p.experienceId ? { type: 'experience', id: p.experienceId } : undefined, subtasks: [], dependsOn: prev && t.priority === 'high' ? [prev] : [], comments: [], createdAt: new Date().toISOString(), createdBy: d.settings.currentUserId, source: 'template' })
      prev = id
    }
    audit(d, 'project.create', { type: 'project', id: projectId, label: p.name }, `From template ${tpl.name}`)
  })
  return projectId
}

// ------------------------------------------------------------------ inbox
export function saveThread(id: string, patch: Partial<InboxThread>) { mutate(d => { Object.assign(d.threads.find(t => t.id === id)!, patch, { updatedAt: new Date().toISOString() }) }) }
export function saveDraftReply(threadId: string, body: string) {
  mutate(d => {
    const t = d.threads.find(x => x.id === threadId)!
    const ex = t.messages.find(m => m.draft)
    if (ex) { ex.body = body; ex.at = new Date().toISOString() } else t.messages.push({ id: uid('msg'), from: 'team', by: d.settings.currentUserId, body, at: new Date().toISOString(), draft: true })
    if (t.contactId) d.communications.unshift({ id: uid('com'), contactId: t.contactId, channel: 'email', direction: 'outbound', subject: `Re: ${t.subject}`, body, status: 'draft', category: 'conversation', at: new Date().toISOString(), by: d.settings.currentUserId })
  })
}
export function addThreadNote(threadId: string, body: string) { mutate(d => { d.threads.find(x => x.id === threadId)!.notes.push({ id: uid('n'), by: d.settings.currentUserId, at: new Date().toISOString(), body }) }) }
export function threadTask(threadId: string) { mutate(d => { const t = d.threads.find(x => x.id === threadId)!; const id = uid('tsk'); d.tasks.unshift({ id, title: `Follow up: ${t.subject}`, description: `From the inbox conversation with ${t.name}.`, status: 'todo', priority: t.priority === 'high' ? 'high' : 'medium', assigneeId: t.assigneeId ?? d.settings.currentUserId, dueDate: addDays(today(), 2), division: t.division, related: t.contactId ? { type: 'contact', id: t.contactId } : undefined, subtasks: [], dependsOn: [], comments: [], createdAt: new Date().toISOString(), createdBy: d.settings.currentUserId, source: 'manual' }); t.taskIds.push(id) }) }
export function linkThreadContact(threadId: string, contactId: string) { mutate(d => { const t = d.threads.find(x => x.id === threadId)!; t.contactId = contactId; activity(d, { contactId, division: t.division, type: 'message', label: `Enquiry linked: ${t.subject}` }) }) }

// ------------------------------------------------------------------ documents
export function saveDocument(doc: DocumentFile) { mutate(d => { const i = d.documents.findIndex(x => x.id === doc.id); if (i >= 0) d.documents[i] = doc; else d.documents.unshift(doc); audit(d, 'document.save', { type: 'document', id: doc.id, label: doc.name }) }) }
export function newVersion(id: string, note: string) { mutate(d => { const doc = d.documents.find(x => x.id === id)!; const v = doc.versions.length + 1; doc.versions.push({ v, at: new Date().toISOString(), by: d.settings.currentUserId, note, size: doc.versions.at(-1)!.size + 2048 }); doc.updatedAt = new Date().toISOString() }) }

// ------------------------------------------------------------------ search
export interface SearchHit { type: string; id: string; title: string; subtitle: string; href: string; group: string }
export function search(q: string, d: DB = getDB(), limit = 40): SearchHit[] {
  const s = q.trim().toLowerCase(); if (!s) return []
  const has = (...v: (string | undefined)[]) => v.some(x => x?.toLowerCase().includes(s))
  const hits: SearchHit[] = []
  for (const c of d.contacts) if (has(`${c.firstName} ${c.lastName}`, c.email, c.city, ...c.tags)) hits.push({ type: 'contact', id: c.id, title: fullName(c), subtitle: `${c.email} · ${c.city}${c.status === 'archived' ? ' · archived' : ''}`, href: `/community/${c.id}`, group: 'Contacts' })
  for (const e of d.experiences) if (has(e.title, e.destination, e.category)) hits.push({ type: 'experience', id: e.id, title: e.title, subtitle: `${e.type === 'retreat' ? 'Retreat' : e.type === 'academy' ? 'Academy' : 'Event'} · ${fmtRange(e.startDate, e.endDate)}`, href: `/experiences/${e.id}`, group: e.type === 'retreat' ? 'Retreats' : 'Events' })
  for (const a of d.applications) { const c = d.contacts.find(x => x.id === a.contactId); if (has(a.ref, fullName(c))) hits.push({ type: 'application', id: a.id, title: `${a.ref} · ${fullName(c)}`, subtitle: d.experiences.find(e => e.id === a.experienceId)?.title ?? a.kind, href: `/applications/${a.id}`, group: 'Applications' }) }
  for (const cc of d.coachingClients) { const c = d.contacts.find(x => x.id === cc.contactId); if (has(fullName(c))) hits.push({ type: 'coaching', id: cc.id, title: fullName(c), subtitle: `Coaching · ${cc.stage}`, href: `/strength/clients/${cc.id}`, group: 'Training clients' }) }
  for (const m of d.footballMembers) { const c = d.contacts.find(x => x.id === m.contactId); if (has(fullName(c))) hits.push({ type: 'football', id: m.id, title: fullName(c), subtitle: `Soul Strikers · ${m.status}`, href: `/football/players/${m.id}`, group: 'Football members' }) }
  for (const r of d.resources) if (has(r.title, r.category)) hits.push({ type: 'resource', id: r.id, title: r.title, subtitle: `Academy · ${r.status}`, href: `/academy?resource=${r.id}`, group: 'Resources' })
  for (const o of d.orders) { const c = d.contacts.find(x => x.id === o.contactId); if (has(o.number, fullName(c))) hits.push({ type: 'order', id: o.id, title: `${o.number} · ${fullName(c)}`, subtitle: fmtMoney(o.total), href: `/academy?tab=orders&order=${o.id}`, group: 'Orders' }) }
  for (const t of d.tasks) if (has(t.title)) hits.push({ type: 'task', id: t.id, title: t.title, subtitle: `${t.status} · ${userName(t.assigneeId, d)}`, href: `/operations?task=${t.id}`, group: 'Tasks' })
  for (const i of d.invoices) { const c = d.contacts.find(x => x.id === i.contactId); if (has(i.number, fullName(c))) hits.push({ type: 'invoice', id: i.id, title: `${i.number} · ${fullName(c)}`, subtitle: 'Invoice (demo)', href: `/finance?tab=invoices&invoice=${i.id}`, group: 'Invoices' }) }
  for (const c of d.content) if (has(c.title, c.slug)) hits.push({ type: 'content', id: c.id, title: c.title, subtitle: `Website · ${c.status}`, href: `/website?entry=${c.id}`, group: 'Website content' })
  for (const t of d.threads) if (has(t.subject, t.name)) hits.push({ type: 'thread', id: t.id, title: t.subject, subtitle: t.name, href: `/inbox?thread=${t.id}`, group: 'Inbox' })
  for (const c of d.campaigns) if (has(c.name)) hits.push({ type: 'campaign', id: c.id, title: c.name, subtitle: `Campaign · ${c.status}`, href: `/marketing?campaign=${c.id}`, group: 'Campaigns' })
  return hits.slice(0, limit)
}
export const daysUntil = (date: string) => diffDays(date, today())
