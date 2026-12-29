// Coaching client profile: administrative record only. Health and progress records stay outside the general CRM.
import { useEffect, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { CoachingClient as CC } from '@/data/types'
import { PageHeader, Btn, Badge, Status, Simulated, Panel, Empty, Callout, KV, Timeline, Progress, attempt } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { programmes, core } from '@/services'
import { dateInTz, fmtDate, fmtMoney, fullName, relDay, timeInTz } from '@/lib/format'
import { sessionTime } from './shared'

const STAGE_LABEL: Record<CC['stage'], string> = { enquiry: 'Enquiry', consultation: 'Consultation', onboarding: 'Onboarding', active: 'Active', paused: 'Paused', completed: 'Completed' }
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function CoachingClient({ params }: PageProps) {
  const id = params[0]
  const v = useDB(d => {
    const cc = d.coachingClients.find(x => x.id === id)
    if (!cc) return null
    const c = d.contacts.find(x => x.id === cc.contactId)
    const now = new Date().toISOString()
    const sessions = d.sessions.filter(s => s.clientId === cc.id && s.status === 'scheduled').sort((a, b) => a.start.localeCompare(b.start))
    return {
      cc, c, name: fullName(c),
      prog: d.programmes.find(p => p.id === cc.programmeId),
      upcoming: sessions.filter(s => s.end > now),
      pastCount: sessions.filter(s => s.end <= now).length,
      history: d.activity.filter(a => a.contactId === cc.contactId && a.division === 'strength').slice(0, 14),
      payments: d.payments.filter(p => p.contactId === cc.contactId && p.division === 'strength').sort((a, b) => b.at.localeCompare(a.at)),
      coaches: d.users.filter(u => ['founder', 'training-coordinator', 'division-manager'].includes(u.roleId) || u.id === cc.coachId),
      locs: Object.fromEntries(d.locations.map(l => [l.id, l.name])) as Record<string, string>,
    }
  }, [id])
  const canWrite = useDB(() => core.can('coaching.write'))
  const [goals, setGoals] = useState('')
  const [notes, setNotes] = useState('')
  useEffect(() => { setGoals(v?.cc.goals ?? ''); setNotes(v?.cc.notes ?? '') }, [v?.cc.id, v?.cc.goals, v?.cc.notes])
  useEffect(() => { if (v) core.trackRecent('coaching', v.cc.id, v.name, `/strength/clients/${v.cc.id}`) }, [v?.cc.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!v) return <>
    <PageHeader title="Coaching client" crumbs={[{ label: 'Sahra & Strength', to: '/strength' }, { label: 'Coaching', to: '/strength?tab=coaching' }]} />
    <Empty icon="dumbbell" title="Coaching client not found" body="The record may have been removed or the demo was reset." action={<Btn to="/strength?tab=coaching">Back to coaching</Btn>} />
  </>
  const { cc, c, prog } = v
  const done = cc.onboarding.filter(i => i.done).length
  const upd = (patch: Partial<CC>, msg: string) => attempt(() => programmes.updateCoaching(cc.id, patch), msg)

  return <>
    <PageHeader title={v.name} sub={`${prog?.name ?? 'Coaching'} · administrative record`}
      crumbs={[{ label: 'Sahra & Strength', to: '/strength' }, { label: 'Coaching', to: '/strength?tab=coaching' }, { label: v.name }]}
      meta={<><Status value={cc.stage} /><span className="small muted">Coach {core.userName(cc.coachId)}</span>{cc.startDate && <span className="small muted">Started {fmtDate(cc.startDate, { year: true })}</span>}<span className="small muted">Weekly check-in {cc.checkInDay}</span></>}
      actions={<Btn size="sm" icon="user" to={`/community/${cc.contactId}`}>Contact profile</Btn>} />

    <div className="grid g-main">
      <div className="col gap16">
        <Panel title="Programme">
          <div className="row wrap gap4"><span className="strong">{prog?.name}</span>{prog?.confirmed ? <Badge tone="ok">Confirmed offering</Badge> : <Badge tone="gold">Demo programme</Badge>}</div>
          <p className="small muted mt8">{prog?.description}</p>
          <div className="mt12"><KV items={[
            ['Format', prog?.format ?? '—'],
            ['Includes', prog?.confirmed ? 'One-on-one coaching, personalised breakdown, programme built around your timeline, weekly check-ins, community access' : 'To be confirmed'],
            ['Coach', cc.coachId === 'u_ameena' ? 'Ameena Pirzada, NASM Certified Personal Trainer' : core.userName(cc.coachId)],
            ['Price', prog?.price ? <span>{fmtMoney(prog.price)} per month <span className="faint">(demo price; prices are not published)</span></span> : '—'],
          ]} /></div>
        </Panel>

        <Panel title="Goals" sub="Administrative summary in the client's words. Health details do not belong here."
          actions={<Btn size="xs" variant="primary" perm="coaching.write" disabled={goals === cc.goals} onClick={() => upd({ goals: goals.trim() }, 'Goals saved')}>Save</Btn>}>
          <textarea className="textarea" rows={3} value={goals} disabled={!canWrite} onChange={e => setGoals(e.target.value)} placeholder="e.g. Build a consistent 3-day routine." style={{ height: 'auto', padding: 10 }} />
        </Panel>

        <Panel title="Upcoming sessions" sub={`${v.pastCount} past check-ins on record`} tight>
          <div className="divide">{v.upcoming.map(s => <div key={s.id} className="list-row">
            <Icon name={s.kind === 'consultation' ? 'phone' : 'calendar'} />
            <div className="grow"><div className="strong">{s.title}</div><div className="xs faint">{fmtDate(dateInTz(s.start), { weekday: true })} · {sessionTime(s)} · {v.locs[s.locationId ?? ''] ?? 'Location to be confirmed'}</div></div>
            <span className="small muted">{relDay(dateInTz(s.start))}</span>
          </div>)}</div>
          {!v.upcoming.length && <Empty icon="calendar" title="Nothing booked" body="Booking from the coach's calendar needs the approved calendar integration." />}
        </Panel>

        <Panel title="Administrative history">
          <Timeline empty="No Strength activity yet." items={v.history.map(a => ({ at: a.at, label: a.label, meta: a.actorId ? <span> · {core.userName(a.actorId)}</span> : undefined, color: 'var(--div-strength)' }))} />
        </Panel>

        <Panel title="Administrative notes" sub="Scheduling, payments and logistics only."
          actions={<Btn size="xs" variant="primary" perm="coaching.write" disabled={notes === cc.notes} onClick={() => upd({ notes: notes.trim() }, 'Notes saved')}>Save</Btn>}>
          <textarea className="textarea" rows={4} value={notes} disabled={!canWrite} onChange={e => setNotes(e.target.value)} placeholder="e.g. Prefers evening check-ins. Pays on the 1st." style={{ height: 'auto', padding: 10 }} />
        </Panel>

        <div className="grid g2">
          <section className="panel" style={{ borderStyle: 'dashed' }}>
            <div className="panel-h"><Icon name="lock" /><h3 className="grow">Health and progress records</h3><Badge>Restricted</Badge></div>
            <div className="panel-b small muted">Health information and progress records are restricted and kept outside the general CRM. Production only, with approved access.<div className="xs faint mt8">Restricted secure workflow (production only).</div></div>
          </section>
          <section className="panel">
            <div className="panel-h"><Icon name="book" /><h3 className="grow">Programme resources</h3><Badge tone="gold">Not connected</Badge></div>
            <div className="panel-b small muted">This space would hold exercise resources the coach has approved for this client. Sahra Command stores and shares approved files only; it never generates training guidance.</div>
          </section>
        </div>
      </div>

      <div className="col gap16">
        <Panel title="Status">
          <div className="col gap12">
            <label className="col gap4"><span className="xs faint">Stage</span>
              <select className="select" value={cc.stage} disabled={!canWrite} onChange={e => attempt(() => programmes.setStage(cc.id, e.target.value as CC['stage']), `Stage set to ${STAGE_LABEL[e.target.value as CC['stage']]}`)}>{programmes.STAGES.map(s => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}</select>
            </label>
            <label className="col gap4"><span className="xs faint">Assigned coach</span>
              <select className="select" value={cc.coachId} disabled={!canWrite} onChange={e => upd({ coachId: e.target.value }, `Coach changed to ${core.userName(e.target.value)}`)}>{v.coaches.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
            </label>
            <label className="col gap4"><span className="xs faint">Weekly check-in day</span>
              <select className="select" value={cc.checkInDay} disabled={!canWrite} onChange={e => upd({ checkInDay: e.target.value }, 'Check-in day updated')}>{DAYS.map(dd => <option key={dd}>{dd}</option>)}</select>
            </label>
            <div className="row between small"><span className="faint">Payments</span><Status value={cc.paymentStatus} /></div>
            {!canWrite && <div className="xs faint">Your role can view this record but not change it (needs coaching.write).</div>}
          </div>
        </Panel>

        <Panel title="Onboarding" sub={`${done} of ${cc.onboarding.length} done`}>
          <Progress value={done} max={cc.onboarding.length} />
          <div className="checklist mt8">{cc.onboarding.map(i => <label key={i.key}>
            <input type="checkbox" checked={i.done} disabled={!canWrite} onChange={() => attempt(() => programmes.toggleOnboarding(cc.id, i.key))} style={{ accentColor: 'var(--olive)' }} />
            <span className={i.done ? 'done' : ''}>{i.label}</span>
          </label>)}</div>
        </Panel>

        <Panel title="Communication preferences" actions={<Btn size="xs" variant="ghost" to={`/community/${cc.contactId}`}>Edit on profile</Btn>}>
          {c ? <KV items={[
            ['Email', c.email],
            ['Phone', c.phone ?? '—'],
            ['Marketing email', c.consent.unsubscribed ? 'Unsubscribed' : c.consent.marketingEmail ? 'Agreed' : 'Not agreed'],
            ['WhatsApp', c.consent.whatsapp ? 'In community' : 'No'],
            ['SMS', c.consent.sms ? 'Agreed' : 'No'],
            ['Recorded', `${fmtDate(dateInTz(c.consent.updatedAt), { year: true })} · ${c.consent.source}`],
          ]} /> : <span className="faint small">Contact missing.</span>}
          <div className="xs faint mt8">Coaching messages are transactional. Consent changes are made on the contact profile.</div>
        </Panel>

        <Panel title="Linked payments" tight actions={<Simulated />}>
          <div className="divide">{v.payments.slice(0, 8).map(p => <div key={p.id} className="list-row">
            <div className="grow" style={{ minWidth: 0 }}><div className="ellipsis">{p.description}</div><div className="xs faint">{fmtDate(dateInTz(p.at))}, {timeInTz(p.at)} · {p.reference}</div></div>
            <div style={{ textAlign: 'right' }}><div className="tnum strong small">{fmtMoney(p.amount)}</div><Status value={p.status} /></div>
          </div>)}</div>
          {!v.payments.length && <Empty icon="wallet" title="No payments" />}
          <div className="xs faint" style={{ padding: '8px 14px' }}>Simulated records. No real money moved.</div>
        </Panel>
      </div>
    </div>
  </>
}
