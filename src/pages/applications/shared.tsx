// Shared building blocks for the Applications workspace and the full application page.
import { useState, type ReactNode } from 'react'
import type { Application, ApplicationStatus, DB, Experience } from '@/data/types'
import { useDB, getDB } from '@/data/db'
import { applications, core } from '@/services'
import { Btn, Badge, Status, Modal, Field, Callout, Capacity, Verified, UserSelect, Timeline, attempt, confirm, toast, A, type Tone } from '@/ui/kit'
import { EmailPreview } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { fmtDate, fullName, addDays, today, diffDays, plural, fmtRange } from '@/lib/format'

export const { STATUS_LABEL, STATUS_ORDER, KIND_LABEL, DECISIONS } = applications

export const STATUS_TONE: Record<ApplicationStatus, Tone> = { new: 'info', 'under-review': 'warn', 'info-requested': 'gold', accepted: 'ok', waitlisted: 'neutral', declined: 'bad', withdrawn: 'neutral' }
export const STATUS_MEANING: Record<ApplicationStatus, string> = {
  new: 'Submitted. Nobody has read it yet.',
  'under-review': 'A reviewer is reading the answers and may talk to the applicant.',
  'info-requested': 'Waiting on the applicant to answer a question from the team.',
  accepted: 'Decision. A place is offered and a participant record is created.',
  waitlisted: 'Decision. No place right now. First in line if a place opens.',
  declined: 'Decision. Not offered a place this time.',
  withdrawn: 'The applicant stepped back. Kept for history.',
}
export const SOURCE_LABEL: Record<Application['source'], string> = {
  website: 'Website form (demo record)',
  jotform: 'Jotform import (demo)',
  'google-forms': 'Google Forms import (demo)',
  manual: 'Added by the team',
  'demo-public-form': 'Demo public form',
}
export const isDecision = (s: ApplicationStatus) => DECISIONS.includes(s)
export const OPEN_STATUSES: ApplicationStatus[] = ['new', 'under-review', 'info-requested']

// Health details are never shown in the demonstration. Answers that look like they contain them are masked.
const HEALTH = /\b(doctor|pregnan\w*|baby|postpartum|medical|medication|injur\w*|diagnos\w*|surgery|therapy|disab\w*|allerg\w*|health)\b/i
export function SafeAnswer({ text }: { text: string }) {
  if (!HEALTH.test(text)) return <>{text}</>
  return <span className="row gap4 faint small" title="Health details are never shown in Sahra Command"><Icon name="lock" size={13} />Hidden: may contain health details. Restricted secure workflow (production only).</span>
}

export function followUpState(a: Application): 'overdue' | 'soon' | 'later' | null {
  if (!a.followUpDue || !OPEN_STATUSES.includes(a.status)) return null
  const n = diffDays(a.followUpDue, today())
  return n < 0 ? 'overdue' : n <= 7 ? 'soon' : 'later'
}
export function FollowUpTag({ a }: { a: Application }) {
  const s = followUpState(a)
  if (!s || !a.followUpDue) return null
  const n = diffDays(a.followUpDue, today())
  const label = n < 0 ? `Follow-up ${-n}d overdue` : n === 0 ? 'Follow up today' : `Follow up ${fmtDate(a.followUpDue)}`
  return <Badge tone={s === 'overdue' ? 'bad' : n <= 1 ? 'warn' : 'neutral'} plain><Icon name="clock" size={12} />{label}</Badge>
}

export function emailExtras(a: Application, e?: Experience, message?: string): Record<string, string> {
  return {
    application_ref: a.ref,
    follow_up_date: a.followUpDue ? fmtDate(a.followUpDue, { year: true }) : fmtDate(addDays(today(), 7), { year: true }),
    deposit_due: fmtDate(addDays(today(), 14), { year: true }),
    payment_link: '#payment-link-needs-stripe',
    request_message: message?.trim() || 'Could you tell us a little more about your availability for the full dates?',
    reply_to: 'hello@demo.sahraandsoul.example',
    experience_title: e?.title ?? KIND_LABEL[a.kind].toLowerCase(),
  }
}

/** What a decision will do, in plain words, for the confirm dialog. */
function decisionBody(a: Application, to: ApplicationStatus, d: DB): ReactNode {
  const c = d.contacts.find(x => x.id === a.contactId)
  const e = a.experienceId ? d.experiences.find(x => x.id === a.experienceId) : undefined
  const name = fullName(c)
  const fromAccepted = a.status === 'accepted' && to !== 'accepted'
  const warn = fromAccepted ? <p><strong>{name} is currently accepted.</strong> Their participant record will be cancelled and the place released.</p> : null
  if (to === 'accepted') {
    if (e && a.kind !== 'training' && a.kind !== 'football') {
      const cap = applications.capacity(e.id, d)
      if (cap.full) return <p><strong>{e.title} is full</strong> ({cap.taken} of {cap.capacity}). Accepting will fail. Raise capacity on the experience or waitlist this application.</p>
      return <><p>Accept {name} for <strong>{e.title}</strong>. This will:</p>
        <ul style={{ margin: '8px 0 0 18px', lineHeight: 1.7 }}>
          <li>Create a participant record</li>
          <li>Take 1 of {cap.capacity} places ({cap.left - 1} left afterwards)</li>
          <li>Create a welcome task for the retreat lead</li>
          <li>Run the "Participant accepted" automation, which prepares (does not send) the acceptance email</li>
        </ul><p className="mt8 small">Nothing is sent to {c?.firstName ?? 'the applicant'} from the demonstration.</p></>
    }
    return <p>Accept {name} for {KIND_LABEL[a.kind].toLowerCase()}. The status changes to Accepted and is recorded in the history. No email is sent from the demonstration.</p>
  }
  if (to === 'waitlisted') return <>{warn}<p>Move {name} to the waitlist{e ? <> for <strong>{e.title}</strong></> : null}. No place is taken. They stay first in line if a place opens. No email is sent.</p></>
  if (to === 'declined') return <>{warn}<p>Decline {name}{e ? <> for <strong>{e.title}</strong></> : null}. The application is closed and kept for history. Any decline message is prepared as a preview only.</p></>
  if (to === 'withdrawn') return <>{warn}<p>Mark the application as withdrawn because {name} stepped back. Kept for history.</p></>
  return <>{warn}<p>Move {name} to {STATUS_LABEL[to]}.</p></>
}

export type DecideResult = { ok: true; to: ApplicationStatus; participantId?: string; before?: number; after?: number; capacity?: number; warning?: string }

/**
 * The single path for every status change in this module. Decisions need the applications.decide permission and
 * a confirmation from a person. Never called automatically.
 */
export async function changeStatus(id: string, to: ApplicationStatus, opts: { note?: string; skipConfirm?: boolean; undo?: boolean } = {}): Promise<DecideResult | undefined> {
  const d = getDB()
  const a = d.applications.find(x => x.id === id)
  if (!a || a.status === to) return undefined
  const decision = isDecision(to)
  if (decision && !core.can('applications.decide')) { toast('Only the founder or an authorised reviewer can accept, waitlist or decline.', { tone: 'bad' }); return undefined }
  if (!decision && !core.can('applications.write')) { toast("Your role can't change application status (needs applications.write).", { tone: 'bad' }); return undefined }
  const needsConfirm = decision || to === 'withdrawn' || a.status === 'accepted'
  if (needsConfirm && !opts.skipConfirm) {
    const ok = await confirm({ title: to === 'accepted' ? 'Accept this application?' : to === 'declined' ? 'Decline this application?' : to === 'waitlisted' ? 'Waitlist this application?' : `Move to ${STATUS_LABEL[to]}?`, body: decisionBody(a, to, d), confirmLabel: to === 'accepted' ? 'Accept' : to === 'declined' ? 'Decline' : to === 'waitlisted' ? 'Waitlist' : 'Confirm', danger: to === 'declined' })
    if (!ok) return undefined
  }
  const e = a.experienceId ? d.experiences.find(x => x.id === a.experienceId) : undefined
  const before = e ? applications.capacity(e.id).taken : undefined
  const from = a.status
  const c = d.contacts.find(x => x.id === a.contactId)
  const r = attempt(() => applications.setStatus(id, to, opts.note))
  if (!r) return undefined
  const after = e ? applications.capacity(e.id).taken : undefined
  const reversible = !isDecision(from) && !decision && from !== 'accepted'
  toast(`${fullName(c)}: ${STATUS_LABEL[to]}${r.warning ? `. ${r.warning}` : ''}`, reversible && opts.undo !== false ? { action: { label: 'Undo', onClick: () => { attempt(() => applications.setStatus(id, from, 'Undo'), `Moved back to ${STATUS_LABEL[from]}`) } } } : {})
  return { ok: true, to, participantId: r.participantId, before, after, capacity: e?.capacity, warning: r.warning }
}

export function useApp(id?: string) {
  return useDB(d => {
    const a = d.applications.find(x => x.id === id)
    if (!a) return null
    const contact = d.contacts.find(c => c.id === a.contactId)
    const exp = a.experienceId ? d.experiences.find(e => e.id === a.experienceId) : undefined
    return { a, contact, exp }
  }, [id])
}

// ------------------------------------------------------------ Request information
export function RequestInfoModal({ app, onClose, onDone }: { app: Application; onClose: () => void; onDone?: () => void }) {
  const ctx = useApp(app.id)
  const [msg, setMsg] = useState(`Thank you for your application. Before we decide, could you tell us a little more about ${ctx?.exp ? `your availability for the full dates (${fmtRange(ctx.exp.startDate, ctx.exp.endDate)})` : 'what you are hoping for'}?`)
  const tpl = useDB(d => d.emailTemplates.find(t => t.key === 'info_requested'))
  const send = () => {
    if (!msg.trim()) return
    const r = attempt(() => applications.setStatus(app.id, 'info-requested', `Requested: ${msg.trim()}`), 'Status set to Info requested. Email prepared as a preview, not sent.')
    if (r) { onDone?.(); onClose() }
  }
  return <Modal open onClose={onClose} size="wide" title="Request information" sub={`${app.ref} · ${fullName(ctx?.contact)}`} footer={<><span className="faint small grow">The email is a preview. Sending needs the approved email integration.</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="applications.write" onClick={send} disabled={!msg.trim()}>Set Info requested</Btn></>}>
    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="col gap12">
        <Field label="Your question" hint="Saved in the status history and placed into the email preview."><textarea className="textarea" style={{ minHeight: 150 }} value={msg} onChange={e => setMsg(e.target.value)} data-autofocus /></Field>
        <Callout tone="info">The application moves to <strong>Info requested</strong>. Set a follow-up date so it does not go quiet.</Callout>
      </div>
      <div><div className="row between mb8"><span className="label">Email preview</span><Status value="preview-not-sent" /></div>
        {tpl ? <EmailPreview subject={tpl.subject} preview={tpl.preview} blocks={tpl.blocks} contact={ctx?.contact} experience={ctx?.exp} category="transactional" extra={emailExtras(app, ctx?.exp, msg)} /> : <div className="faint small">Template not found.</div>}
      </div>
    </div>
  </Modal>
}

// ------------------------------------------------------------ Pipeline settings (read-only in the demo)
export function PipelineSettings({ onClose }: { onClose: () => void }) {
  return <Modal open onClose={onClose} title="Pipeline settings" sub="Stages every application moves through" footer={<><span className="faint small grow">Read-only in the demonstration.</span><Btn variant="primary" onClick={onClose}>Done</Btn></>}>
    <div className="divide" style={{ border: '1px solid var(--line)', borderRadius: 8 }}>
      {STATUS_ORDER.map((s, i) => <div key={s} className="list-row" style={{ alignItems: 'flex-start' }}>
        <span className="faint xs tnum" style={{ width: 14, marginTop: 3 }}>{i + 1}</span>
        <div style={{ width: 120, flex: 'none' }}><Badge tone={STATUS_TONE[s]}>{STATUS_LABEL[s]}</Badge></div>
        <div className="grow small muted">{STATUS_MEANING[s]}</div>
        {isDecision(s) && <Badge plain tone="rust">Decision</Badge>}
      </div>)}
    </div>
    <div className="mt12"><Callout>In production the founder could rename stages, add stages per division (for example "Consultation booked" for personal training) and choose which stages count as decisions. Decisions always need a person with the reviewer permission.</Callout></div>
  </Modal>
}

// ------------------------------------------------------------ Pieces of the detail view
export function Answers({ a }: { a: Application }) {
  if (!a.answers.length) return <div className="faint small">No answers recorded.</div>
  return <dl className="col gap12" style={{ margin: 0 }}>{a.answers.map((x, i) => <div key={i}><dt className="xs faint" style={{ marginBottom: 2 }}>{x.q}</dt><dd style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}><SafeAnswer text={x.a} /></dd></div>)}</dl>
}
export function History({ a }: { a: Application }) {
  const users = useDB(d => d.users)
  const name = (id: string) => id === 'system' ? 'Sahra Command' : users.find(u => u.id === id)?.name ?? 'Unknown'
  return <Timeline items={[...a.history].reverse().map(h => ({ at: h.at, color: `var(--${STATUS_TONE[h.to] === 'neutral' ? 'text-3' : STATUS_TONE[h.to] === 'gold' ? 'gold' : STATUS_TONE[h.to]})`, label: <span>{h.from ? <>{STATUS_LABEL[h.from]} <span className="faint">→</span> </> : 'Submitted · '}<strong>{STATUS_LABEL[h.to]}</strong></span>, meta: <><span>{name(h.by)}</span>{h.note && <span className="muted">“{h.note}”</span>}</> }))} />
}
export function InternalNotes({ appId, compact }: { appId: string; compact?: boolean }) {
  const notes = useDB(d => d.internalNotes.filter(n => n.subjectType === 'application' && n.subjectId === appId), [appId])
  const users = useDB(d => d.users)
  const [body, setBody] = useState('')
  const add = () => { if (!body.trim()) return; if (attempt(() => applications.addInternalNote('application', appId, body.trim()), 'Internal note added') !== undefined || true) setBody('') }
  return <div className="col gap12">
    <div className="row gap4 xs faint"><Icon name="lock" size={12} />Internal. Never shown to the applicant or on the website.</div>
    {notes.map(n => <div key={n.id} style={{ background: 'var(--gold-soft)', border: '1px solid color-mix(in srgb, var(--gold) 22%, transparent)', borderRadius: 8, padding: '8px 10px' }}>
      <div className="small" style={{ lineHeight: 1.5 }}>{n.body}</div>
      <div className="xs faint mt4">{users.find(u => u.id === n.by)?.name ?? 'Unknown'} · {fmtDate(n.at.slice(0, 10))}</div>
    </div>)}
    {!notes.length && <div className="faint small">No internal notes yet.</div>}
    <div className="col gap8">
      <textarea className="textarea" style={{ minHeight: compact ? 56 : 70 }} placeholder="Add an internal note for the team" value={body} onChange={e => setBody(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add() }} aria-label="Internal note" />
      <div className="row"><span className="xs faint grow">Ctrl or Cmd + Enter to add</span><Btn size="sm" onClick={add} disabled={!body.trim()}>Add note</Btn></div>
    </div>
  </div>
}
export function ExperienceCapacity({ exp }: { exp: Experience }) {
  const cap = useDB(() => applications.capacity(exp.id), [exp.id])
  return <div className="col gap8">
    <div className="row between"><A to={`/experiences/${exp.id}`} className="strong">{exp.title}</A></div>
    <div className="row wrap gap8 small muted"><span>{fmtRange(exp.startDate, exp.endDate)}</span><span>·</span><span>{exp.destination}</span><Verified v={exp.verification} compact /></div>
    <Capacity taken={cap.taken} capacity={cap.capacity} />
    <div className="row gap12 xs muted"><span>{plural(cap.pending, 'pending application')}</span><span>{cap.waitlist} on waitlist</span>{exp.applicationDeadline && <span>Closes {fmtDate(exp.applicationDeadline)}</span>}</div>
    {cap.full && <Callout tone="warn">Full. New acceptances will fail until a place opens.</Callout>}
  </div>
}
export function ReviewerFollowUp({ a }: { a: Application }) {
  const canWrite = useDB(() => core.can('applications.write'))
  return <div className="col gap12">
    <Field label="Reviewer"><UserSelect className="select" value={a.reviewerId} onChange={v => { if (v) attempt(() => applications.assignReviewer(a.id, v), 'Reviewer assigned') }} /></Field>
    <Field label="Follow-up by" hint={a.followUpDue ? <FollowUpTag a={a} /> : 'Set a date so the application does not go quiet.'}>
      <div className="row"><input type="date" className="input" disabled={!canWrite} value={a.followUpDue ?? ''} onChange={e => attempt(() => applications.setFollowUp(a.id, e.target.value || undefined), e.target.value ? 'Follow-up date set' : 'Follow-up cleared')} />
        {[2, 7].map(n => <Btn key={n} size="sm" variant="ghost" disabled={!canWrite} onClick={() => attempt(() => applications.setFollowUp(a.id, addDays(today(), n)), `Follow-up in ${n} days`)}>+{n}d</Btn>)}</div>
    </Field>
  </div>
}

/** Decision buttons, or an explanation when the role cannot decide. */
export function DecisionButtons({ a, onResult, onRequestInfo, size = 'md', guide }: { a: Application; onResult?: (r: DecideResult) => void; onRequestInfo: () => void; size?: 'sm' | 'md'; guide?: boolean }) {
  const canDecide = useDB(() => core.can('applications.decide'))
  const canWrite = useDB(() => core.can('applications.write'))
  const go = async (to: ApplicationStatus) => { const r = await changeStatus(a.id, to); if (r) onResult?.(r) }
  const closed = ['accepted', 'declined', 'withdrawn'].includes(a.status)
  return <div className="col gap12">
    {canDecide ? <div className="row wrap gap8">
      <Btn variant="primary" size={size} icon="check" perm="applications.decide" disabled={a.status === 'accepted'} onClick={() => go('accepted')} {...(guide ? { 'data-guide': 'accept' } : {})}>Accept</Btn>
      <Btn size={size} perm="applications.decide" disabled={a.status === 'waitlisted'} onClick={() => go('waitlisted')}>Waitlist</Btn>
      <Btn size={size} variant="danger" perm="applications.decide" disabled={a.status === 'declined'} onClick={() => go('declined')}>Decline</Btn>
    </div> : <Callout icon="lock"><strong>Only the founder or an authorised reviewer can accept or decline.</strong> Your role can still read the application{canWrite ? ', add notes, request information and move it to under review' : ''}.</Callout>}
    <div className="row wrap gap8">
      <Btn size="sm" icon="mail" perm="applications.write" disabled={closed} onClick={onRequestInfo}>Request information</Btn>
      <Btn size="sm" perm="applications.write" disabled={a.status === 'under-review' || a.status === 'accepted'} onClick={() => go('under-review')}>Move to under review</Btn>
      <Btn size="sm" variant="ghost" perm="applications.write" disabled={a.status === 'withdrawn'} onClick={() => go('withdrawn')}>Withdraw</Btn>
    </div>
  </div>
}

export function useRelatedTasks(a?: Application) {
  return useDB(d => {
    if (!a) return []
    const c = d.contacts.find(x => x.id === a.contactId)
    return d.tasks.filter(t => (t.related?.type === 'application' && t.related.id === a.id) || (c && t.title.includes(`${c.firstName} ${c.lastName}`)) || t.title.includes(a.ref)).slice(0, 8)
  }, [a?.id])
}
export function latestAcceptRun(appId: string, d: DB = getDB()) {
  return d.automationRuns.find(r => r.subject?.type === 'application' && r.subject.id === appId && r.event === 'application.accepted')
}
