// Drag-and-drop rescheduling: confirm what changes, who is affected and what clashes, then offer undo.
import { getDB } from '@/data/db'
import { core, experiences } from '@/services'
import { confirm, toast, attempt } from '@/ui/kit'
import { fmtDateTime, fmtDate, fmtRange, addDays, diffDays, minutesInTz, zonedToISO, plural, ORG_TZ } from '@/lib/format'
import type { CalItem } from './items'
import { hhmm } from './items'

export type DropTarget = { date: string; minutes?: number }

function Diff({ from, to }: { from: string; to: string }) {
  return <div style={{ display: 'grid', gridTemplateColumns: '60px minmax(0,1fr)', gap: '4px 10px', fontSize: 13, margin: '4px 0 10px' }}>
    <span className="faint">Was</span><span style={{ textDecoration: 'line-through', color: 'var(--text-3)' }}>{from}</span>
    <span className="faint">Now</span><strong>{to}</strong>
  </div>
}
function Clashes({ list }: { list: string[] }) {
  if (!list.length) return <p className="small" style={{ color: 'var(--ok)' }}>No clashes found at this location or for this lead.</p>
  return <div className="callout warn" style={{ marginTop: 6 }}><div><strong>{plural(list.length, 'possible clash', 'possible clashes')}:</strong> {list.slice(0, 4).join(' · ')}{list.length > 4 ? ` and ${list.length - 4} more` : ''}</div></div>
}

export async function rescheduleItem(item: CalItem, target: DropTarget) {
  const d = getDB()
  if (item.ref.kind === 'session') {
    const s = d.sessions.find(x => x.id === item.ref.id); if (!s) return
    if (!core.can('classes.write')) { toast("Your role can't move sessions (needs classes.write).", { tone: 'bad' }); return }
    const mins = target.minutes ?? minutesInTz(s.start)
    const newStart = zonedToISO(target.date, hhmm(mins))
    if (newStart === s.start) return
    const dur = new Date(s.end).getTime() - new Date(s.start).getTime()
    const newEnd = new Date(new Date(newStart).getTime() + dur).toISOString()
    const regs = d.registrations.filter(r => r.sessionId === s.id && r.status === 'registered').length
    const clash = experiences.sessionConflicts(newStart, newEnd, s.locationId, s.id).map(x => `${x.title} ${fmtDateTime(x.start)}`)
    const coach = s.coachId ? d.sessions.filter(x => x.id !== s.id && x.status !== 'cancelled' && x.coachId === s.coachId && x.start < newEnd && x.end > newStart && !clash.includes(`${x.title} ${fmtDateTime(x.start)}`)).map(x => `${x.title} (same coach) ${fmtDateTime(x.start)}`) : []
    const ok = await confirm({ title: `Move ${s.title}?`, confirmLabel: 'Move session', body: <>
      <Diff from={fmtDateTime(s.start)} to={fmtDateTime(newStart)} />
      <p>{regs ? <><strong>{plural(regs, 'registered person', 'registered people')}</strong> would need a change notice. It is prepared as a preview only, not sent.</> : 'Nobody is registered yet.'}</p>
      <Clashes list={[...clash, ...coach]} />
    </> })
    if (!ok) return
    const old = s.start
    if (attempt(() => experiences.rescheduleSession(s.id, newStart)) === undefined) return
    toast(`${s.title} moved to ${fmtDateTime(newStart)}`, { action: { label: 'Undo', onClick: () => attempt(() => experiences.rescheduleSession(s.id, old), 'Move undone') } })
    return
  }
  if (item.ref.kind !== 'experience') return
  const e = d.experiences.find(x => x.id === item.ref.id); if (!e) return
  if (!core.can('experiences.write')) { toast("Your role can't move experiences (needs experiences.write).", { tone: 'bad' }); return }
  const len = diffDays(e.endDate, e.startDate)
  const f = experiences.fill(e)
  const people = f.taken + (e.applicationRequired ? f.pending : 0)
  const keepTime = target.minutes === undefined || !e.startTime || (e.timezone || ORG_TZ) !== ORG_TZ
  const newStartTime = keepTime ? e.startTime : hhmm(target.minutes!)
  if (target.date === e.startDate && newStartTime === e.startTime) return
  const newEnd = addDays(target.date, len)
  const durMin = e.startTime && e.endTime ? (Number(e.endTime.slice(0, 2)) * 60 + Number(e.endTime.slice(3, 5))) - (Number(e.startTime.slice(0, 2)) * 60 + Number(e.startTime.slice(3, 5))) : 0
  const newEndTime = newStartTime && e.endTime ? hhmm(Math.min(23 * 60 + 59, (Number(newStartTime.slice(0, 2)) * 60 + Number(newStartTime.slice(3, 5))) + Math.max(30, durMin))) : e.endTime
  const clash = experiences.conflicts({ start: target.date, end: newEnd, locationId: e.locationId, leadId: e.leadId, excludeId: e.id }).map(c => `${c.label} (${c.when.includes('T') ? fmtDateTime(c.when) : c.when})`)
  const label = (sd: string, ed: string, st?: string) => len ? fmtRange(sd, ed) : `${fmtDate(sd, { weekday: true, year: true })}${st ? `, ${st}` : ''}`
  const material = len > 0 || e.status === 'published'
  const ok = await confirm({ title: `Move ${e.title}?`, confirmLabel: len > 0 ? 'Move retreat dates' : 'Move event', danger: len > 0, body: <>
    <Diff from={label(e.startDate, e.endDate, e.startTime)} to={label(target.date, newEnd, newStartTime)} />
    {material && <p><strong>This is a material change.</strong> {len > 0 ? 'Participants, flights and transport, rooms, itinerary days and the website listing would all need updating. Itinerary days and transport are not moved automatically.' : 'The event is published: the website listing and anyone registered would see the new time once the change is published.'}</p>}
    <p className="mt8">{people ? <><strong>{plural(people, 'person', 'people')}</strong> {e.applicationRequired ? 'accepted or awaiting a decision' : 'registered'} would need a change notice (preview only, not sent).</> : 'Nobody is registered yet.'}</p>
    {e.timezone !== ORG_TZ && <p className="small muted mt8">Dates are local to {e.destination} ({e.timezone}).</p>}
    <Clashes list={clash} />
  </> })
  if (!ok) return
  const prev = { startDate: e.startDate, endDate: e.endDate, startTime: e.startTime, endTime: e.endTime }
  const done = keepTime
    ? attempt(() => { experiences.rescheduleExperience(e.id, target.date); return true })
    : attempt(() => { experiences.updateExperience(e.id, { startDate: target.date, endDate: newEnd, startTime: newStartTime, endTime: newEndTime }); return true })
  if (!done) return
  toast(`${e.title} moved to ${label(target.date, newEnd, newStartTime)}`, { action: { label: 'Undo', onClick: () => attempt(() => keepTime ? experiences.rescheduleExperience(e.id, prev.startDate) : experiences.updateExperience(e.id, prev), 'Move undone') } })
}
