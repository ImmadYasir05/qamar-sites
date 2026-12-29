import type { Experience, Money } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, finance, core } from '@/services'
import { Panel, Capacity, Progress, Badge, Avatar, KV, Btn, Callout, Stat } from '@/ui/kit'
import { HBars } from '@/ui/charts'
import { Icon } from '@/ui/icons'
import { setQuery } from '@/lib/router'
import { fmtDate, fmtMoney, fmtMoneyList, byCurrency, relDay, today, dateInTz, fmtPct, plural } from '@/lib/format'
import { tzLabel, daysUntil, clock, orgEquivalent, inDays } from '../shared'

const DEMO_CANDIDATES: { key: string; label: string }[] = [
  { key: 'capacity', label: 'Capacity' }, { key: 'price', label: 'Price' }, { key: 'deposit', label: 'Deposit' }, { key: 'deadline', label: 'Application deadline' },
]

export function OverviewTab({ e }: { e: Experience }) {
  const isEvent = e.type === 'event'
  const data = useDB(d => {
    const fill = experiences.fill(e, d)
    const pars = d.participants.filter(p => p.experienceId === e.id && p.status !== 'cancelled')
    const items = pars.flatMap(p => p.checklist)
    const labels = [...new Set(items.map(i => i.label))]
    const checklist = labels.map(label => { const l = items.filter(i => i.label === label); return { label, done: l.filter(i => i.done).length, total: l.length } })
    const tasks = d.tasks.filter(t => t.related?.type === 'experience' && t.related.id === e.id)
    const openTasks = tasks.filter(t => t.status !== 'done').sort((a, b) => (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'))
    const invs = d.invoices.filter(i => i.experienceId === e.id && i.status !== 'void' && i.status !== 'draft')
    const due = new Map<string, { label: string; count: number; amounts: Money[]; overdue: boolean }>()
    for (const inv of invs) for (const s of finance.scheduleState(inv, d)) if (!s.paid) {
      const k = `${s.due}|${s.label}`
      const g = due.get(k) ?? { label: s.label, count: 0, amounts: [], overdue: s.overdue }
      g.count++; g.amounts.push({ amount: s.amount - s.covered, currency: inv.currency }); due.set(k, g)
    }
    const facs = e.facilitatorIds.map(id => d.facilitators.find(f => f.id === id)).filter(Boolean)
    const loc = d.locations.find(l => l.id === e.locationId)
    const checkedIn = d.attendance.filter(a => a.experienceId === e.id).length
    const confirmed = pars.filter(p => p.status === 'confirmed' || p.status === 'attended').length
    const awaitingPay = pars.filter(p => p.status === 'pending-payment').length
    return { fill, pars, items, checklist, tasks, openTasks, due: [...due.entries()].map(([k, v]) => ({ date: k.split('|')[0], ...v })), facs, loc, checkedIn, confirmed, awaitingPay, canFinance: core.can('finance.read', d) }
  }, [e.id])
  const { fill } = data
  const doneItems = data.items.filter(i => i.done).length
  const doneTasks = data.tasks.filter(t => t.status === 'done').length
  const v = e.verification
  const fieldsText = v.fields.join(' ').toLowerCase()
  const demoValues = DEMO_CANDIDATES.filter(c => (c.key !== 'deadline' || e.applicationDeadline) && (c.key !== 'deposit' || e.deposit) && (c.key !== 'price' || e.price) && !fieldsText.includes(c.key))

  const keyDates: { date: string; label: React.ReactNode; tone?: 'bad' | 'warn'; icon: string }[] = []
  if (e.applicationRequired && e.applicationDeadline) keyDates.push({ date: e.applicationDeadline, label: 'Applications close', icon: 'file', })
  if (data.canFinance) for (const g of data.due) keyDates.push({ date: g.date, icon: 'wallet', tone: g.overdue ? 'bad' : undefined, label: <>{g.label} due · {plural(g.count, 'invoice')} · <span className="tnum">{fmtMoneyList(byCurrency(g.amounts))}</span></> })
  keyDates.push({ date: e.startDate, label: isEvent ? `Event day${e.startTime ? `, ${clock(e.startTime)}` : ''}` : 'Arrival', icon: 'plane' })
  if (e.endDate !== e.startDate) keyDates.push({ date: e.endDate, label: 'Departure', icon: 'flag' })
  keyDates.sort((a, b) => a.date.localeCompare(b.date))

  return <div className="grid g-main">
    <div className="col gap16">
      <div className="stats">
        {isEvent ? <>
          <Stat label="Registered" value={<span className="tnum">{fill.taken}<span className="faint" style={{ fontSize: 14 }}> / {fill.capacity}</span></span>} hint={<div className="mt4"><Capacity taken={fill.taken} capacity={fill.capacity} compact /></div>} onClick={() => setQuery({ tab: 'registrations' })} />
          <Stat label="Waitlist" value={fill.waitlist} hint={e.waitlistEnabled ? 'Moves up automatically on cancellation' : 'Waitlist off'} />
          <Stat label="Checked in" value={data.checkedIn} hint={fill.taken ? fmtPct(data.checkedIn / Math.max(1, fill.taken)) + ' of registered' : undefined} onClick={() => setQuery({ tab: 'checkin' })} />
          <Stat label="When" value={<span style={{ fontSize: 17 }}>{relDay(e.startDate)}</span>} hint={daysUntil(e)} />
        </> : <>
          <Stat label="Places taken" value={<span className="tnum">{fill.taken}<span className="faint" style={{ fontSize: 14 }}> / {fill.capacity}</span></span>} hint={<div className="mt4"><Capacity taken={fill.taken} capacity={fill.capacity} compact /></div>} onClick={() => setQuery({ tab: 'participants' })} />
          <Stat label="Confirmed" value={data.confirmed} hint={data.awaitingPay ? `${data.awaitingPay} awaiting payment` : 'All paid up'} onClick={() => setQuery({ tab: 'participants' })} />
          <Stat label="Applications to review" value={fill.pending} hint={fill.pending ? 'Open the Applications tab' : 'Nothing waiting'} onClick={() => setQuery({ tab: 'applications' })} />
          <Stat label="Waitlist" value={fill.waitlist} hint={daysUntil(e)} />
        </>}
      </div>

      {!isEvent && <Panel title="Operational progress" sub="Preparation checklists across confirmed participants, and tasks linked to this retreat" actions={<Btn size="sm" variant="ghost" iconRight="chevron" onClick={() => setQuery({ tab: 'participants' })}>Participants</Btn>}>
        {data.items.length ? <>
          <div className="row between small"><span className="strong">Preparation checklists</span><span className="tnum muted">{doneItems} of {data.items.length} items · {fmtPct(doneItems / data.items.length)}</span></div>
          <div className="mt4"><Progress value={doneItems} max={data.items.length} /></div>
          <div className="mt12"><HBars rows={data.checklist.map(c => ({ label: c.label, value: c.done, note: `/ ${c.total}`, color: c.done === c.total ? 'var(--ok)' : undefined }))} max={Math.max(1, ...data.checklist.map(c => c.total))} /></div>
        </> : <div className="small faint">No participants yet. Checklists start when an application is accepted.</div>}
        <hr />
        <div className="row between small"><span className="strong">Tasks</span><span className="tnum muted">{doneTasks} of {data.tasks.length} done</span></div>
        <div className="mt4"><Progress value={doneTasks} max={data.tasks.length} /></div>
        {data.openTasks.length > 0 && <div className="mt8 divide">{data.openTasks.slice(0, 4).map(t => <button key={t.id} type="button" className="list-row" style={{ padding: '7px 0' }} onClick={() => setQuery({ tab: 'tasks' })}>
          <Icon name={t.status === 'blocked' ? 'warn' : 'checks'} style={{ color: t.status === 'blocked' ? 'var(--bad)' : 'var(--text-3)' }} />
          <span className="grow ellipsis">{t.title}</span>
          {t.status === 'blocked' && <Badge tone="bad">Blocked</Badge>}
          {t.dueDate && <span className="xs tnum" style={{ color: t.dueDate < today() ? 'var(--bad)' : 'var(--text-3)' }}>{relDay(t.dueDate)}</span>}
        </button>)}</div>}
      </Panel>}

      <Panel title="Key dates" sub={`Shown as calendar dates in ${tzLabel(e.timezone, e.startDate)}`}>
        <div className="divide">{keyDates.map((k, i) => <div key={i} className="row gap12" style={{ padding: '8px 0' }}>
          <Icon name={k.icon} style={{ color: k.tone === 'bad' ? 'var(--bad)' : 'var(--text-3)' }} />
          <span className="tnum strong" style={{ width: 100, flex: 'none' }}>{fmtDate(k.date, { year: true })}</span>
          <span className="grow small">{k.label}</span>
          {k.tone === 'bad' ? <Badge tone="bad">Overdue</Badge> : <span className="xs faint">{inDays(k.date)}</span>}
        </div>)}</div>
        {!data.canFinance && !isEvent && <div className="xs faint mt8">Payment due dates are hidden for your role (needs finance.read).</div>}
      </Panel>

      <Panel title="About">
        <p className="prose strong" style={{ fontWeight: 500 }}>{e.summary}</p>
        {e.description && <div className="prose muted mt8" style={{ whiteSpace: 'pre-wrap' }}>{e.description}</div>}
        <div className="mt16"><KV items={[
          ['Category', e.category],
          ['Destination', <>{e.destination}{data.loc && <span className="faint"> · {data.loc.name}</span>}</>],
          ['Local time zone', <>{tzLabel(e.timezone, e.startDate)}{e.startTime && orgEquivalent(e.startDate, e.startTime, e.timezone) && <span className="faint"> · {clock(e.startTime)} local is {orgEquivalent(e.startDate, e.startTime, e.timezone)}</span>}</>],
          ['Admission', e.applicationRequired ? <>By application{e.applicationDeadline && <> · closes {fmtDate(e.applicationDeadline, { year: true })}</>}</> : 'Open registration'],
          ['Price', e.isFree ? 'Free' : e.price ? <>{fmtMoney(e.price)}{e.deposit && <> · {fmtMoney(e.deposit)} deposit</>} {!fieldsText.includes('price') && <Badge tone="gold" plain>Demo price</Badge>}</> : '—'],
          ['Waitlist', e.waitlistEnabled ? 'On when full' : 'Off'],
          ['Itinerary', e.type === 'event' ? '—' : e.itineraryStatus === 'published' ? <Badge tone="ok">Published to participants</Badge> : <Badge>Draft</Badge>],
        ]} /></div>
      </Panel>
    </div>

    <div className="col gap16">
      <Panel title={v.verified ? 'Verified public facts' : 'Demonstration record'} actions={<Icon name={v.verified ? 'checkCircle' : 'info'} style={{ color: v.verified ? 'var(--ok)' : 'var(--warn)' }} />}>
        {v.verified ? <>
          <div className="xp-section">Checked on the public site</div>
          {v.fields.map(f => <div key={f} className="xp-fact"><Icon name="check" style={{ color: 'var(--ok)' }} /><span style={{ textTransform: 'capitalize' }}>{f}</span></div>)}
          <div className="xs faint mt8">Source: {v.source?.replace(/^https?:\/\//, '')}{v.checkedAt && <> · checked {fmtDate(dateInTz(v.checkedAt), { year: true })}</>}</div>
          {demoValues.length > 0 && <><div className="xp-section mt16">Demo values</div>
            {demoValues.map(c => <div key={c.key} className="xp-fact"><Icon name="info" style={{ color: 'var(--warn)' }} /><span>{c.label}<span className="faint"> · not published on the site</span></span></div>)}
            <div className="xp-fact"><Icon name="info" style={{ color: 'var(--warn)' }} /><span>Participants, payments, rooms and itinerary<span className="faint"> · fictional records</span></span></div></>}
          {v.note && <div className="mt12"><Callout>{v.note}</Callout></div>}
        </> : <div className="small muted">{v.note ?? 'Fictional demonstration experience.'} Dates, prices and people here are not taken from sahraandsoul.com.</div>}
      </Panel>

      <Panel title="Facilitators" sub={`${data.facs.length} on this ${isEvent ? 'event' : 'retreat'}`}>
        {data.facs.length ? <div className="col gap12">{data.facs.map(f => <div key={f!.id} className="row gap8"><Avatar name={f!.name} tone={f!.fictional ? undefined : 'rust'} size="md" /><div className="grow"><div className="strong">{f!.name}</div><div className="xs faint">{f!.role}</div></div></div>)}</div>
          : <div className="small faint">No facilitators assigned. Add them in Edit details.</div>}
      </Panel>

      {!isEvent && <Panel title="Participant mix">
        <KV items={[
          ['Confirmed', data.confirmed],
          ['Awaiting payment', data.awaitingPay],
          ['Portal active', data.pars.filter(p => p.portalAccess === 'active').length],
          ['Room assigned', `${data.pars.filter(p => p.roomId).length} of ${data.pars.length}`],
          ['On group transport', `${data.pars.filter(p => p.transportIds.length).length} of ${data.pars.length}`],
        ]} />
      </Panel>}
    </div>
  </div>
}
