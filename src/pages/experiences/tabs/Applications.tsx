import { useState } from 'react'
import type { Application, ApplicationStatus, Experience } from '@/data/types'
import { useDB } from '@/data/db'
import { applications, experiences, core } from '@/services'
import { DataTable, Status, Btn, Seg, Badge, Callout, Capacity, UserAvatar, When, A, attempt, confirm, toast, Empty, type Column } from '@/ui/kit'
import { ContactLink } from '@/ui/records'
import { setQuery, navigate } from '@/lib/router'
import { fmtDate, fullName, relDay, today } from '@/lib/format'

const OPEN: ApplicationStatus[] = ['new', 'under-review', 'info-requested']
type Filter = 'open' | 'decided' | 'all'

export function ApplicationsTab({ e }: { e: Experience }) {
  const [filter, setFilter] = useState<Filter>('open')
  const data = useDB(d => {
    const list = d.applications.filter(a => a.experienceId === e.id).map(a => ({ a, c: d.contacts.find(c => c.id === a.contactId), reviewer: d.users.find(u => u.id === a.reviewerId)?.name }))
    return { list, fill: experiences.fill(e, d) }
  }, [e.id])
  const rows = data.list.filter(r => filter === 'all' || (filter === 'open' ? OPEN.includes(r.a.status) : !OPEN.includes(r.a.status)))
    .sort((x, y) => (x.a.priority === 'high' ? -1 : 0) - (y.a.priority === 'high' ? -1 : 0) || y.a.submittedAt.localeCompare(x.a.submittedAt))
  const counts = { open: data.list.filter(r => OPEN.includes(r.a.status)).length, decided: data.list.filter(r => !OPEN.includes(r.a.status)).length, all: data.list.length }
  const { fill } = data

  const decide = async (a: Application, to: ApplicationStatus) => {
    const c = data.list.find(r => r.a.id === a.id)?.c
    const name = fullName(c)
    const from = a.status
    if (to === 'declined') {
      const ok = await confirm({ title: `Decline ${name}?`, danger: true, confirmLabel: 'Decline application', body: <>A decline email is prepared as a preview for {c?.firstName}. Nothing is sent. You can reopen the application from its page later.</> })
      if (!ok) return
    }
    const r = attempt(() => applications.setStatus(a.id, to, `Decided from ${e.title}`))
    if (!r) return
    const undo = { label: 'Undo', onClick: () => attempt(() => applications.setStatus(a.id, from, 'Undone'), 'Decision undone') }
    if (to === 'accepted') toast(<>{name} accepted. Participant record, checklist and welcome task created. The acceptance email is a preview only.</>, { action: { label: 'View participants', onClick: () => setQuery({ tab: 'participants' }) } })
    else if (to === 'waitlisted') toast(`${name} added to the waitlist.`, { action: undo })
    else toast(`${name} declined. Decline email prepared as a preview.`, { action: undo })
  }

  const canDecide = core.can('applications.decide')
  const columns: Column<typeof rows[number]>[] = [
    { key: 'who', header: 'Applicant', sort: r => fullName(r.c), render: r => <div className="row gap8"><ContactLink id={r.a.contactId} sub={r.a.ref} />{r.a.priority === 'high' && <Badge tone="warn" plain>Priority</Badge>}</div> },
    { key: 'status', header: 'Status', sort: r => r.a.status, render: r => <Status value={r.a.status} /> },
    { key: 'rev', header: 'Reviewer', sort: r => r.reviewer ?? '', render: r => r.a.reviewerId ? <span className="row gap8"><UserAvatar id={r.a.reviewerId} /><span className="small">{r.reviewer?.split(' ')[0]}</span></span> : <span className="faint small">Unassigned</span> },
    { key: 'sub', header: 'Submitted', sort: r => r.a.submittedAt, render: r => <span className="small"><When iso={r.a.submittedAt} /></span> },
    { key: 'fu', header: 'Follow-up', sort: r => r.a.followUpDue ?? '9', render: r => r.a.followUpDue ? <span className="small tnum" style={{ color: r.a.followUpDue < today() ? 'var(--bad)' : undefined }}>{relDay(r.a.followUpDue)}</span> : <span className="faint">—</span> },
    { key: 'act', header: '', render: r => <div className="row gap4" style={{ justifyContent: 'flex-end' }} onClick={ev => ev.stopPropagation()}>
      {OPEN.includes(r.a.status) || r.a.status === 'waitlisted' ? <>
        <Btn size="xs" variant="primary" perm="applications.decide" disabled={fill.full} title={fill.full ? 'No places left. Raise capacity or waitlist.' : 'Accept'} onClick={() => decide(r.a, 'accepted')} data-guide={r.a.id === 'app_amira' ? 'accept' : undefined}>Accept</Btn>
        {r.a.status !== 'waitlisted' && <Btn size="xs" perm="applications.decide" onClick={() => decide(r.a, 'waitlisted')}>Waitlist</Btn>}
        <Btn size="xs" variant="danger" perm="applications.decide" onClick={() => decide(r.a, 'declined')}>Decline</Btn>
      </> : <A to={`/applications/${r.a.id}`} className="small muted">Open</A>}
    </div> },
  ]

  return <div className="col gap16">
    <div className="grid g3">
      <div className="panel"><div className="panel-b"><div className="small muted">Places</div><div className="mt4"><Capacity taken={fill.taken} capacity={fill.capacity} /></div></div></div>
      <div className="panel"><div className="panel-b"><div className="small muted">Waiting for a decision</div><div className="strong tnum" style={{ fontSize: 20 }}>{fill.pending}</div></div></div>
      <div className="panel"><div className="panel-b"><div className="small muted">Waitlisted</div><div className="strong tnum" style={{ fontSize: 20 }}>{fill.waitlist}</div></div></div>
    </div>
    {fill.full && <Callout tone="warn">{e.title} is full. New acceptances are blocked until a place opens or capacity is raised in Edit details. Waitlisting is still available.</Callout>}
    {!canDecide && <Callout tone="info">Your role can review applications but not decide them (needs applications.decide).</Callout>}
    <div className="row wrap gap8">
      <Seg value={filter} onChange={setFilter} options={[{ id: 'open', label: `Open · ${counts.open}` }, { id: 'decided', label: `Decided · ${counts.decided}` }, { id: 'all', label: `All · ${counts.all}` }]} />
      <span className="grow" />
      <span className="xs faint">Every decision is made by a person. Nothing is accepted or declined automatically.</span>
      <Btn size="sm" iconRight="chevron" to={`/applications?experience=${e.id}`}>Open in pipeline</Btn>
    </div>
    <DataTable rows={rows} rowKey={r => r.a.id} columns={columns} onRowClick={r => navigate(`/applications/${r.a.id}`)}
      empty={<Empty icon="file" title={filter === 'open' ? 'No applications waiting' : 'No applications here'} body={e.applicationRequired ? 'New applications from the website arrive here for review.' : 'This experience uses open registration.'} />}
      mobileCard={r => <div>
        <div className="row between gap8"><span className="strong">{fullName(r.c)}</span><Status value={r.a.status} /></div>
        <div className="kv"><span>{r.a.ref}</span><span>Submitted <When iso={r.a.submittedAt} /></span>{r.a.followUpDue && <span>Follow up {fmtDate(r.a.followUpDue)}</span>}</div>
        {(OPEN.includes(r.a.status) || r.a.status === 'waitlisted') && <div className="row gap8 mt8" onClick={ev => ev.stopPropagation()}>
          <Btn size="sm" variant="primary" perm="applications.decide" disabled={fill.full} onClick={() => decide(r.a, 'accepted')}>Accept</Btn>
          {r.a.status !== 'waitlisted' && <Btn size="sm" perm="applications.decide" onClick={() => decide(r.a, 'waitlisted')}>Waitlist</Btn>}
          <Btn size="sm" variant="danger" perm="applications.decide" onClick={() => decide(r.a, 'declined')}>Decline</Btn>
        </div>}
      </div>} />
  </div>
}
