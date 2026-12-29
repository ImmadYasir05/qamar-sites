// Create a class or session (experiences.createSessions) or a one-off or recurring event (experiences.createExperience).
import { useMemo, useState } from 'react'
import type { DivisionId, Session } from '@/data/types'
import { useDB, getDB } from '@/data/db'
import { experiences } from '@/services'
import { Modal, Btn, Field, Seg, Switch, Callout, UserSelect, attempt, toast } from '@/ui/kit'
import { navigate } from '@/lib/router'
import { addDays, diffDays, fmtDate, timeInTz, weekday, weekdayName, zonedToISO, plural } from '@/lib/format'

const KINDS: { id: Session['kind']; label: string; division: DivisionId; title: string; cap: number; mins: number }[] = [
  { id: 'fajr', label: 'Fajr Move Club class', division: 'strength', title: 'Fajr Move Club', cap: 30, mins: 60 },
  { id: 'training', label: 'Coaching session', division: 'strength', title: 'Coaching check-in', cap: 1, mins: 45 },
  { id: 'consultation', label: 'Consultation call', division: 'strength', title: 'Consultation call', cap: 1, mins: 30 },
  { id: 'football', label: 'Football training', division: 'strikers', title: 'Soul Strikers training', cap: 36, mins: 90 },
  { id: 'academy', label: 'Academy class', division: 'academy', title: 'Academy class', cap: 20, mins: 90 },
]
const DIVS: { id: DivisionId; name: string }[] = [{ id: 'soul', name: 'Sahra & Soul' }, { id: 'strength', name: 'Sahra & Strength' }, { id: 'strikers', name: 'Soul Strikers FC' }, { id: 'academy', name: 'Sahra Academy' }]
const addMin = (t: string, m: number) => { const [h, mm] = t.split(':').map(Number); const x = Math.min(23 * 60 + 59, h * 60 + mm + m); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}` }

/** Dates a weekly rule produces, mirroring experiences.createSessions so conflicts can be checked before saving. */
function occurrences(date: string, repeat: boolean, weekdays: number[], interval: number, until: string) {
  if (!repeat) return [date]
  const wds = weekdays.length ? weekdays : [weekday(date)]
  const out: string[] = []
  for (let d = date; d <= until && out.length < 120; d = addDays(d, 1)) {
    if (!wds.includes(weekday(d))) continue
    if (Math.floor(diffDays(d, date) / 7) % interval !== 0) continue
    out.push(d)
  }
  return out
}

export function CreateModal({ date, time, onClose, onCreated }: { date: string; time?: string; onClose: () => void; onCreated?: (date: string) => void }) {
  const [mode, setMode] = useState<'session' | 'event'>('session')
  const locations = useDB(d => d.locations.filter(l => l.kind !== 'destination'))
  const start0 = time ?? '18:30'
  const [s, setS] = useState({ kind: 'fajr' as Session['kind'], title: 'Fajr Move Club', locationId: 'loc_mic', date, start: time ?? '06:30', end: addMin(time ?? '06:30', 60), capacity: 30, coachId: getDB().settings.currentUserId as string | undefined })
  const [e, setE] = useState({ title: '', division: 'soul' as DivisionId, category: 'Community', locationId: 'loc_hall', date, start: start0, end: addMin(start0, 120), capacity: 40, isFree: true, price: 0 })
  const [rep, setRep] = useState({ on: false, weekdays: [] as number[], interval: 1, until: addDays(date, 56) })
  const cur = mode === 'session' ? s : e

  const dates = useMemo(() => occurrences(cur.date, rep.on, rep.weekdays, rep.interval, rep.until), [cur.date, rep])
  const clashes = useMemo(() => {
    const out: { date: string; label: string }[] = []
    for (const dt of dates) {
      const a = zonedToISO(dt, cur.start), b = zonedToISO(dt, cur.end)
      for (const x of experiences.sessionConflicts(a, b, cur.locationId)) out.push({ date: dt, label: `${x.title} at ${timeInTz(x.start)}` })
      for (const x of experiences.conflicts({ start: dt, end: dt, locationId: cur.locationId })) if (!x.href.startsWith('/calendar')) out.push({ date: dt, label: x.label })
    }
    return out
  }, [dates, cur.start, cur.end, cur.locationId])
  const badTime = cur.end <= cur.start

  const recurrence = rep.on ? { freq: 'weekly' as const, interval: rep.interval, byWeekday: rep.weekdays.length ? rep.weekdays : undefined, until: rep.until } : undefined
  const save = () => {
    if (badTime) return
    if (mode === 'session') {
      const ids = attempt(() => experiences.createSessions({ kind: s.kind, division: KINDS.find(k => k.id === s.kind)!.division, title: s.title.trim() || KINDS.find(k => k.id === s.kind)!.title, locationId: s.locationId, date: s.date, start: s.start, end: s.end, capacity: Number(s.capacity) || 1, coachId: s.coachId, recurrence }))
      if (ids) { toast(`${plural(ids.length, 'session')} added to the calendar. Not published to the website.`); onCreated?.(s.date); onClose() }
    } else {
      if (!e.title.trim()) return
      const loc = locations.find(l => l.id === e.locationId)
      const x = attempt(() => experiences.createExperience({ type: 'event', division: e.division, title: e.title.trim(), status: 'draft', category: e.category, destination: loc?.city ?? '', locationId: e.locationId, timezone: 'America/New_York', startDate: e.date, endDate: e.date, startTime: e.start, endTime: e.end, capacity: Number(e.capacity) || 1, applicationRequired: false, isFree: e.isFree, price: e.isFree ? undefined : { amount: Math.round(Number(e.price) * 100), currency: 'USD' }, waitlistEnabled: true, summary: '', description: '', facilitatorIds: [], leadId: getDB().settings.currentUserId, recurrence }))
      if (x) { toast(rep.on ? 'Recurring event created as drafts' : 'Event created as a draft', { action: { label: 'Open', onClick: () => navigate(`/experiences/${x.id}`) } }); onCreated?.(e.date); onClose() }
    }
  }

  const repeatUI = <div className="full col gap8">
    <Switch checked={rep.on} onChange={v => setRep({ ...rep, on: v })} label="Repeats weekly" />
    {rep.on && <div className="row wrap gap12">
      <div className="row wrap gap4">{[0, 1, 2, 3, 4, 5, 6].map(w => <button key={w} type="button" className="chip" style={{ cursor: 'pointer' }} aria-pressed={rep.weekdays.includes(w)} onClick={() => setRep({ ...rep, weekdays: rep.weekdays.includes(w) ? rep.weekdays.filter(x => x !== w) : [...rep.weekdays, w] })}>{weekdayName(w)}</button>)}</div>
      <label className="row small">Every <select className="select sm" style={{ width: 64 }} value={rep.interval} onChange={ev => setRep({ ...rep, interval: Number(ev.target.value) })}><option value={1}>1</option><option value={2}>2</option><option value={4}>4</option></select> week(s) until <input type="date" className="input sm" style={{ width: 140 }} value={rep.until} min={cur.date} onChange={ev => setRep({ ...rep, until: ev.target.value })} /></label>
      <span className="xs faint">{plural(dates.length, 'date')}{dates.length ? `, ${fmtDate(dates[0])} to ${fmtDate(dates[dates.length - 1])}` : ''}{!rep.weekdays.length ? ` · on ${weekdayName(weekday(cur.date))}s` : ''}</span>
    </div>}
  </div>

  return <Modal open onClose={onClose} size="wide" title={mode === 'session' ? 'New class or session' : 'New event'} sub="Fictional demonstration record. Times are Eastern (America/New_York)."
    footer={<><span className="faint small grow">{mode === 'event' ? 'Events are created as drafts. Publishing is a separate step.' : 'Sessions appear on the internal calendar only.'}</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm={mode === 'session' ? 'classes.write' : 'experiences.write'} disabled={badTime || (mode === 'event' && !e.title.trim())} onClick={save}>{mode === 'session' ? (dates.length > 1 ? `Create ${dates.length} sessions` : 'Create session') : 'Create draft'}</Btn></>}>
    <div className="mb16"><Seg label="What to create" value={mode} onChange={setMode} options={[{ id: 'session', label: 'Class or session' }, { id: 'event', label: 'Event' }]} /></div>
    {mode === 'session' ? <div className="form-grid">
      <Field label="Type"><select className="select" value={s.kind} onChange={ev => { const k = KINDS.find(x => x.id === ev.target.value)!; setS({ ...s, kind: k.id, title: k.title, capacity: k.cap, end: addMin(s.start, k.mins), locationId: k.id === 'football' ? 'loc_turf' : k.id === 'consultation' ? 'loc_online' : s.locationId }) }}>{KINDS.map(k => <option key={k.id} value={k.id}>{k.label}</option>)}</select></Field>
      <Field label="Title"><input className="input" value={s.title} onChange={ev => setS({ ...s, title: ev.target.value })} /></Field>
      <Field label="Location"><select className="select" value={s.locationId} onChange={ev => setS({ ...s, locationId: ev.target.value })}>{locations.map(l => <option key={l.id} value={l.id}>{l.name}{l.verified ? '' : ' (demo)'}</option>)}</select></Field>
      <Field label="Coach or lead"><UserSelect className="select" value={s.coachId} onChange={v => setS({ ...s, coachId: v })} /></Field>
      <Field label="Date"><input type="date" className="input" value={s.date} onChange={ev => setS({ ...s, date: ev.target.value })} /></Field>
      <Field label="Capacity"><input type="number" min={1} className="input" value={s.capacity} onChange={ev => setS({ ...s, capacity: Number(ev.target.value) })} /></Field>
      <Field label="Starts"><input type="time" className="input" step={900} value={s.start} onChange={ev => setS({ ...s, start: ev.target.value })} /></Field>
      <Field label="Ends" error={badTime ? 'Ends before it starts' : ''}><input type="time" className="input" step={900} value={s.end} onChange={ev => setS({ ...s, end: ev.target.value })} /></Field>
      {repeatUI}
    </div> : <div className="form-grid">
      <Field label="Title" className="full"><input className="input" value={e.title} onChange={ev => setE({ ...e, title: ev.target.value })} placeholder="e.g. Sisters' hike and halaqa" data-autofocus /></Field>
      <Field label="Division"><select className="select" value={e.division} onChange={ev => setE({ ...e, division: ev.target.value as DivisionId })}>{DIVS.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
      <Field label="Category"><select className="select" value={e.category} onChange={ev => setE({ ...e, category: ev.target.value })}>{['Community', 'Workshop', 'Community walk', 'Day retreat', 'Class', 'Fundraiser'].map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Location"><select className="select" value={e.locationId} onChange={ev => setE({ ...e, locationId: ev.target.value })}>{locations.map(l => <option key={l.id} value={l.id}>{l.name}{l.verified ? '' : ' (demo)'}</option>)}</select></Field>
      <Field label="Date"><input type="date" className="input" value={e.date} onChange={ev => setE({ ...e, date: ev.target.value })} /></Field>
      <Field label="Starts"><input type="time" className="input" step={900} value={e.start} onChange={ev => setE({ ...e, start: ev.target.value })} /></Field>
      <Field label="Ends" error={badTime ? 'Ends before it starts' : ''}><input type="time" className="input" step={900} value={e.end} onChange={ev => setE({ ...e, end: ev.target.value })} /></Field>
      <Field label="Capacity"><input type="number" min={1} className="input" value={e.capacity} onChange={ev => setE({ ...e, capacity: Number(ev.target.value) })} /></Field>
      <Field label="Price"><div className="row"><Switch checked={e.isFree} onChange={v => setE({ ...e, isFree: v })} label="Free" />{!e.isFree && <input className="input" type="number" min={0} style={{ width: 110 }} value={e.price} onChange={ev => setE({ ...e, price: Number(ev.target.value) })} aria-label="Price in USD" />}</div></Field>
      {repeatUI}
    </div>}
    {clashes.length > 0 && <div className="mt12"><Callout tone="warn"><strong>{plural(new Set(clashes.map(c => c.date)).size, 'date')} may clash at this location.</strong> {clashes.slice(0, 4).map(c => `${fmtDate(c.date)}: ${c.label}`).join(' · ')}{clashes.length > 4 ? ` and ${clashes.length - 4} more` : ''}. You can still create it.</Callout></div>}
  </Modal>
}
