import { useEffect, useMemo, useState } from 'react'
import type { Campaign, CampaignStatus } from '@/data/types'
import { useDB } from '@/data/db'
import { workspace, core } from '@/services'
import { Btn, DataTable, Status, DivTag, Panel, Field, Modal, Empty, Callout, Badge, Capacity, KV, UserAvatar, UserSelect, Verified, attempt, confirm, Seg } from '@/ui/kit'
import { BarChart, Legend } from '@/ui/charts'
import { useScope, inScope } from '@/shell/division'
import { fmtDate, fmtRange, relDay, today, diffDays, plural, cx } from '@/lib/format'
import { navigate, setQuery } from '@/lib/router'
import { uid } from '@/lib/ids'
import { clone, goTab, weeklyApplications, MK_FOLDERS } from './shared'
import { capacity as appCapacity } from '@/services/applications'

const STATUSES: CampaignStatus[] = ['planning', 'draft', 'scheduled', 'active', 'completed']
const CHANNELS: Campaign['channels'] = ['email', 'instagram', 'whatsapp', 'website']
const CH_LABEL: Record<string, string> = { email: 'Email', instagram: 'Instagram', whatsapp: 'WhatsApp', website: 'Website' }

export default function Campaigns({ query }: { query: URLSearchParams }) {
  const id = query.get('campaign')
  const creating = query.get('new') === '1'
  return <>
    {id ? <CampaignWorkspace id={id} /> : <CampaignList status={query.get('status') ?? ''} />}
    {creating && <NewCampaign onClose={() => setQuery({ new: undefined })} />}
  </>
}

function CampaignList({ status }: { status: string }) {
  const { scope } = useScope()
  const rows = useDB(d => d.campaigns.filter(c => inScope(scope, c.division) && (!status || c.status === status)).map(c => ({
    c, exp: d.experiences.find(e => e.id === c.experienceId), seg: d.segments.find(s => s.id === c.segmentId),
    emails: d.emailCampaigns.filter(e => e.campaignId === c.id).length, posts: d.socialPosts.filter(p => p.campaignId === c.id).length,
    next: c.milestones.filter(m => !m.done).sort((a, b) => a.date.localeCompare(b.date))[0],
  })), [scope, status])
  return <>
    <div className="filters">
      <Seg label="Status" value={status || 'all'} onChange={v => setQuery({ status: v === 'all' ? undefined : v })} options={[{ id: 'all', label: 'All' }, ...STATUSES.map(s => ({ id: s, label: s[0].toUpperCase() + s.slice(1) }))]} />
      <span className="end faint small">{plural(rows.length, 'campaign')}</span>
    </div>
    <DataTable rows={rows} rowKey={r => r.c.id} onRowClick={r => setQuery({ campaign: r.c.id }, false)} initialSort={{ key: 'start', dir: -1 }}
      empty={<Empty icon="megaphone" title="No campaigns here" body="Create a campaign linked to a retreat or event." action={<Btn size="sm" variant="primary" icon="plus" perm="marketing.write" onClick={() => setQuery({ new: '1' })}>New campaign</Btn>} />}
      columns={[
        { key: 'name', header: 'Campaign', sort: r => r.c.name, render: r => <div style={{ minWidth: 0 }}><div className="strong ellipsis">{r.c.name}</div><div className="xs faint ellipsis">{r.exp?.title ?? 'No linked experience'}</div></div> },
        { key: 'div', header: 'Division', render: r => <DivTag id={r.c.division} short />, hideBelow: 900 },
        { key: 'status', header: 'Status', sort: r => r.c.status, render: r => <Status value={r.c.status} /> },
        { key: 'start', header: 'Dates', sort: r => r.c.start, render: r => <span className="small tnum">{fmtRange(r.c.start, r.c.end)}</span> },
        { key: 'seg', header: 'Audience', render: r => <span className="small">{r.seg?.name ?? <span className="faint">None</span>}</span> },
        { key: 'next', header: 'Next milestone', sort: r => r.next?.date ?? 'z', render: r => r.next ? <span className="small"><span className={cx(r.next.date < today() && 'strong')} style={{ color: r.next.date < today() ? 'var(--bad)' : undefined }}>{relDay(r.next.date)}</span> <span className="faint">· {r.next.label}</span></span> : <span className="faint small">All done</span> },
        { key: 'items', header: 'Email · posts', num: true, render: r => <span className="tnum small">{r.emails} · {r.posts}</span> },
        { key: 'owner', header: 'Owner', render: r => <UserAvatar id={r.c.ownerId} /> },
      ]}
      mobileCard={r => <><div className="row between"><span className="strong">{r.c.name}</span><Status value={r.c.status} /></div><div className="xs faint mt4">{fmtRange(r.c.start, r.c.end)} · {r.exp?.title ?? 'No experience'}</div></>} />
  </>
}

// ---------------------------------------------------------------- workspace
function CampaignWorkspace({ id }: { id: string }) {
  const stored = useDB(d => d.campaigns.find(c => c.id === id), [id])
  const [draft, setDraft] = useState<Campaign | null>(() => stored ? clone(stored) : null)
  const [newMs, setNewMs] = useState({ label: '', date: today() })
  useEffect(() => { if (stored) core.trackRecent('campaign', stored.id, stored.name, `/marketing?campaign=${stored.id}`) }, [stored?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setDraft(stored ? clone(stored) : null) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  const ctx = useDB(d => {
    const c = draft
    if (!c) return null
    const exp = d.experiences.find(e => e.id === c.experienceId)
    const apps = exp ? d.applications.filter(a => a.experienceId === exp.id) : []
    return {
      exp, apps, cap: exp ? appCapacity(exp.id, d) : undefined,
      experiences: d.experiences.filter(e => ['published', 'draft'].includes(e.status)),
      segments: d.segments, divisions: d.divisions,
      audience: workspace.audienceFor(c.segmentId, 'marketing', d),
      emails: d.emailCampaigns.filter(e => e.campaignId === c.id),
      posts: d.socialPosts.filter(p => p.campaignId === c.id),
      assets: exp ? d.documents.filter(x => x.experienceId === exp.id) : d.documents.filter(x => MK_FOLDERS.includes(x.folder) && x.division === c.division).slice(0, 4),
    }
  }, [draft])
  if (!stored || !draft || !ctx) return <Empty icon="megaphone" title="Campaign not found" body="It may have been removed." action={<Btn size="sm" onClick={() => goTab('campaigns')}>All campaigns</Btn>} />

  const dirty = JSON.stringify(stored) !== JSON.stringify(draft)
  const set = (p: Partial<Campaign>) => setDraft({ ...draft, ...p })
  const save = (next: Campaign = draft, msg = 'Campaign saved') => { attempt(() => workspace.saveCampaign(clone(next)), msg) }
  const toggleMs = (msId: string) => { const next = { ...draft, milestones: draft.milestones.map(m => m.id === msId ? { ...m, done: !m.done } : m) }; setDraft(next); save({ ...stored, milestones: next.milestones }, 'Milestone updated') }
  const addMs = () => { if (!newMs.label.trim()) return; const next = { ...draft, milestones: [...draft.milestones, { id: uid('ms'), label: newMs.label.trim(), date: newMs.date, done: false }].sort((a, b) => a.date.localeCompare(b.date)) }; setDraft(next); save({ ...stored, milestones: next.milestones }, 'Milestone added'); setNewMs({ label: '', date: today() }) }
  const removeMs = async (msId: string) => { const m = draft.milestones.find(x => x.id === msId); if (!m || !await confirm({ title: 'Remove milestone?', body: `“${m.label}” will be removed from this campaign.`, confirmLabel: 'Remove', danger: true })) return; const next = { ...draft, milestones: draft.milestones.filter(x => x.id !== msId) }; setDraft(next); save({ ...stored, milestones: next.milestones }, 'Milestone removed') }
  const newEmail = () => {
    const e = workspace.emailFromTemplate('tpl_retreat_announce', { name: `${draft.name}: email`, campaignId: draft.id, segmentId: draft.segmentId })
    if (attempt(() => { workspace.saveEmail(e); return true }, 'Email draft created from the retreat announcement template')) navigate(`/marketing?tab=email&id=${e.id}`)
  }
  const weekly = weeklyApplications(ctx.apps)
  const done = draft.milestones.filter(m => m.done).length

  return <div className="col gap16">
    <div className="row wrap gap12">
      <Btn size="sm" variant="ghost" icon="chevronLeft" onClick={() => goTab('campaigns')}>All campaigns</Btn>
      <span className="strong" style={{ fontSize: 15 }}>{stored.name}</span><Status value={stored.status} /><DivTag id={stored.division} />
      <div className="end row gap8">
        {dirty && <span className="xs faint">Unsaved changes</span>}
        {dirty && <Btn size="sm" variant="ghost" onClick={() => setDraft(clone(stored))}>Discard</Btn>}
        <Btn size="sm" variant="primary" icon="check" disabled={!dirty || !draft.name.trim()} perm="marketing.write" onClick={() => save()}>Save</Btn>
      </div>
    </div>
    <div className="grid g-main">
      <div className="col gap16">
        <Panel title="Plan">
          <div className="form-grid">
            <Field label="Name" className="full" error={!draft.name.trim() ? 'A campaign needs a name' : undefined}><input className="input" value={draft.name} onChange={e => set({ name: e.target.value })} /></Field>
            <Field label="Goal" className="full"><textarea className="textarea" rows={2} value={draft.goal} onChange={e => set({ goal: e.target.value })} placeholder="What does success look like?" /></Field>
            <Field label="Status"><select className="select" value={draft.status} onChange={e => set({ status: e.target.value as CampaignStatus })}>{STATUSES.map(s => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select></Field>
            <Field label="Division"><select className="select" value={draft.division} onChange={e => set({ division: e.target.value as Campaign['division'] })}>{ctx.divisions.map(dv => <option key={dv.id} value={dv.id}>{dv.name}</option>)}</select></Field>
            <Field label="Linked experience"><select className="select" value={draft.experienceId ?? ''} onChange={e => set({ experienceId: e.target.value || undefined })}><option value="">None</option>{ctx.experiences.map(e => <option key={e.id} value={e.id}>{e.title}{e.status === 'draft' ? ' (draft)' : ''}</option>)}</select></Field>
            <Field label="Audience segment" hint={draft.segmentId ? `${ctx.audience.eligible.length} can receive marketing email · ${ctx.audience.excluded} excluded without consent` : 'Choose who this campaign is for'}><select className="select" value={draft.segmentId ?? ''} onChange={e => set({ segmentId: e.target.value || undefined })}><option value="">None</option>{ctx.segments.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Starts"><input type="date" className="input" value={draft.start} max={draft.end} onChange={e => set({ start: e.target.value })} /></Field>
            <Field label="Ends"><input type="date" className="input" value={draft.end} min={draft.start} onChange={e => set({ end: e.target.value })} /></Field>
            <Field label="Channels" className="full"><div className="row wrap gap4">{CHANNELS.map(ch => { const on = draft.channels.includes(ch); return <button key={ch} className="chip" aria-pressed={on} onClick={() => set({ channels: on ? draft.channels.filter(x => x !== ch) : [...draft.channels, ch] })}>{CH_LABEL[ch]}</button> })}</div></Field>
            <Field label="Owner"><UserSelect className="select" allowEmpty={false} value={draft.ownerId} onChange={v => set({ ownerId: v ?? draft.ownerId })} /></Field>
          </div>
        </Panel>
        <Panel title="Tracked link (UTM)" actions={<Btn size="xs" variant="ghost" icon="link" onClick={() => goTab('utm', { campaign: draft.id })}>Open in builder</Btn>}>
          <div className="form-grid">
            <Field label="Source"><input className="input" value={draft.utm.source} onChange={e => set({ utm: { ...draft.utm, source: e.target.value } })} /></Field>
            <Field label="Medium"><input className="input" value={draft.utm.medium} onChange={e => set({ utm: { ...draft.utm, medium: e.target.value } })} /></Field>
            <Field label="Campaign" className="full"><input className="input" value={draft.utm.campaign} onChange={e => set({ utm: { ...draft.utm, campaign: e.target.value } })} /></Field>
          </div>
          <div className="mk-url mt12">{workspace.utmUrl(ctx.exp ? `https://www.sahraandsoul.com/retreats` : 'https://www.sahraandsoul.com', draft.utm)}</div>
        </Panel>
        <Panel title="Application activity" sub={ctx.exp ? `Applications per week for ${ctx.exp.title} · fictional demo data` : 'Link an experience to see its applications'}
          actions={ctx.exp && <Btn size="xs" variant="ghost" iconRight="chevron" to={`/applications?experience=${ctx.exp.id}`}>Applications</Btn>}>
          {ctx.exp ? ctx.apps.length ? <><BarChart labels={weekly.labels} series={weekly.series} axisLabels={weekly.axis} height={170} /><div className="mt8"><Legend series={weekly.series} /></div><div className="xs faint mt8">Counted from each application’s submission date. Attribution to a channel needs tracked links and a connected analytics provider.</div></> : <Empty icon="file" title="No applications yet" /> : <Empty icon="compass" title="No linked experience" />}
        </Panel>
        <div className="grid g2">
          <Panel title="Email" tight actions={<Btn size="xs" icon="plus" perm="marketing.write" onClick={newEmail}>From template</Btn>}>
            {ctx.emails.length ? <div className="divide">{ctx.emails.map(e => <button key={e.id} className="list-row" onClick={() => navigate(`/marketing?tab=email&id=${e.id}`)}><span className="grow"><span className="ellipsis" style={{ display: 'block' }}>{e.name}</span><span className="xs faint ellipsis" style={{ display: 'block' }}>{e.subject}</span></span><Status value={e.status} /></button>)}</div> : <Empty icon="mail" title="No emails yet" body="Start from the retreat announcement template." />}
          </Panel>
          <Panel title="Social posts" tight actions={<Btn size="xs" variant="ghost" iconRight="chevron" onClick={() => goTab('social', { view: 'list', campaign: draft.id })}>Planner</Btn>}>
            {ctx.posts.length ? <div className="divide">{ctx.posts.map(p => <button key={p.id} className="list-row" onClick={() => goTab('social', { post: p.id })}><span className="grow"><span className="ellipsis" style={{ display: 'block' }}>{p.caption}</span><span className="xs faint">{p.account} · {p.format}{p.scheduledFor ? ` · ${fmtDate(p.scheduledFor.slice(0, 10))}` : ''}</span></span><Status value={p.status} /></button>)}</div> : <Empty icon="instagram" title="No posts linked" />}
          </Panel>
        </div>
        <Panel title="Assets" sub={ctx.exp ? 'Files linked to the experience' : 'Division marketing files'} actions={<Btn size="xs" variant="ghost" iconRight="chevron" onClick={() => goTab('assets')}>Library</Btn>}>
          {ctx.assets.length ? <div className="mk-thumbs">{ctx.assets.map(a => <div key={a.id} className="mk-asset" style={{ cursor: 'default' }}><div className={`thumb t-${a.tone}`}><span>{a.kind}</span></div><div className="b"><div className="small strong ellipsis">{a.name}</div><div className="xs faint">{a.folder} · {a.permission}</div></div></div>)}</div> : <Empty icon="folder" title="No assets linked" />}
        </Panel>
      </div>

      <div className="col gap16">
        {ctx.exp && ctx.cap && <Panel title="Linked experience" actions={<Btn size="xs" variant="ghost" icon="ext" to={`/experiences/${ctx.exp.id}`} title="Open experience" />}>
          <div className="strong">{ctx.exp.title}</div>
          <div className="small muted mt4">{fmtRange(ctx.exp.startDate, ctx.exp.endDate)} · {ctx.exp.destination}</div>
          <div className="mt4"><Verified v={ctx.exp.verification} compact /></div>
          <div className="mt12"><Capacity taken={ctx.cap.taken} capacity={ctx.cap.capacity} /></div>
          <div className="mt12"><KV items={[
            ['Applications close', ctx.exp.applicationDeadline ? <span>{fmtDate(ctx.exp.applicationDeadline, { year: true })}{Math.abs(diffDays(ctx.exp.applicationDeadline, today())) < 7 && <span className="faint"> · {relDay(ctx.exp.applicationDeadline)}</span>}</span> : <span className="faint">No deadline set</span>],
            ['Applications', <span className="tnum">{ctx.apps.length}</span>],
            ['In review', <span className="tnum">{ctx.cap.pending}</span>],
            ['Accepted', <span className="tnum">{ctx.apps.filter(a => a.status === 'accepted').length}</span>],
            ['Waitlisted', <span className="tnum">{ctx.cap.waitlist}</span>],
          ]} /></div>
        </Panel>}
        <Panel title="Milestones" sub={`${done} of ${draft.milestones.length} done`}>
          {draft.milestones.length ? <div className="checklist">{draft.milestones.map(m => <label key={m.id}>
            <input type="checkbox" checked={m.done} onChange={() => toggleMs(m.id)} disabled={!core.can('marketing.write')} />
            <span className={cx('grow', m.done && 'done')}>{m.label}<span className="xs faint" style={{ display: 'block' }}>{fmtDate(m.date)}{!m.done && m.date < today() ? ' · overdue' : ''}</span></span>
            <Btn size="xs" variant="ghost" icon="trash" title="Remove milestone" perm="marketing.write" onClick={e => { e.preventDefault(); removeMs(m.id) }} />
          </label>)}</div> : <div className="faint small">No milestones yet.</div>}
          <div className="row gap4 mt12">
            <input className="input sm grow" placeholder="New milestone" value={newMs.label} onChange={e => setNewMs({ ...newMs, label: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') addMs() }} />
            <input type="date" className="input sm" style={{ width: 132 }} value={newMs.date} onChange={e => setNewMs({ ...newMs, date: e.target.value })} aria-label="Milestone date" />
            <Btn size="sm" icon="plus" title="Add milestone" perm="marketing.write" disabled={!newMs.label.trim()} onClick={addMs} />
          </div>
        </Panel>
        <Panel title="Audience">
          {draft.segmentId ? <>
            <div className="row between"><span className="small">{ctx.segments.find(s => s.id === draft.segmentId)?.name}</span><Btn size="xs" variant="ghost" onClick={() => goTab('segments', { segment: draft.segmentId })}>Rules</Btn></div>
            <div className="stats mt8" style={{ gridTemplateColumns: '1fr 1fr' }}><div className="stat"><div className="k">Can be emailed</div><div className="v">{ctx.audience.eligible.length}</div></div><div className="stat"><div className="k">Excluded</div><div className="v">{ctx.audience.excluded}</div></div></div>
            <div className="xs faint mt8">People without marketing consent, or who unsubscribed, are never counted for marketing email.</div>
          </> : <div className="faint small">No segment selected.</div>}
        </Panel>
      </div>
    </div>
  </div>
}

// ---------------------------------------------------------------- create flow (Demo Scene 6)
function NewCampaign({ onClose }: { onClose: () => void }) {
  const opts = useDB(d => ({ experiences: d.experiences.filter(e => ['published', 'draft'].includes(e.status) && e.endDate >= today()), segments: d.segments }))
  const [step, setStep] = useState(0)
  const [expId, setExpId] = useState(() => opts.experiences.some(e => e.id === 'exp_bangladesh') ? 'exp_bangladesh' : opts.experiences[0]?.id ?? '')
  const exp = opts.experiences.find(e => e.id === expId)
  const [name, setName] = useState('')
  const [segId, setSegId] = useState('seg_alumnae')
  const [created, setCreated] = useState<Campaign | null>(null)
  useEffect(() => { if (exp && step === 1 && !name) setName(`${exp.title.split(':')[0]}: last call`) }, [step]) // eslint-disable-line react-hooks/exhaustive-deps
  const audiences = useMemo(() => opts.segments.map(s => ({ s, a: workspace.audienceFor(s.id, 'marketing') })), [opts.segments])
  const create = () => {
    const c = workspace.newCampaignFor(exp, name.trim(), segId || undefined)
    if (attempt(() => { workspace.saveCampaign(c); return true }, 'Campaign created')) { setCreated(c); setQuery({ campaign: c.id, tab: 'campaigns' }); setStep(3) }
  }
  const emailFromTemplate = () => {
    if (!created) return
    const e = workspace.emailFromTemplate('tpl_retreat_announce', { name: `${created.name}: email`, campaignId: created.id, segmentId: created.segmentId })
    if (attempt(() => { workspace.saveEmail(e); return true }, 'Email draft created')) navigate(`/marketing?tab=email&id=${e.id}`)
  }
  const steps = ['Experience', 'Name', 'Audience', 'Next steps']
  const footer = step === 3 ? <><Btn onClick={onClose}>Open the campaign</Btn><Btn variant="primary" icon="mail" onClick={emailFromTemplate}>Create email from template</Btn></>
    : <><Btn variant="ghost" onClick={step ? () => setStep(step - 1) : onClose}>{step ? 'Back' : 'Cancel'}</Btn>
      {step < 2 ? <Btn variant="primary" iconRight="chevron" disabled={step === 1 && !name.trim()} onClick={() => setStep(step + 1)}>Continue</Btn> : <Btn variant="primary" icon="check" perm="marketing.write" disabled={!name.trim()} onClick={create}>Create campaign</Btn>}</>
  return <Modal open onClose={onClose} title="New campaign" sub="Campaigns are planning records. Nothing is sent or posted." size="wide" footer={footer}>
    <div className="mk-steps">{steps.map((s, i) => <span key={s} className={cx(i <= step && 'on')}>{i + 1}. {s}</span>)}</div>
    {step === 0 && <div className="col gap8">
      <div className="small muted">Which experience is this campaign for?</div>
      {opts.experiences.map(e => <button key={e.id} className="mk-pick" aria-pressed={e.id === expId} onClick={() => setExpId(e.id)}>
        <span className="grow"><span className="strong" style={{ display: 'block' }}>{e.title}</span><span className="xs faint">{fmtRange(e.startDate, e.endDate)} · {e.destination}{e.applicationDeadline ? ` · applications close ${fmtDate(e.applicationDeadline)}` : ''}</span></span>
        {e.status === 'draft' && <Badge>Draft</Badge>}<DivTag id={e.division} short />
      </button>)}
      <button className="mk-pick" aria-pressed={expId === ''} onClick={() => setExpId('')}><span className="grow"><span className="strong">No experience</span><span className="xs faint" style={{ display: 'block' }}>A brand or community campaign</span></span></button>
    </div>}
    {step === 1 && <div className="col gap12">
      <Field label="Campaign name" hint="Short and specific, so the team recognises it in lists."><input className="input" autoFocus value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && name.trim()) setStep(2) }} /></Field>
      {exp && <Callout tone="info">Milestones are added for you: announcement today, a reminder in 10 days{exp.applicationDeadline ? ` and applications closing on ${fmtDate(exp.applicationDeadline, { year: true })}` : ''}.</Callout>}
    </div>}
    {step === 2 && <div className="col gap8">
      <div className="small muted">Who should hear about it? Only contacts with marketing consent count for marketing email.</div>
      {audiences.map(({ s, a }) => <button key={s.id} className="mk-pick" aria-pressed={s.id === segId} onClick={() => setSegId(s.id)}>
        <span className="grow"><span className="strong" style={{ display: 'block' }}>{s.name}</span><span className="xs faint">{s.description}</span></span>
        <span className="tnum small" style={{ textAlign: 'right' }}><span className="strong">{a.eligible.length}</span> eligible<span className="xs faint" style={{ display: 'block' }}>{a.excluded} excluded without consent</span></span>
      </button>)}
      <button className="mk-pick" aria-pressed={segId === ''} onClick={() => setSegId('')}><span className="grow strong">Choose later</span></button>
    </div>}
    {step === 3 && created && <div className="col gap12">
      <Callout tone="ok">“{created.name}” was created as a draft{exp ? ` and linked to ${exp.title}` : ''}.</Callout>
      <div className="small muted">Next, draft the email from the retreat announcement template. It is personalised for each recipient in the preview, and nothing is sent.</div>
      <KV items={[['Audience', created.segmentId ? opts.segments.find(s => s.id === created.segmentId)?.name : 'Not set'], ['Dates', fmtRange(created.start, created.end)], ['Milestones', created.milestones.map(m => m.label).join(', ') || 'None']]} />
    </div>}
  </Modal>
}
export { CH_LABEL }
