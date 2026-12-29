// Mobile-first event check-in: one large tap target per person; duplicates are refused by the service.
import { useState } from 'react'
import type { Experience } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, core } from '@/services'
import { Btn, Progress, Avatar, Callout, Seg, toast, attempt } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { fullName, timeInTz, today, cx } from '@/lib/format'
import { ContactPicker, tzAbbr } from '../shared'

const CSS = `
.xpc-search { position: sticky; top: calc(var(--top) + 6px); z-index: 4; background: var(--bg); padding: 6px 0 10px }
.xpc-search .input { height: 46px; font-size: 16px; padding-left: 38px } .xpc-search .input-wrap svg { left: 12px; width: 18px; height: 18px }
.xpc-list { display: flex; flex-direction: column; gap: 8px }
.xpc-p { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 64px; padding: 10px 14px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface); text-align: left; cursor: pointer; transition: background var(--t), border-color var(--t), transform .08s }
.xpc-p:active { transform: scale(.99) } .xpc-p:hover { border-color: var(--line-2) }
.xpc-p.in { background: var(--ok-soft); border-color: color-mix(in srgb, var(--ok) 30%, transparent) }
.xpc-p .nm { font-size: 15px; font-weight: 600 }
.xpc-tap { margin-left: auto; height: 40px; min-width: 104px; padding: 0 14px; border-radius: 999px; display: grid; place-items: center; font-weight: 600; font-size: 13.5px; background: var(--olive); color: #FBF8F1; flex: none }
.xpc-p.in .xpc-tap { background: transparent; color: var(--ok); border: 1px solid color-mix(in srgb, var(--ok) 35%, transparent) }
`

export function CheckInTab({ e }: { e: Experience }) {
  const [q, setQ] = useState('')
  const [show, setShow] = useState<'todo' | 'all'>('todo')
  const data = useDB(d => {
    const regs = d.registrations.filter(r => r.experienceId === e.id && r.status === 'registered')
    const att = d.attendance.filter(a => a.experienceId === e.id)
    return { people: regs.map(r => ({ r, c: d.contacts.find(c => c.id === r.contactId), a: att.find(a => a.contactId === r.contactId) })).sort((a, b) => fullName(a.c).localeCompare(fullName(b.c))), att, canCheck: core.can('classes.checkin', d) || core.can('experiences.write', d) }
  }, [e.id])
  const inCount = data.people.filter(p => p.a).length
  const list = data.people.filter(p => (show === 'all' || !p.a || q) && (!q || `${fullName(p.c)} ${p.c?.email}`.toLowerCase().includes(q.toLowerCase())))
  const isToday = e.startDate <= today() && e.endDate >= today()
  const check = (contactId: string, name: string) => {
    if (!data.canCheck) { toast("Your role can't check people in.", { tone: 'bad' }); return }
    try { experiences.checkInEvent(e.id, contactId); toast(`${name} checked in`) }
    catch (err) { toast(`${name} is already checked in. Duplicate prevented.`, { tone: 'info' }); void err }
  }
  const walkIn = (c: { id: string; firstName: string; lastName: string }) => {
    const st = attempt(() => experiences.register(e.id, c.id))
    if (st === 'registered') check(c.id, fullName(c))
    else if (st === 'waitlisted') toast(`${fullName(c)} added to the waitlist: the event is full.`, { tone: 'info' })
  }

  return <div className="col gap12" style={{ maxWidth: 720 }}>
    <style>{CSS}</style>
    <div className="panel"><div className="panel-b">
      <div className="row between"><span className="strong">{inCount} of {data.people.length} checked in</span><span className="xs faint">{tzAbbr(e.timezone, e.startDate)} · {isToday ? 'Today' : e.startDate > today() ? 'Event has not started' : 'Event has passed'}</span></div>
      <div className="mt8"><Progress value={inCount} max={data.people.length} /></div>
    </div></div>
    {!isToday && <Callout tone="info">{e.startDate > today() ? 'Check-in is usually done on the day. You can still practise here: every check-in is recorded once and a second tap is refused.' : 'This event has passed. Late check-ins are recorded with the current time.'}</Callout>}
    <div className="xpc-search">
      <div className="input-wrap"><Icon name="search" /><input className="input" value={q} onChange={ev => setQ(ev.target.value)} placeholder="Search by name" aria-label="Search by name" autoComplete="off" /></div>
      <div className="row mt8"><Seg value={show} onChange={setShow} options={[{ id: 'todo', label: `Not yet in · ${data.people.length - inCount}` }, { id: 'all', label: `Everyone · ${data.people.length}` }]} />{q && <Btn size="sm" variant="ghost" onClick={() => setQ('')}>Clear</Btn>}</div>
    </div>
    <div className="xpc-list">
      {list.map(p => <button key={p.r.id} type="button" className={cx('xpc-p', p.a && 'in')} onClick={() => check(p.r.contactId, fullName(p.c))} aria-label={p.a ? `${fullName(p.c)}, already checked in` : `Check in ${fullName(p.c)}`}>
        <Avatar name={fullName(p.c)} size="md" />
        <span style={{ minWidth: 0 }}><span className="nm ellipsis" style={{ display: 'block' }}>{fullName(p.c)}</span><span className="xs faint">{p.a ? `Checked in at ${timeInTz(p.a.at, e.timezone)}` : p.c?.city}</span></span>
        <span className="xpc-tap">{p.a ? <span className="row gap4"><Icon name="check" />In</span> : 'Check in'}</span>
      </button>)}
      {!list.length && <div className="panel"><div className="empty"><Icon name={q ? 'search' : 'checkCircle'} /><h4>{q ? 'Nobody by that name is registered' : data.people.length ? 'Everyone is checked in' : 'No registrations yet'}</h4>{q && <p>Add them as a walk-in below.</p>}</div></div>}
    </div>
    <div className="panel"><div className="panel-b"><div className="strong small mb8">Walk-in</div><ContactPicker onPick={c => walkIn(c)} exclude={data.people.map(p => p.r.contactId)} placeholder="Find a person to register and check in" /><div className="xs faint mt8">New people are added from Community first. Paid walk-ins are recorded as simulated payments in Finance.</div></div></div>
  </div>
}
