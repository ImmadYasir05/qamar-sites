import { useState } from 'react'
import type { Contact, Experience, Registration } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, core } from '@/services'
import { Btn, Status, Seg, DataTable, Capacity, Callout, When, Panel, Empty, attempt, confirm, toast, type Column } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { fullName } from '@/lib/format'
import { ContactPicker } from '../shared'

type Filter = 'registered' | 'waitlisted' | 'cancelled' | 'all'
type Row = { r: Registration; c?: Contact; checkedIn: boolean; pos?: number }

export function RegistrationsTab({ e }: { e: Experience }) {
  const [filter, setFilter] = useState<Filter>('registered')
  const data = useDB(d => {
    const regs = d.registrations.filter(r => r.experienceId === e.id)
    const wl = regs.filter(r => r.status === 'waitlisted').sort((a, b) => a.at.localeCompare(b.at))
    const rows: Row[] = regs.map(r => ({ r, c: d.contacts.find(c => c.id === r.contactId), checkedIn: d.attendance.some(a => a.experienceId === e.id && a.contactId === r.contactId), pos: r.status === 'waitlisted' ? wl.indexOf(r) + 1 : undefined }))
    return { rows, fill: experiences.fill(e, d), canWrite: core.can('experiences.write', d) }
  }, [e.id])
  const { fill } = data
  const rows = data.rows.filter(x => filter === 'all' || x.r.status === filter).sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0) || fullName(a.c).localeCompare(fullName(b.c)))
  const closed = e.status === 'cancelled' || experiences.phase(e) === 'completed'

  const add = (c: Contact) => {
    const st = attempt(() => experiences.register(e.id, c.id))
    if (st) toast(st === 'registered' ? `${fullName(c)} registered. Confirmation email is a preview only.` : `${e.title} is full: ${fullName(c)} added to the waitlist.`)
  }
  const cancel = async (x: Row) => {
    const next = x.r.status === 'registered' ? data.rows.filter(y => y.r.status === 'waitlisted').sort((a, b) => (a.pos ?? 0) - (b.pos ?? 0))[0] : undefined
    if (!await confirm({ title: `Cancel ${fullName(x.c)}'s registration?`, danger: true, confirmLabel: 'Cancel registration', cancelLabel: 'Keep',
      body: <>{next ? <>{fullName(next.c)} is first on the waitlist and moves into the freed place.</> : 'The place is released.'} Any refund is handled separately in Finance. Emails are previews only.</> })) return
    if (attempt(() => { experiences.cancelRegistration(x.r.id); return true })) toast(next ? `Registration cancelled. ${fullName(next.c)} moved from the waitlist.` : 'Registration cancelled and the place released.')
  }

  const columns: Column<Row>[] = [
    { key: 'who', header: 'Person', sort: x => fullName(x.c), render: x => <ContactLink id={x.r.contactId} sub={x.c?.city} /> },
    { key: 'st', header: 'Status', sort: x => x.r.status, render: x => <span className="row gap8"><Status value={x.r.status} label={x.r.status === 'waitlisted' ? `Waitlist #${x.pos}` : undefined} />{x.checkedIn && <span className="xs" style={{ color: 'var(--ok)' }}><Icon name="checkCircle" size={12} style={{ verticalAlign: -2 }} /> Checked in</span>}</span> },
    { key: 'at', header: 'Registered', sort: x => x.r.at, render: x => <span className="small"><When iso={x.r.at} /></span> },
    { key: 'src', header: 'Source', sort: x => x.r.source, render: x => <span className="small muted">{x.r.source === 'staff' ? 'Added by team' : x.r.source === 'website' ? 'Website' : x.r.source}</span> },
    { key: 'act', header: '', render: x => x.r.status !== 'cancelled' && !closed ? <div style={{ textAlign: 'right' }} onClick={ev => ev.stopPropagation()}><Btn size="xs" variant="ghost" perm="experiences.write" onClick={() => cancel(x)}>Cancel</Btn></div> : null },
  ]

  return <div className="col gap16">
    <div className="grid g-main" style={{ alignItems: 'start' }}>
      <div className="col gap12">
        <div className="row wrap gap8">
          <Seg value={filter} onChange={setFilter} options={[{ id: 'registered', label: `Registered · ${fill.taken}` }, { id: 'waitlisted', label: `Waitlist · ${fill.waitlist}` }, { id: 'cancelled', label: `Cancelled · ${data.rows.filter(x => x.r.status === 'cancelled').length}` }, { id: 'all', label: 'All' }]} />
        </div>
        <DataTable rows={rows} rowKey={x => x.r.id} columns={columns}
          empty={<Empty icon="people" title={filter === 'waitlisted' ? 'Nobody on the waitlist' : 'No registrations here'} body={filter === 'registered' ? 'Registrations from the website and the team appear here.' : undefined} />}
          mobileCard={x => <div><div className="row between gap8"><span className="strong">{fullName(x.c)}</span><Status value={x.r.status} label={x.r.status === 'waitlisted' ? `Waitlist #${x.pos}` : undefined} /></div>
            <div className="kv"><span><When iso={x.r.at} /></span>{x.checkedIn && <span>Checked in</span>}</div>
            {x.r.status !== 'cancelled' && !closed && <div className="mt8"><Btn size="sm" perm="experiences.write" onClick={() => cancel(x)}>Cancel registration</Btn></div>}</div>} />
      </div>
      <div className="col gap12">
        <Panel title="Capacity"><Capacity taken={fill.taken} capacity={fill.capacity} /><div className="xs faint mt8">{e.waitlistEnabled ? 'When full, new registrations join the waitlist. Cancelling a registration moves the first person on the waitlist in.' : 'Waitlist is off: registrations stop when full.'}</div></Panel>
        <Panel title="Add a registration" sub="For walk-ups, phone or WhatsApp bookings">
          {closed ? <div className="small faint">Registration is closed for this event.</div> : data.canWrite ? <ContactPicker onPick={add} exclude={data.rows.filter(x => x.r.status !== 'cancelled').map(x => x.r.contactId)} /> : <div className="small faint">Your role can't add registrations (needs experiences.write).</div>}
          {!e.isFree && !closed && <div className="xs faint mt8">Paid tickets are recorded as simulated payments in Finance. No card is charged.</div>}
        </Panel>
        {fill.full && <Callout tone="warn">This event is full{e.waitlistEnabled ? `; ${fill.waitlist} on the waitlist` : ''}.</Callout>}
      </div>
    </div>
  </div>
}
