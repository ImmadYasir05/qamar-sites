// Contact profile: one connected person across Sahra & Soul, Strength, Soul Strikers and Academy.
import { useEffect, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Contact, DivisionId } from '@/data/types'
import { useDB } from '@/data/db'
import { contacts as contactsSvc, core } from '@/services'
import { navigate } from '@/lib/router'
import { fmtDate, dateInTz, fullName, plural } from '@/lib/format'
import { PageHeader, Btn, Badge, Status, DivTag, Avatar, UserSelect, Panel, Empty, Callout, Timeline, MoreMenu, Seg, Switch, attempt, confirm, toast, A } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { NewTask } from '@/shell/QuickCreate'
import { DIVISIONS, divName, sourceLabel, allTags, likelyDuplicates } from './helpers'
import { RelationshipPanels, EditProfileModal, CommunicationHistory, NotesPanel, ConsentPanel, RestrictedRow } from './ProfileParts'

const ok = (fn: () => void) => attempt(() => { fn(); return true }) === true
const CSS = `
.cp-card { display: flex; gap: 14px; align-items: flex-start; flex-wrap: wrap }
.cp-facts { display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 12.5px; color: var(--text-2); margin-top: 4px }
.cp-facts span { display: inline-flex; align-items: center; gap: 5px } .cp-facts svg { width: 13px; height: 13px; color: var(--text-3) }
.cp-strip { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); overflow: hidden }
.cp-strip button { border: 0; background: none; text-align: left; padding: 11px 14px; cursor: pointer; min-width: 0; border-left: 1px solid var(--line); border-top: 3px solid transparent; transition: background var(--t) }
.cp-strip button:first-child { border-left: 0 }
.cp-strip button:hover { background: var(--surface-2) } .cp-strip button[aria-pressed='true'] { background: var(--surface-2) }
.cp-strip .k { font-size: 12px; font-weight: 600; display: flex; align-items: center; gap: 6px } .cp-strip .v { font-size: 12px; color: var(--text-2); margin-top: 3px }
.cp-strip button.off .k, .cp-strip button.off .v { color: var(--text-3) }
.cp-tl .tl-i .t { font-size: 13px }
@media (max-width: 720px) { .cp-strip { grid-template-columns: repeat(2, minmax(0, 1fr)) } .cp-strip button:nth-child(3) { border-left: 0 } .cp-strip button:nth-child(n+3) { border-top-color: transparent; box-shadow: inset 0 1px 0 var(--line) } }
`
const TYPE_LABEL: Record<string, string> = { subscribed: 'Subscribed', application: 'Application', accepted: 'Decision', attended: 'Attended', coaching: 'Coaching', message: 'Message', communication: 'Email / message', note: 'Note', consent: 'Consent', created: 'Created', updated: 'Profile', merged: 'Merge', membership: 'Membership', access: 'Access', 'check-in': 'Check-in', registered: 'Registration', payment: 'Payment' }
const typeLabel = (t: string) => TYPE_LABEL[t] ?? t.charAt(0).toUpperCase() + t.slice(1).replace(/-/g, ' ')

export default function ContactProfile({ params }: PageProps) {
  const id = params[0]
  const c = useDB(d => d.contacts.find(x => x.id === id), [id])
  const name = c ? fullName(c) : ''
  useEffect(() => { if (c) core.trackRecent('contact', id, name, `/community/${id}`) }, [id, name]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!c) return <><PageHeader title="Contact not found" crumbs={[{ label: 'Community', to: '/community' }, { label: 'Not found' }]} /><Empty icon="people" title="This contact doesn't exist" body="It may have been merged into another record or removed when the demo was reset." action={<Btn to="/community">Back to Community</Btn>} /></>
  return <Profile c={c} />
}

function Profile({ c }: { c: Contact }) {
  const id = c.id, first = c.firstName
  const data = useDB(d => ({
    summary: contactsSvc.contactSummary(id, d),
    journey: contactsSvc.journey(id, d),
    dupes: likelyDuplicates(c, d),
    dupOf: c.duplicateOf ? d.contacts.find(x => x.id === c.duplicateOf && x.status === 'active') : undefined,
    exps: d.experiences, passTypes: d.passTypes, programmes: d.programmes, tags: allTags(d),
  }), [id])
  const [task, setTask] = useState(false)
  const [edit, setEdit] = useState(false)
  const [div, setDiv] = useState<'all' | DivisionId | 'none'>('all')
  const [type, setType] = useState('all')
  const [order, setOrder] = useState<'new' | 'old'>('new')
  const [addingTag, setAddingTag] = useState(false)
  const [tag, setTag] = useState('')
  const s = data.summary

  const archive = async () => {
    if (c.status === 'archived') { if (ok(() => contactsSvc.archiveContacts([id], false))) toast(`${first} restored`); return }
    const yes = await confirm({ title: `Archive ${fullName(c)}?`, danger: true, confirmLabel: 'Archive', body: 'The record and its full history are kept, but it leaves lists, segments and campaign audiences. You can restore it at any time.' })
    if (yes && ok(() => contactsSvc.archiveContacts([id], true))) toast(`${first} archived`, { action: { label: 'Undo', onClick: () => attempt(() => contactsSvc.archiveContacts([id], false), 'Restored') } })
  }
  const addTag = (t = tag) => { const v = t.trim().toLowerCase(); if (!v) return; if (ok(() => contactsSvc.tagContacts([id], v, true))) { setTag(''); setAddingTag(false) } }
  const removeTag = (t: string) => { if (ok(() => contactsSvc.tagContacts([id], t, false))) toast(`Removed "${t}"`, { action: { label: 'Undo', onClick: () => attempt(() => contactsSvc.tagContacts([id], t, true)) } }) }

  // ---- division summary strip
  const expOf = (eid?: string) => data.exps.find(e => e.id === eid)
  const soulParts = s.participations.filter(p => expOf(p.experienceId)?.division === 'soul')
  const regs = s.registrations.filter(r => r.status !== 'cancelled')
  const activePass = s.passes.find(p => p.status === 'active')
  const strip: { id: DivisionId; line: string; on: boolean }[] = [
    { id: 'soul', line: [soulParts.length && plural(soulParts.length, 'retreat'), regs.length && plural(regs.length, 'event'), s.applications.filter(a => a.division === 'soul').length && plural(s.applications.filter(a => a.division === 'soul').length, 'application')].filter(Boolean).join(' · ') || 'No retreats yet', on: c.divisions.includes('soul') },
    { id: 'strength', line: [s.coaching && `Coaching: ${s.coaching.stage}`, activePass && (data.passTypes.find(p => p.id === activePass.passTypeId)?.name ?? 'Class pass')].filter(Boolean).join(' · ') || 'No coaching or passes', on: c.divisions.includes('strength') },
    { id: 'strikers', line: s.football ? `Member: ${s.football.status} · ${s.football.group}` : 'Not a member', on: c.divisions.includes('strikers') || !!s.football },
    { id: 'academy', line: [s.applications.filter(a => a.division === 'academy').length && `Application: ${s.applications.find(a => a.division === 'academy')!.status.replace('-', ' ')}`, s.orders.length && plural(s.orders.length, 'order'), s.entitlements.filter(e => !e.revokedAt).length && plural(s.entitlements.filter(e => !e.revokedAt).length, 'resource')].filter(Boolean).join(' · ') || 'No orders or applications', on: c.divisions.includes('academy') },
  ]

  // ---- journey
  const types = [...new Set(data.journey.map(j => j.type))]
  const items = data.journey
    .filter(j => div === 'all' || (div === 'none' ? !j.division : j.division === div))
    .filter(j => type === 'all' || j.type === type)
  const ordered = order === 'old' ? [...items].reverse() : items
  const divsInJourney = DIVISIONS.filter(dv => data.journey.some(j => j.division === dv.id))

  return <>
    <style>{CSS}</style>
    <PageHeader title={fullName(c)} crumbs={[{ label: 'Community', to: '/community' }, { label: fullName(c) }]}
      sub={`One person across the collective · in Command since ${fmtDate(dateInTz(c.createdAt), { year: true })}`}
      actions={<>
        <Btn icon="mail" onClick={() => navigate(`/marketing?tab=email&contact=${id}`)} title="Opens the email builder. Emails stay previews until an approved email integration is connected.">Draft email</Btn>
        <Btn icon="checks" perm="tasks.write" onClick={() => setTask(true)}>New task</Btn>
        <Btn icon="inbox" onClick={() => navigate(s.threads.length === 1 ? `/inbox?thread=${s.threads[0].id}` : `/inbox?q=${encodeURIComponent(c.email)}&status=all`)}>View in inbox{s.threads.length > 0 && <span className="faint xs">{s.threads.length}</span>}</Btn>
        <Btn variant="primary" icon="edit" perm="contacts.write" onClick={() => setEdit(true)}>Edit</Btn>
        <MoreMenu items={[
          { label: 'Copy email address', icon: 'copy', onClick: () => { navigator.clipboard?.writeText(c.email).then(() => toast('Email copied'), () => toast(c.email, { tone: 'info' })) } },
          { label: 'Compare possible duplicates', icon: 'layers', to: '/community?tab=duplicates', disabled: !data.dupes.length && !data.dupOf },
          { sep: true },
          { label: c.status === 'archived' ? 'Restore contact' : 'Archive contact', icon: c.status === 'archived' ? 'undo' : 'folder', danger: c.status !== 'archived', perm: 'contacts.write', onClick: archive },
        ]} />
      </>} />

    <div className="col gap16">
      {c.status === 'archived' && <Callout tone="warn"><div className="row wrap between gap8"><span><strong>Archived.</strong> This record is hidden from lists, segments and campaigns. Its history is kept.</span><Btn size="sm" icon="undo" perm="contacts.write" onClick={archive}>Restore</Btn></div></Callout>}
      {(data.dupOf || data.dupes.length > 0) && <Callout tone="warn"><div className="row wrap between gap8"><span><strong>Possible duplicate.</strong> {[...(data.dupOf ? [data.dupOf] : []), ...data.dupes.filter(x => x.id !== data.dupOf?.id)].map((x, i) => <span key={x.id}>{i > 0 && ', '}<A to={`/community/${x.id}`} className="strong">{fullName(x)}</A> ({x.email}, {sourceLabel(x.source)})</span>)} may be the same person.</span><Btn size="sm" icon="layers" to="/community?tab=duplicates">Compare and merge</Btn></div></Callout>}

      <section className="panel"><div className="panel-b cp-card">
        <Avatar name={fullName(c)} size="lg" />
        <div className="grow" style={{ minWidth: 220 }}>
          <div className="row wrap gap8"><span className="strong" style={{ fontSize: 15 }}>{fullName(c)}</span><Status value={c.status} />{c.communityMember && <Badge tone="olive" plain>Community member</Badge>}{c.newsletter && <Badge plain>Newsletter</Badge>}</div>
          <div className="cp-facts">
            <span><Icon name="mail" />{c.email}</span>
            {c.phone && <span><Icon name="phone" />{c.phone}</span>}
            <span><Icon name="pin" />{c.city}{c.region ? `, ${c.region}` : ''}</span>
            <span><Icon name="link" />Source: {sourceLabel(c.source)}</span>
          </div>
          <div className="row wrap gap8 mt8">{c.divisions.length ? c.divisions.map(dv => <DivTag key={dv} id={dv} />) : <span className="faint small">No division interests yet</span>}</div>
          <div className="row wrap gap4 mt8">
            {c.tags.map(t => <span key={t} className="chip">{t}<button className="x" title={`Remove "${t}"`} aria-label={`Remove tag ${t}`} disabled={!core.can('contacts.write')} onClick={() => removeTag(t)}>×</button></span>)}
            {addingTag ? <span className="row gap4">
              <input className="input sm" style={{ width: 150 }} list="cp-tags" value={tag} autoFocus onChange={e => setTag(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addTag(); if (e.key === 'Escape') setAddingTag(false) }} placeholder="Tag name" aria-label="New tag" />
              <datalist id="cp-tags">{data.tags.filter(t => !c.tags.includes(t)).map(t => <option key={t} value={t} />)}</datalist>
              <Btn size="xs" variant="primary" onClick={() => addTag()} disabled={!tag.trim()}>Add</Btn><Btn size="xs" variant="ghost" onClick={() => setAddingTag(false)}>Cancel</Btn>
            </span> : <Btn size="xs" variant="ghost" icon="plus" perm="contacts.write" onClick={() => setAddingTag(true)}>Tag</Btn>}
          </div>
        </div>
        <div className="col gap4" style={{ minWidth: 180 }}>
          <span className="label">Owner</span>
          <UserSelect value={c.ownerId} allowEmpty={false} onChange={v => { if (v && ok(() => contactsSvc.assignOwner([id], v))) toast('Owner updated') }} />
          <span className="xs faint">Last activity {fmtDate(dateInTz(c.lastActivityAt), { year: true })}</span>
        </div>
      </div></section>

      <div className="cp-strip" role="group" aria-label="Relationship by division">
        {strip.map(x => <button key={x.id} className={x.on ? '' : 'off'} aria-pressed={div === x.id} onClick={() => setDiv(div === x.id ? 'all' : x.id)} style={{ borderTopColor: x.on ? `var(--div-${x.id})` : 'var(--line)' }} title={`Show ${divName(x.id)} in the journey`}>
          <div className="k"><DivTag id={x.id} /></div><div className="v ellipsis">{x.line}</div>
        </button>)}
      </div>

      <div className="grid g-main" style={{ alignItems: 'start' }}>
        <div className="col gap16" style={{ minWidth: 0 }}>
          <Panel title="Journey" sub={`Everything ${first} has done with the collective, in one timeline`} actions={<Seg value={order} onChange={setOrder} label="Order" options={[{ id: 'new', label: 'Newest' }, { id: 'old', label: 'Oldest' }]} />}>
            <div className="row wrap gap4 mb12">
              <button className="chip" aria-pressed={div === 'all'} onClick={() => setDiv('all')}>All divisions</button>
              {divsInJourney.map(dv => <button key={dv.id} className="chip" aria-pressed={div === dv.id} onClick={() => setDiv(dv.id)}><i style={{ width: 7, height: 7, borderRadius: 2, background: `var(--div-${dv.id})` }} />{dv.short}</button>)}
              {data.journey.some(j => !j.division) && <button className="chip" aria-pressed={div === 'none'} onClick={() => setDiv('none')}>Messages and general</button>}
              <select className="select sm end" style={{ width: 'auto' }} value={type} onChange={e => setType(e.target.value)} aria-label="Filter by type"><option value="all">All types</option>{types.map(t => <option key={t} value={t}>{typeLabel(t)}</option>)}</select>
            </div>
            <div className="cp-tl">
              <Timeline empty="Nothing matches these filters." items={ordered.map(j => ({ at: j.at, label: j.label, to: j.href, color: j.division ? `var(--div-${j.division})` : 'var(--text-3)', meta: <>{j.division && <span className="row gap4"><i style={{ width: 7, height: 7, borderRadius: 2, background: `var(--div-${j.division})`, display: 'inline-block' }} />{DIVISIONS.find(x => x.id === j.division)?.short}</span>}<span>{typeLabel(j.type)}</span></> }))} />
            </div>
            {(div !== 'all' || type !== 'all') && <Btn size="xs" variant="ghost" onClick={() => { setDiv('all'); setType('all') }}>Show the whole journey ({data.journey.length})</Btn>}
          </Panel>
          <NotesPanel contactId={id} />
          <CommunicationHistory contactId={id} />
        </div>
        <div className="col gap16" style={{ minWidth: 0 }}>
          <RelationshipPanels contactId={id} />
          <ConsentPanel c={c} />
          <RestrictedRow />
        </div>
      </div>
    </div>
    {task && <NewTask onClose={() => setTask(false)} defaults={{ title: `Follow up with ${first}`, related: { type: 'contact', id }, division: c.divisions[0] }} />}
    {edit && <EditProfileModal c={c} onClose={() => setEdit(false)} />}
  </>
}
