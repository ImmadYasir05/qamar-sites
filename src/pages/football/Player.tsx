// Soul Strikers FC player record (demo data, unconfirmed division). Attendance only; no player statistics.
import { useEffect, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { FootballMember } from '@/data/types'
import { PageHeader, Btn, Badge, Status, Simulated, Panel, Empty, Callout, KV, Progress, attempt, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { programmes, core } from '@/services'
import { dateInTz, fmtDate, fmtMoney, fullName, relDay, timeInTz, today } from '@/lib/format'

const STATUSES: FootballMember['status'][] = ['active', 'pending', 'paused', 'lapsed']
const POSITIONS = ['Not set', 'Goalkeeper', 'Defence', 'Midfield', 'Forward']
const ROLES = ['Kit lead', 'Photography', 'Carpool lead', 'First aid', 'Social media', 'Welcome lead']
const TYPE_LABEL: Record<FootballMember['membershipType'], string> = { season: 'Season', 'drop-in': 'Drop-in', volunteer: 'Volunteer' }

export default function Player({ params }: PageProps) {
  const id = params[0]
  const v = useDB(d => {
    const m = d.footballMembers.find(x => x.id === id)
    if (!m) return null
    const c = d.contacts.find(x => x.id === m.contactId)
    const now = new Date().toISOString()
    const held = d.sessions.filter(s => s.kind === 'football' && s.status === 'scheduled' && s.end < now && s.start >= m.joinedAt).sort((a, b) => b.start.localeCompare(a.start))
    const present = new Set(d.attendance.filter(a => a.contactId === m.contactId).map(a => a.sessionId))
    return {
      m, c, name: fullName(c),
      history: held.slice(0, 12).map(s => ({ s, present: present.has(s.id) })),
      heldCount: held.length, attended: held.filter(s => present.has(s.id)).length,
      payments: d.payments.filter(p => p.contactId === m.contactId && p.division === 'strikers').sort((a, b) => b.at.localeCompare(a.at)),
      groups: [...new Set(d.footballMembers.map(x => x.group))].sort(),
    }
  }, [id])
  const canWrite = useDB(() => core.can('football.write'))
  const [role, setRole] = useState(ROLES[0])
  useEffect(() => { if (v) core.trackRecent('football', v.m.id, v.name, `/football/players/${v.m.id}`) }, [v?.m.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!v) return <>
    <PageHeader title="Player" crumbs={[{ label: 'Soul Strikers FC', to: '/football' }, { label: 'Members', to: '/football?tab=members' }]} />
    <Empty icon="ball" title="Player not found" body="The record may have been removed or the demo was reset." action={<Btn to="/football?tab=members">Back to members</Btn>} />
  </>
  const { m, c } = v
  const upd = (patch: Partial<FootballMember>, msg: string) => attempt(() => programmes.updateMember(m.id, patch), msg)
  const setStatus = (s: FootballMember['status']) => {
    const prev = m.status
    if (attempt(() => { programmes.setMemberStatus(m.id, s); return true })) toast(`Membership set to ${s}`, { action: { label: 'Undo', onClick: () => attempt(() => programmes.setMemberStatus(m.id, prev)) } })
  }
  const rate = v.heldCount ? v.attended / v.heldCount : 0
  const overdue = m.renewalDue && m.renewalDue < today() && m.status === 'active'

  return <>
    <PageHeader title={v.name} sub={`Soul Strikers FC · ${m.group} · ${TYPE_LABEL[m.membershipType]} membership`}
      crumbs={[{ label: 'Soul Strikers FC', to: '/football' }, { label: 'Members', to: '/football?tab=members' }, { label: v.name }]}
      meta={<><Status value={m.status} /><Badge tone="gold">Unconfirmed offering · demo data</Badge>{m.adult && <span className="small muted">Adult member</span>}</>}
      actions={<Btn size="sm" icon="user" to={`/community/${m.contactId}`}>Contact profile</Btn>} />

    <div className="grid g-main">
      <div className="col gap16">
        <Panel title="Membership">
          <div className="form-grid">
            <label className="col gap4"><span className="xs faint">Status</span>
              <select className="select" value={m.status} disabled={!canWrite} onChange={e => setStatus(e.target.value as FootballMember['status'])}>{STATUSES.map(s => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></label>
            <label className="col gap4"><span className="xs faint">Group</span>
              <select className="select" value={m.group} disabled={!canWrite} onChange={e => upd({ group: e.target.value }, `Moved to ${e.target.value}`)}>{v.groups.map(g => <option key={g}>{g}</option>)}</select></label>
            <label className="col gap4"><span className="xs faint">Position (self-described)</span>
              <select className="select" value={m.position ?? 'Not set'} disabled={!canWrite} onChange={e => upd({ position: e.target.value }, 'Position updated')}>{[...new Set([...POSITIONS, m.position ?? 'Not set'])].map(p => <option key={p}>{p}</option>)}</select></label>
            <label className="col gap4"><span className="xs faint">Renewal due</span>
              <input className="input" type="date" disabled={!canWrite} value={m.renewalDue ?? ''} onChange={e => upd({ renewalDue: e.target.value || undefined }, 'Renewal date updated')} /></label>
          </div>
          <div className="mt12"><KV items={[
            ['Membership type', TYPE_LABEL[m.membershipType]],
            ['Joined', fmtDate(dateInTz(m.joinedAt), { year: true })],
            ['Renewal', m.renewalDue ? <span style={{ color: overdue ? 'var(--bad)' : undefined }}>{relDay(m.renewalDue)}{overdue ? ' · past due' : ''}</span> : 'No renewal (drop-in or volunteer)'],
            ['Contact', c ? <a href={`#/community/${c.id}`} className="strong">{c.email}</a> : '—'],
          ]} /></div>
          {!canWrite && <div className="xs faint mt8">View only (needs football.write).</div>}
        </Panel>

        <Panel title="Attendance history" sub={`${v.attended} of ${v.heldCount} sessions since joining`} tight>
          <div style={{ padding: '10px 14px' }}><Progress value={v.attended} max={Math.max(1, v.heldCount)} /><div className="xs faint mt4">{Math.round(rate * 100)}% attendance. Attendance only; no match or performance statistics are recorded.</div></div>
          <div className="divide">{v.history.map(h => <a key={h.s.id} href={`#/football?tab=sessions&session=${h.s.id}`} className="list-row">
            <Icon name={h.present ? 'checkCircle' : 'dot'} />
            <div className="grow"><div>{fmtDate(dateInTz(h.s.start), { weekday: true })}</div><div className="xs faint">{h.s.title} · {timeInTz(h.s.start)}</div></div>
            {h.present ? <Badge tone="ok">Present</Badge> : <Badge>Absent</Badge>}
          </a>)}</div>
          {!v.history.length && <Empty icon="ball" title="No sessions since joining" />}
        </Panel>
      </div>

      <div className="col gap16">
        <Panel title="Volunteer roles">
          <div className="row wrap gap4">{m.volunteerRoles.map(r => <span key={r} className="chip">{r}{canWrite && <button className="x" title={`Remove ${r}`} onClick={() => upd({ volunteerRoles: m.volunteerRoles.filter(x => x !== r) }, `${r} removed`)}><Icon name="x" size={11} /></button>}</span>)}{!m.volunteerRoles.length && <span className="small faint">No roles.</span>}</div>
          {canWrite && <div className="row mt12"><select className="select sm grow" value={role} onChange={e => setRole(e.target.value)} aria-label="Role">{ROLES.filter(r => !m.volunteerRoles.includes(r)).map(r => <option key={r}>{r}</option>)}</select><Btn size="sm" perm="football.write" disabled={m.volunteerRoles.includes(role)} onClick={() => upd({ volunteerRoles: [...m.volunteerRoles, role] }, `${role} added`)}>Add</Btn></div>}
        </Panel>

        <Panel title="Payments" tight actions={<Simulated />}>
          <div className="divide">{v.payments.map(p => <div key={p.id} className="list-row">
            <div className="grow"><div>{p.description}</div><div className="xs faint">{fmtDate(dateInTz(p.at), { year: true })} · {p.reference}</div></div>
            <div style={{ textAlign: 'right' }}><div className="strong small tnum">{fmtMoney(p.amount)}</div><Status value={p.status} /></div>
          </div>)}</div>
          {!v.payments.length && <Empty icon="wallet" title="No payments" body="Drop-in and volunteer members have no season fee." />}
          <div className="xs faint" style={{ padding: '8px 14px' }}>Fees are demo prices; the club's real fees are not published. No real money moved.</div>
        </Panel>

        <Callout tone="info" icon="shield"><strong>Safeguarding.</strong> All demo members are adults. Before any under-18 player is registered, production needs additional approved restrictions: guardian consent, restricted access to the minor's record, and no photos or contact details shared without permission. Emergency-contact and health details are never kept here.</Callout>
      </div>
    </div>
  </>
}
