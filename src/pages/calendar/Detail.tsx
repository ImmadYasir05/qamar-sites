// Detail popover for a calendar item, with an optional switch to the retreat's local time zone.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useDB } from '@/data/db'
import { applications, experiences, workspace } from '@/services'
import { Btn, Badge, Status, Verified, DivTag, Capacity, Switch, KV, Drawer, Simulated, attempt, confirm, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { navigate } from '@/lib/router'
import { fmtDate, fmtRange, fmtDateTime, fmtTzAbbr, timeInTz, dateInTz, tzOffset, fmtMoney, fullName, relDay, ORG_TZ, zonedToISO, plural } from '@/lib/format'
import type { CalItem } from './items'
import { TYPE_LABEL } from './items'

const POP_CSS = `.scal-pop{position:fixed;z-index:50;width:min(360px,calc(100vw - 16px));max-height:min(560px,calc(100vh - 24px));overflow:auto;background:var(--raised);border:1px solid var(--line);border-radius:11px;box-shadow:var(--shadow-2);animation:drop .14s var(--ease)}
.scal-pop .ph2{display:flex;gap:10px;align-items:flex-start;padding:12px 14px 10px;border-bottom:1px solid var(--line)}
.scal-pop .ph2 .bar{width:4px;align-self:stretch;border-radius:2px;flex:none}
.scal-pop .bd{padding:12px 14px;display:flex;flex-direction:column;gap:12px}
.scal-pop .ft{padding:10px 14px;border-top:1px solid var(--line);display:flex;gap:8px;flex-wrap:wrap}
.scal-pop .kv-grid{grid-template-columns:92px minmax(0,1fr);font-size:12.5px}`

const narrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches

export function ItemDetail({ item, anchor, onClose }: { item: CalItem; anchor: DOMRect; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const [mobile] = useState(narrow)
  useLayoutEffect(() => {
    if (mobile || !ref.current) return
    const r = ref.current.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight
    let left = anchor.right + 8, top = anchor.top
    if (left + r.width > W - 8) left = anchor.left - r.width - 8
    if (left < 8) { left = Math.max(8, Math.min(W - r.width - 8, anchor.left)); top = anchor.bottom + 6 }
    if (top + r.height > H - 8) top = Math.max(8, H - r.height - 8)
    setPos({ left, top })
  }, [anchor, mobile, item.key])
  useEffect(() => {
    if (mobile) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    const m = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    window.addEventListener('keydown', k); const t = setTimeout(() => window.addEventListener('mousedown', m))
    return () => { window.removeEventListener('keydown', k); window.removeEventListener('mousedown', m); clearTimeout(t) }
  }, [mobile, onClose])

  const body = <Body item={item} close={onClose} />
  if (mobile) return <Drawer open onClose={onClose} title={item.title} sub={TYPE_LABEL[item.type]}>{body}</Drawer>
  return createPortal(<><style>{POP_CSS}</style><div ref={ref} className="scal-pop" role="dialog" aria-label={item.title} style={{ left: pos?.left ?? -9999, top: pos?.top ?? 0, ['--dc' as string]: item.division ? `var(--div-${item.division})` : 'var(--text-3)' }}>
    <div className="ph2"><span className="bar" style={{ background: 'var(--dc)' }} /><div className="grow" style={{ minWidth: 0 }}><div className="strong" style={{ fontSize: 14, lineHeight: 1.35 }}>{item.title}</div><div className="row wrap gap8 mt4 xs faint"><span>{TYPE_LABEL[item.type].replace(/s$/, '')}</span>{item.division && <DivTag id={item.division} short />}</div></div><Btn variant="ghost" size="xs" icon="x" title="Close" onClick={onClose} /></div>
    {body}
  </div></>, document.body)
}

function Body({ item, close }: { item: CalItem; close: () => void }) {
  switch (item.ref.kind) {
    case 'session': return <SessionBody id={item.ref.id} item={item} close={close} />
    case 'experience': case 'deadline': return <ExperienceBody id={item.ref.id} deadline={item.ref.kind === 'deadline'} close={close} />
    case 'task': return <TaskBody id={item.ref.id} close={close} />
    case 'payment': return <PaymentBody item={item} close={close} />
  }
}
const Foot = ({ children }: { children: ReactNode }) => <div className="ft">{children}</div>

function SessionBody({ id, item, close }: { id: string; item: CalItem; close: () => void }) {
  const x = useDB(d => {
    const s = d.sessions.find(y => y.id === id); if (!s) return null
    return { s, loc: d.locations.find(l => l.id === s.locationId), coach: d.users.find(u => u.id === s.coachId), regs: d.registrations.filter(r => r.sessionId === id && r.status === 'registered').length, attended: d.attendance.filter(a => a.sessionId === id).length }
  }, [id])
  if (!x) return <div className="bd faint small">This session no longer exists.</div>
  const { s, loc, coach } = x
  const past = s.end < new Date().toISOString()
  const cancel = async () => {
    close()
    const ok = await confirm({ title: `Cancel ${s.title}?`, danger: true, confirmLabel: 'Cancel session', body: <p>{fmtDateTime(s.start)}. {x.regs ? `${plural(x.regs, 'registered person', 'registered people')} would need a cancellation notice (preview only, not sent).` : 'Nobody is registered.'} The session stays on the calendar, crossed out.</p> })
    if (ok) attempt(() => experiences.cancelSession(s.id), 'Session cancelled')
  }
  return <>
    <div className="bd">
      <KV items={[
        ['When', <span key="w">{fmtDate(dateInTz(s.start), { weekday: true })}, {timeInTz(s.start)} to {timeInTz(s.end)} <span className="faint">{fmtTzAbbr(s.start, ORG_TZ)}</span></span>],
        ['Where', <span key="l">{loc?.name ?? 'No location'}{loc && !loc.verified && <span className="faint"> (demo)</span>}</span>],
        ['Coach', coach?.name ?? 'Unassigned'],
        [past ? 'Attended' : 'Registered', s.capacity > 1 ? <div key="c" style={{ maxWidth: 200 }}><Capacity taken={past ? x.attended : x.regs} capacity={s.capacity} /></div> : (past ? x.attended : x.regs) ? '1' : 'Not yet'],
        ['Status', <span key="st" className="row gap8"><Status value={s.status} />{s.seriesId && <Badge plain>Repeats</Badge>}</span>],
      ]} />
      <div className="row gap8"><Verified v={{ verified: s.verified, fields: s.verified ? ['date', 'time', 'location'] : [], note: s.notes ?? (s.verified ? 'On the published schedule.' : 'Demo session.') }} compact /><span className="xs faint">{s.notes}</span></div>
    </div>
    <Foot><Btn size="sm" variant="primary" iconRight="chevron" onClick={() => { close(); navigate(item.href) }}>Open {s.kind === 'football' ? 'Football' : s.clientId ? 'client' : s.kind === 'academy' ? 'Academy' : 'Strength'}</Btn>
      {s.kind === 'fajr' && !past && s.status === 'scheduled' && <Btn size="sm" icon="qr" onClick={() => { close(); navigate(`/strength/checkin/${s.id}`) }}>Check-in</Btn>}
      {!past && s.status === 'scheduled' && <Btn size="sm" variant="ghost" perm="classes.write" onClick={() => void cancel()}>Cancel session</Btn>}</Foot>
  </>
}

function ExperienceBody({ id, deadline, close }: { id: string; deadline: boolean; close: () => void }) {
  const [local, setLocal] = useState(false)
  const x = useDB(d => {
    const e = d.experiences.find(y => y.id === id); if (!e) return null
    return { e, f: experiences.fill(e, d), lead: d.users.find(u => u.id === e.leadId), loc: d.locations.find(l => l.id === e.locationId), transports: d.transports.filter(t => t.experienceId === id).sort((a, b) => a.departAt.localeCompare(b.departAt)), apps: e.applicationRequired ? applications.capacity(e.id, d) : null }
  }, [id])
  if (!x) return <div className="bd faint small">This experience no longer exists.</div>
  const { e, f, lead, loc } = x
  const tz = e.timezone || ORG_TZ
  const foreign = tz !== ORG_TZ
  const showTz = local && foreign ? tz : ORG_TZ
  const now = new Date()
  const diffH = (tzOffset(tz, now) - tzOffset(ORG_TZ, now)) / 60
  const timed = e.startTime ? zonedToISO(e.startDate, e.startTime, tz) : undefined
  return <>
    <div className="bd">
      {deadline && <div className="callout warn"><Icon name="clock" /><div className="grow">Applications close <strong>{fmtDate(e.applicationDeadline, { weekday: true, year: true })}</strong> ({relDay(e.applicationDeadline!)}). {x.apps ? `${plural(x.apps.pending, 'application')} still waiting for a decision.` : ''}</div></div>}
      <KV items={[
        ['Dates', <span key="d">{fmtRange(e.startDate, e.endDate)}{foreign && <span className="faint"> (local)</span>}</span>],
        ...(timed ? [['Time', <span key="t">{timeInTz(timed, showTz)} <span className="faint">{fmtTzAbbr(timed, showTz)}</span></span>] as [ReactNode, ReactNode]] : []),
        ['Where', <span key="w">{loc?.name ?? e.destination}{loc && !loc.verified && <span className="faint"> (demo)</span>}</span>],
        ['Lead', lead?.name ?? 'Unassigned'],
        [e.applicationRequired ? 'Places' : 'Registered', <div key="c" style={{ maxWidth: 200 }}><Capacity taken={f.taken} capacity={f.capacity} /></div>],
        ['Status', <span key="s" className="row gap8"><Status value={e.status} />{e.publicStatusLabel && <Badge plain>{e.publicStatusLabel}</Badge>}</span>],
      ]} />
      <Verified v={e.verification} />
      {foreign && <div className="col gap8" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
        <Switch checked={local} onChange={setLocal} label={<span className="small">Show local time ({tz})</span>} />
        <div className="xs faint">{fmtTzAbbr(now.toISOString(), tz)} is {Math.abs(diffH)} hours {diffH >= 0 ? 'ahead of' : 'behind'} New York today. Calendar times elsewhere are Eastern.</div>
        {x.transports.length > 0 && <div className="col gap4">{x.transports.map(t => <div key={t.id} className="small row gap8" style={{ alignItems: 'flex-start' }}><Icon name={t.mode === 'flight' ? 'plane' : 'bus'} size={14} /><div className="grow" style={{ minWidth: 0 }}><div className="ellipsis">{t.label}</div><div className="xs faint">Departs {fmtDateTime(t.departAt, showTz)} {fmtTzAbbr(t.departAt, showTz)} · arrives {fmtDateTime(t.arriveAt, showTz)} {fmtTzAbbr(t.arriveAt, showTz)}</div></div></div>)}</div>}
      </div>}
    </div>
    <Foot><Btn size="sm" variant="primary" iconRight="chevron" onClick={() => { close(); navigate(`/experiences/${e.id}`) }}>Open experience</Btn>
      {e.applicationRequired && <Btn size="sm" onClick={() => { close(); navigate(`/applications?experience=${e.id}`) }}>Applications</Btn>}</Foot>
  </>
}

function TaskBody({ id, close }: { id: string; close: () => void }) {
  const x = useDB(d => { const t = d.tasks.find(y => y.id === id); return t ? { t, who: d.users.find(u => u.id === t.assigneeId) } : null }, [id])
  if (!x) return <div className="bd faint small">This task no longer exists.</div>
  const { t, who } = x
  return <>
    <div className="bd">
      <KV items={[['Due', <span key="d" style={t.dueDate && t.dueDate < new Date().toISOString().slice(0, 10) ? { color: 'var(--bad)' } : undefined}>{fmtDate(t.dueDate, { weekday: true })} · {relDay(t.dueDate!)}</span>], ['Assignee', who?.name ?? 'Unassigned'], ['Priority', <Status key="p" value={t.priority} />], ['Status', <Status key="s" value={t.status} />]]} />
      {t.description && <div className="small muted" style={{ lineHeight: 1.5 }}>{t.description}</div>}
      <div className="xs faint">Internal task. Never shown on the website.</div>
    </div>
    <Foot><Btn size="sm" variant="primary" icon="check" perm="tasks.write" onClick={() => { close(); const prev = t.status; if (attempt(() => { workspace.setTaskStatus(t.id, 'done'); return true })) toast('Task done', { action: { label: 'Undo', onClick: () => attempt(() => workspace.setTaskStatus(t.id, prev)) } }) }}>Mark done</Btn><Btn size="sm" onClick={() => { close(); navigate(`/operations?task=${t.id}`) }}>Open task</Btn></Foot>
  </>
}

function PaymentBody({ item, close }: { item: CalItem; close: () => void }) {
  const x = useDB(d => { const inv = d.invoices.find(i => i.id === item.ref.id); return inv ? { inv, c: d.contacts.find(c => c.id === inv.contactId), e: d.experiences.find(e => e.id === inv.experienceId) } : null }, [item.ref.id])
  if (!x) return <div className="bd faint small">This invoice no longer exists.</div>
  const { inv, c, e } = x
  const row = inv.schedule.find(s => s.id === item.ref.extra)
  return <>
    <div className="bd">
      <KV items={[['Invoice', inv.number], ['Who', fullName(c)], ['For', e?.title ?? '—'], ['Instalment', item.sub ?? '—'], ['Due', <span key="d" style={item.overdue ? { color: 'var(--bad)' } : undefined}>{fmtDate(item.startDate, { weekday: true })}{item.overdue ? ' · overdue' : ''}</span>], ...(row ? [['Scheduled', fmtMoney({ amount: row.amount, currency: inv.currency })] as [ReactNode, ReactNode]] : [])]} />
      <div className="row gap8"><Simulated>Demo invoice</Simulated><span className="xs faint">Reminders are prepared as previews. No card is charged.</span></div>
    </div>
    <Foot><Btn size="sm" variant="primary" iconRight="chevron" onClick={() => { close(); navigate(item.href) }}>Open in Finance</Btn></Foot>
  </>
}
