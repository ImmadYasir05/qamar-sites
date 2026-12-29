import { useEffect, useRef, useState } from 'react'
import type { EmailBlock, EmailCampaign, EmailTemplate } from '@/data/types'
import { useDB } from '@/data/db'
import { workspace, core } from '@/services'
import { Btn, DataTable, Status, Panel, Field, Modal, Empty, Callout, Badge, Seg, Menu, UserAvatar, SearchInput, attempt, confirm, toast, When } from '@/ui/kit'
import { EmailPreview } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { useScope } from '@/shell/division'
import { fmtDateTime, fullName, plural, cx } from '@/lib/format'
import { navigate, setQuery } from '@/lib/router'
import { uid } from '@/lib/ids'
import { clone, goTab, BLOCK_TYPES, PLACEHOLDERS, unknownPlaceholders, toLocalInput, fromLocalInput } from './shared'

const NOT_SENT = 'Nothing will be sent: sending needs an approved email integration and audience permissions.'

export default function EmailTab({ query }: { query: URLSearchParams }) {
  const id = query.get('id')
  const view = query.get('view') === 'templates' ? 'templates' : 'emails'
  const [useTpl, setUseTpl] = useState<EmailTemplate | 'blank' | null>(null)
  const creating = query.get('new') === '1'
  if (id) return <EmailEditor id={id} />
  return <>
    <div className="filters">
      <Seg label="View" value={view} onChange={v => setQuery({ view: v === 'emails' ? undefined : v })} options={[{ id: 'emails', label: 'Emails', icon: 'mail' }, { id: 'templates', label: 'Templates', icon: 'grid' }]} />
      <span className="end" />
      <Btn size="sm" icon="plus" perm="marketing.write" onClick={() => setQuery({ new: '1' })}>New email</Btn>
    </div>
    {view === 'emails' ? <EmailList /> : <TemplateGallery onUse={t => setUseTpl(t)} />}
    {(useTpl || creating) && <UseTemplate initial={useTpl ?? undefined} onClose={() => { setUseTpl(null); setQuery({ new: undefined }) }} />}
  </>
}

function EmailList() {
  const { scope } = useScope()
  const rows = useDB(d => d.emailCampaigns.map(e => ({ e, campaign: d.campaigns.find(c => c.id === e.campaignId), seg: d.segments.find(s => s.id === e.segmentId), aud: workspace.audienceFor(e.segmentId, e.category, d) }))
    .filter(r => scope === 'all' || r.campaign?.division === scope), [scope])
  const table = (list: typeof rows, empty: string) => <DataTable rows={list} rowKey={r => r.e.id} onRowClick={r => setQuery({ id: r.e.id }, false)} initialSort={{ key: 'updated', dir: -1 }}
    empty={<Empty icon="mail" title={empty} />}
    columns={[
      { key: 'name', header: 'Email', sort: r => r.e.name, render: r => <div style={{ minWidth: 0 }}><div className="strong ellipsis">{r.e.name}</div><div className="xs faint ellipsis">{r.e.subject}</div></div> },
      { key: 'status', header: 'Status', sort: r => r.e.status, render: r => <Status value={r.e.status} /> },
      { key: 'campaign', header: 'Campaign', render: r => r.campaign ? <span className="small">{r.campaign.name}</span> : <span className="faint small">None</span> },
      { key: 'aud', header: 'Audience', render: r => r.seg ? <span className="small">{r.seg.name} <span className="faint tnum">· {r.aud.eligible.length} eligible</span></span> : <span className="faint small">No segment</span> },
      { key: 'when', header: 'Scheduled', render: r => r.e.scheduledFor && r.e.status === 'scheduled-demo' ? <span className="small tnum">{fmtDateTime(r.e.scheduledFor)}</span> : <span className="faint">—</span> },
      { key: 'updated', header: 'Updated', sort: r => r.e.updatedAt, render: r => <span className="small faint"><When iso={r.e.updatedAt} /></span> },
      { key: 'author', header: 'Author', render: r => <UserAvatar id={r.e.authorId} /> },
    ]}
    mobileCard={r => <><div className="row between"><span className="strong">{r.e.name}</span><Status value={r.e.status} /></div><div className="xs faint mt4">{r.e.subject}</div></>} />
  const marketing = rows.filter(r => r.e.category === 'marketing'), transactional = rows.filter(r => r.e.category === 'transactional')
  return <div className="col gap16">
    <Callout tone="info">{NOT_SENT}</Callout>
    <div><div className="section-title"><Badge tone="rust" plain>Marketing</Badge><span className="faint small" style={{ fontWeight: 400 }}>Newsletters and announcements. Only sent to people with marketing consent, always with an unsubscribe link.</span></div>{table(marketing, 'No marketing emails yet')}</div>
    <div><div className="section-title"><Badge tone="info" plain>Transactional</Badge><span className="faint small" style={{ fontWeight: 400 }}>Messages about something a person applied for, booked or bought. No promotional content.</span></div>{table(transactional, 'No transactional emails yet. Automations prepare these from templates.')}</div>
  </div>
}

function TemplateGallery({ onUse }: { onUse: (t: EmailTemplate) => void }) {
  const templates = useDB(d => d.emailTemplates)
  const sample = useDB(d => ({ c: d.contacts.find(c => c.id === 'con_layla') ?? d.contacts[0], e: d.experiences.find(e => e.id === 'exp_bangladesh') }))
  const [cat, setCat] = useState<'all' | 'marketing' | 'transactional'>('all')
  const [open, setOpen] = useState<EmailTemplate | null>(null)
  const list = templates.filter(t => cat === 'all' || t.category === cat)
  return <>
    <div className="filters"><Seg label="Category" value={cat} onChange={setCat} options={[{ id: 'all', label: `All ${templates.length}` }, { id: 'marketing', label: 'Marketing' }, { id: 'transactional', label: 'Transactional' }]} /><span className="end faint small">Previews use a sample contact and the Bangladesh retreat</span></div>
    <div className="grid g3">{list.map(t => <div key={t.id} className="mk-tpl">
      <button className="pv" style={{ border: 0, padding: 0, cursor: 'zoom-in', textAlign: 'left' }} onClick={() => setOpen(t)} aria-label={`Preview ${t.name}`}><div><EmailPreview subject={t.subject} preview={t.preview} blocks={t.blocks} contact={sample.c} experience={sample.e} category={t.category} /></div></button>
      <div style={{ padding: '10px 12px' }} className="col gap4">
        <div className="row between"><span className="strong">{t.name}</span><Badge tone={t.category === 'marketing' ? 'rust' : 'info'} plain>{t.category === 'marketing' ? 'Marketing' : 'Transactional'}</Badge></div>
        <div className="xs faint ellipsis">{t.subject}</div>
        <div className="row mt4"><Btn size="xs" variant="ghost" icon="eye" onClick={() => setOpen(t)}>Preview</Btn><Btn size="xs" className="end" icon="plus" perm="marketing.write" onClick={() => onUse(t)}>Use template</Btn></div>
      </div>
    </div>)}</div>
    <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''} sub={`${open?.blocks.length ?? 0} blocks · ${open?.category}`} size="wide" footer={<><Btn onClick={() => setOpen(null)}>Close</Btn><Btn variant="primary" icon="plus" perm="marketing.write" onClick={() => { if (open) onUse(open); setOpen(null) }}>Use template</Btn></>}>
      {open && <EmailPreview subject={open.subject} preview={open.preview} blocks={open.blocks} contact={sample.c} experience={sample.e} category={open.category} />}
    </Modal>
  </>
}

function UseTemplate({ initial, onClose }: { initial?: EmailTemplate | 'blank'; onClose: () => void }) {
  const d = useDB(d => ({ templates: d.emailTemplates, campaigns: d.campaigns, segments: d.segments }))
  const [tplId, setTplId] = useState(initial && initial !== 'blank' ? initial.id : 'tpl_retreat_announce')
  const tpl = d.templates.find(t => t.id === tplId)
  const [name, setName] = useState(initial && initial !== 'blank' ? initial.name : '')
  const [campaignId, setCampaignId] = useState('')
  const [segmentId, setSegmentId] = useState('')
  const create = () => {
    const camp = d.campaigns.find(c => c.id === campaignId)
    const e = workspace.emailFromTemplate(tplId, { name: name.trim() || tpl?.name || 'Untitled email', campaignId: campaignId || undefined, segmentId: segmentId || camp?.segmentId })
    if (attempt(() => { workspace.saveEmail(e); return true }, 'Email draft created')) navigate(`/marketing?tab=email&id=${e.id}`)
  }
  return <Modal open onClose={onClose} title="New email" sub="Starts as a draft. Nothing is sent." footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" icon="check" perm="marketing.write" onClick={create}>Create draft</Btn></>}>
    <div className="form-grid">
      <Field label="Template" className="full"><select className="select" value={tplId} onChange={e => { setTplId(e.target.value); const t = d.templates.find(x => x.id === e.target.value); if (t && !name) setName(t.name) }}>
        <optgroup label="Marketing">{d.templates.filter(t => t.category === 'marketing').map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
        <optgroup label="Transactional">{d.templates.filter(t => t.category === 'transactional').map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
      </select></Field>
      <Field label="Name" className="full" hint="Internal name. Recipients see the subject line."><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder={tpl?.name} /></Field>
      <Field label="Campaign"><select className="select" value={campaignId} onChange={e => { setCampaignId(e.target.value); const c = d.campaigns.find(x => x.id === e.target.value); if (c?.segmentId && !segmentId) setSegmentId(c.segmentId) }}><option value="">None</option>{d.campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
      <Field label="Segment"><select className="select" value={segmentId} onChange={e => setSegmentId(e.target.value)}><option value="">Choose later</option>{d.segments.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
    </div>
    {tpl && <div className="mt12 small muted">{tpl.category === 'marketing' ? 'Marketing template: only consented contacts can receive it.' : 'Transactional template: for people who applied, booked or bought something.'} Subject: “{tpl.subject}”</div>}
  </Modal>
}

// ---------------------------------------------------------------- editor
type FocusTarget = { kind: 'subject' | 'preview' } | { kind: 'block'; id: string; field: 'content' | 'meta' }

function EmailEditor({ id }: { id: string }) {
  const stored = useDB(d => d.emailCampaigns.find(e => e.id === id), [id])
  const [draft, setDraft] = useState<EmailCampaign | null>(() => stored ? clone(stored) : null)
  useEffect(() => { setDraft(stored ? clone(stored) : null) }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (stored) core.trackRecent('email', stored.id, stored.name, `/marketing?tab=email&id=${stored.id}`) }, [stored?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const [focus, setFocus] = useState<FocusTarget | null>(null)
  const [recipientId, setRecipientId] = useState<string>('')
  const [asQuery, setAsQuery] = useState('')
  const [expOverride, setExpOverride] = useState('')
  const [scheduling, setScheduling] = useState(false)
  const [when, setWhen] = useState('')
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const refs = useRef(new Map<string, HTMLInputElement | HTMLTextAreaElement>())

  const ctx = useDB(d => {
    if (!draft) return null
    const campaign = d.campaigns.find(c => c.id === draft.campaignId)
    const aud = workspace.audienceFor(draft.segmentId, draft.category, d)
    const exp = d.experiences.find(e => e.id === (expOverride || campaign?.experienceId))
    const matches = asQuery.trim() ? d.contacts.filter(c => c.status === 'active' && `${fullName(c)} ${c.email}`.toLowerCase().includes(asQuery.trim().toLowerCase())).slice(0, 6) : []
    return { campaign, aud, exp, matches, campaigns: d.campaigns, segments: d.segments, experiences: d.experiences.filter(e => e.status !== 'archived'), contacts: d.contacts }
  }, [draft, expOverride, asQuery])

  if (!stored || !draft || !ctx) return <Empty icon="mail" title="Email not found" action={<Btn size="sm" onClick={() => goTab('email')}>All emails</Btn>} />

  const recipient = ctx.contacts.find(c => c.id === recipientId) ?? (draft.category === 'marketing' ? ctx.aud.eligible[0] : ctx.aud.members[0]) ?? ctx.contacts.find(c => c.id === 'con_layla')
  const contentKey = (e: EmailCampaign) => JSON.stringify([e.name, e.subject, e.preview, e.segmentId, e.blocks, e.category, e.campaignId])
  const dirty = contentKey(stored) !== contentKey(draft)
  const locked = stored.status === 'approved' || stored.status === 'scheduled-demo'
  const set = (p: Partial<EmailCampaign>) => setDraft({ ...draft, ...p })
  const setBlock = (bid: string, p: Partial<EmailBlock>) => set({ blocks: draft.blocks.map(b => b.id === bid ? { ...b, ...p } : b) })
  const move = (i: number, dir: -1 | 1) => { const b = [...draft.blocks]; const j = i + dir; if (j < 0 || j >= b.length) return; [b[i], b[j]] = [b[j], b[i]]; set({ blocks: b }) }
  const remove = (bid: string) => { const prev = draft.blocks; set({ blocks: prev.filter(b => b.id !== bid) }); toast('Block removed', { tone: 'info', action: { label: 'Undo', onClick: () => setDraft(cur => cur ? { ...cur, blocks: prev } : cur) } }) }
  const add = (type: EmailBlock['type'], at?: number) => {
    const defaults: Record<EmailBlock['type'], Partial<EmailBlock>> = { heading: { content: 'A new heading' }, text: { content: 'Write something warm and clear, {{first_name}}.' }, button: { content: 'Read more', meta: '{{site_url}}' }, details: { content: '{{experience_dates}} · {{experience_destination}}' }, quote: { content: 'Where y(our) potential is vast.' }, divider: { content: '' }, image: { content: 'Photo caption' } }
    const b: EmailBlock = { id: uid('blk'), type, content: '', ...defaults[type] }
    const blocks = [...draft.blocks]; blocks.splice(at ?? blocks.length, 0, b); set({ blocks }); setFocus({ kind: 'block', id: b.id, field: 'content' })
    setTimeout(() => refs.current.get(`${b.id}:content`)?.focus(), 30)
  }
  const insertPlaceholder = (key: string) => {
    const token = `{{${key}}}`
    const f = focus ?? { kind: 'block' as const, id: draft.blocks.find(b => b.type === 'text')?.id ?? draft.blocks[0]?.id, field: 'content' as const }
    const refKey = f.kind === 'block' ? `${f.id}:${f.field}` : f.kind
    const el = refs.current.get(refKey)
    const cur = f.kind === 'block' ? (draft.blocks.find(b => b.id === f.id)?.[f.field] ?? '') : draft[f.kind]
    const s = el?.selectionStart ?? cur.length, e = el?.selectionEnd ?? cur.length
    const next = cur.slice(0, s) + token + cur.slice(e)
    if (f.kind === 'block') setBlock(f.id!, { [f.field]: next }); else set({ [f.kind]: next })
    setTimeout(() => { if (el) { el.focus(); el.setSelectionRange(s + token.length, s + token.length) } }, 20)
  }
  const reg = (k: string) => (el: HTMLInputElement | HTMLTextAreaElement | null) => { if (el) refs.current.set(k, el); else refs.current.delete(k) }

  const save = async (patch: Partial<EmailCampaign> = {}, msg = 'Email saved') => {
    let next = { ...draft, ...patch }
    if (locked && dirty && !patch.status) {
      if (!await confirm({ title: 'Return to draft?', body: 'This email was approved. Changing it sends it back to draft so the founder can approve the new version.', confirmLabel: 'Save as draft' })) return false
      next = { ...next, status: 'draft', scheduledFor: undefined }
    }
    const ok = attempt(() => { workspace.saveEmail(clone(next)); return true }, msg)
    if (ok) setDraft(clone({ ...next, updatedAt: new Date().toISOString() }))
    return !!ok
  }
  const problems: string[] = []
  if (!draft.subject.trim()) problems.push('Add a subject line.')
  if (!draft.segmentId) problems.push('Choose a segment.')
  if (!draft.blocks.length) problems.push('Add at least one block.')
  if (draft.category === 'marketing' && draft.segmentId && !ctx.aud.eligible.length) problems.push('No one in this segment has marketing consent.')
  const unknown = unknownPlaceholders([draft.subject, draft.preview, ...draft.blocks.flatMap(b => [b.content, b.meta ?? ''])])
  const canApprove = core.can('settings.manage')

  const statusBar = () => {
    switch (stored.status) {
      case 'draft': return <Btn size="sm" variant="primary" icon="send" perm="marketing.write" disabled={problems.length > 0} title={problems[0]} onClick={() => save({ status: 'ready-for-review' }, 'Submitted for review. The founder can approve it.')}>Submit for review</Btn>
      case 'ready-for-review': return <>
        <Btn size="sm" variant="ghost" perm="marketing.write" onClick={() => save({ status: 'draft' }, 'Returned to draft')}>{canApprove ? 'Request changes' : 'Withdraw'}</Btn>
        <Btn size="sm" variant="primary" icon="check" perm="settings.manage" title={canApprove ? undefined : 'Only the founder can approve email'} onClick={() => save({ status: 'approved' }, 'Approved. It can now be scheduled (demo).')}>Approve</Btn>
      </>
      case 'approved': return <>
        <Btn size="sm" variant="ghost" perm="marketing.write" onClick={() => save({ status: 'draft' }, 'Returned to draft')}>Back to draft</Btn>
        <Btn size="sm" variant="primary" icon="clock" perm="marketing.write" onClick={() => { setWhen(toLocalInput(new Date(Date.now() + 86400000).toISOString()).slice(0, 11) + '19:00'); setScheduling(true) }}>Schedule (demo)</Btn>
      </>
      case 'scheduled-demo': return <Btn size="sm" variant="ghost" icon="x" perm="marketing.write" onClick={() => save({ status: 'approved', scheduledFor: undefined }, 'Schedule removed')}>Unschedule</Btn>
    }
  }
  const steps: EmailCampaign['status'][] = ['draft', 'ready-for-review', 'approved', 'scheduled-demo']
  const si = steps.indexOf(stored.status)

  return <div className="col gap16">
    <div className="row wrap gap12">
      <Btn size="sm" variant="ghost" icon="chevronLeft" onClick={() => goTab('email')}>All emails</Btn>
      <span className="strong" style={{ fontSize: 15 }}>{stored.name}</span><Status value={stored.status} />
      <Badge tone={draft.category === 'marketing' ? 'rust' : 'info'} plain>{draft.category === 'marketing' ? 'Marketing' : 'Transactional'}</Badge>
      <div className="end row wrap gap8">
        {dirty && <span className="xs faint">Unsaved changes</span>}
        {dirty && <Btn size="sm" variant="ghost" onClick={() => setDraft(clone(stored))}>Discard</Btn>}
        <Btn size="sm" icon="check" perm="marketing.write" disabled={!dirty} onClick={() => save()}>Save</Btn>
        {!dirty && statusBar()}
        <Menu align="end" items={[
          { label: 'Duplicate as draft', icon: 'copy', perm: 'marketing.write', onClick: () => { const c = { ...clone(draft), id: uid('em'), name: `${draft.name} (copy)`, status: 'draft' as const, scheduledFor: undefined, blocks: draft.blocks.map(b => ({ ...b, id: uid('blk') })) }; if (attempt(() => { workspace.saveEmail(c); return true }, 'Duplicated')) navigate(`/marketing?tab=email&id=${c.id}`) } },
          ...(ctx.campaign ? [{ label: 'Open campaign', icon: 'megaphone', onClick: () => goTab('campaigns', { campaign: ctx.campaign!.id }) }] : []),
        ]} trigger={p => <Btn size="sm" variant="ghost" icon="more" title="More actions" {...p} />} />
      </div>
    </div>

    <div className="row gap4 small" aria-label="Approval progress">{steps.map((s, i) => <span key={s} className="row gap4" style={{ color: i <= si ? 'var(--text)' : 'var(--text-3)' }}>{i > 0 && <Icon name="chevron" size={12} />}<Icon name={i < si ? 'checkCircle' : i === si ? 'dot' : 'dot'} size={14} />{s === 'draft' ? 'Draft' : s === 'ready-for-review' ? 'Ready for review' : s === 'approved' ? 'Approved by founder' : 'Scheduled (demo)'}</span>)}</div>
    {stored.status === 'scheduled-demo' && <Callout tone="warn">Scheduled (demo) for {fmtDateTime(stored.scheduledFor)} New York time. {NOT_SENT}</Callout>}
    {stored.status === 'ready-for-review' && !canApprove && <Callout tone="info">Waiting for the founder’s approval. Your role can edit and resubmit but cannot approve.</Callout>}
    {stored.status !== 'scheduled-demo' && <Callout tone="info">{NOT_SENT}</Callout>}
    {dirty && !['draft'].includes(stored.status) && <Callout tone="warn">Saving changes returns this email to draft for a new approval.</Callout>}

    <div className="grid g2" style={{ alignItems: 'start' }}>
      <div className="col gap16">
        <Panel title="Details">
          <div className="form-grid">
            <Field label="Internal name" className="full"><input className="input" value={draft.name} onChange={e => set({ name: e.target.value })} /></Field>
            <Field label={<span className="row between">Subject line <span className="xs faint tnum">{draft.subject.length}/70</span></span>} className="full" error={!draft.subject.trim() ? 'Required' : undefined}><input className="input" ref={reg('subject')} value={draft.subject} onFocus={() => setFocus({ kind: 'subject' })} onChange={e => set({ subject: e.target.value })} /></Field>
            <Field label={<span className="row between">Preview text <span className="xs faint tnum">{draft.preview.length}/110</span></span>} className="full" hint="Shown after the subject in most inboxes."><input className="input" ref={reg('preview')} value={draft.preview} onFocus={() => setFocus({ kind: 'preview' })} onChange={e => set({ preview: e.target.value })} /></Field>
            <Field label="Campaign"><select className="select" value={draft.campaignId ?? ''} onChange={e => set({ campaignId: e.target.value || undefined })}><option value="">None</option>{ctx.campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Segment"><select className="select" value={draft.segmentId ?? ''} onChange={e => set({ segmentId: e.target.value || undefined })}><option value="">Choose a segment</option>{ctx.segments.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Category" className="full" hint={draft.category === 'marketing' ? 'Marketing: newsletters and announcements. Only consented contacts receive it, with an unsubscribe link.' : 'Transactional: about something the person applied for, booked or bought. No promotional content, so consent rules for marketing do not apply.'}>
              <Seg label="Category" value={draft.category} onChange={v => set({ category: v })} options={[{ id: 'marketing', label: 'Marketing' }, { id: 'transactional', label: 'Transactional' }]} />
            </Field>
          </div>
          {draft.segmentId && <div className="stats mt12" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="stat"><div className="k">In segment</div><div className="v">{ctx.aud.members.length}</div></div>
            <div className="stat"><div className="k">Eligible</div><div className="v">{ctx.aud.eligible.length}</div></div>
            <div className="stat"><div className="k">Excluded (no consent)</div><div className="v">{ctx.aud.excluded}</div></div>
          </div>}
        </Panel>

        <Panel title="Content" sub={`${plural(draft.blocks.length, 'block')}`} actions={<>
          <Menu items={[{ header: 'Insert into the selected field' }, ...PLACEHOLDERS.map(p => ({ label: p.label, hint: `{{${p.key}}}`, onClick: () => insertPlaceholder(p.key) }))]} trigger={p => <Btn size="xs" icon="tag" {...p}>Insert placeholder</Btn>} />
          <Menu align="end" items={BLOCK_TYPES.map(b => ({ label: b.label, icon: b.icon, onClick: () => add(b.id) }))} trigger={p => <Btn size="xs" icon="plus" {...p}>Add block</Btn>} />
        </>}>
          {!draft.blocks.length && <Empty icon="mail" title="No blocks yet" body="Add a heading, some text and a button." />}
          <div className="col gap8">{draft.blocks.map((b, i) => {
            const isF = focus?.kind === 'block' && focus.id === b.id
            const common = { onFocus: (field: 'content' | 'meta') => () => setFocus({ kind: 'block', id: b.id, field }) }
            return <div key={b.id} className={cx('mk-block', isF && 'focus')}>
              <div className="row gap4">
                <select className="select sm" style={{ width: 128 }} value={b.type} onChange={e => setBlock(b.id, { type: e.target.value as EmailBlock['type'] })} aria-label="Block type">{BLOCK_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select>
                <span className="end" />
                <Btn size="xs" variant="ghost" icon="chevronUp" title="Move up" disabled={i === 0} onClick={() => move(i, -1)} />
                <Btn size="xs" variant="ghost" icon="chevronDown" title="Move down" disabled={i === draft.blocks.length - 1} onClick={() => move(i, 1)} />
                <Menu align="end" items={[{ header: 'Insert below' }, ...BLOCK_TYPES.map(t => ({ label: t.label, icon: t.icon, onClick: () => add(t.id, i + 1) })), { sep: true }, { label: 'Remove block', icon: 'trash', danger: true, onClick: () => remove(b.id) }]} trigger={p => <Btn size="xs" variant="ghost" icon="more" title="Block actions" {...p} />} />
              </div>
              {b.type === 'divider' ? <div className="xs faint mt8">A thin line between sections.</div>
                : b.type === 'heading' || b.type === 'button' || b.type === 'image' ? <input className="input sm mt8" ref={reg(`${b.id}:content`)} value={b.content} placeholder={b.type === 'button' ? 'Button label' : b.type === 'image' ? 'Image caption (image itself is a placeholder)' : 'Heading'} onFocus={common.onFocus('content')} onChange={e => setBlock(b.id, { content: e.target.value })} />
                : <textarea className="textarea mt8" rows={b.type === 'text' ? 3 : 2} ref={reg(`${b.id}:content`)} value={b.content} onFocus={common.onFocus('content')} onChange={e => setBlock(b.id, { content: e.target.value })} />}
              {b.type === 'button' && <input className="input sm mt4" ref={reg(`${b.id}:meta`)} value={b.meta ?? ''} placeholder="Link, e.g. {{experience_url}}" onFocus={common.onFocus('meta')} onChange={e => setBlock(b.id, { meta: e.target.value })} aria-label="Button link" />}
            </div>
          })}</div>
          {unknown.length > 0 && <div className="mt12"><Callout tone="warn">These placeholders are filled by an automation or the payment provider and stay visible in the preview: {unknown.map(k => <code key={k} style={{ marginRight: 4 }}>{`{{${k}}}`}</code>)}</Callout></div>}
        </Panel>
      </div>

      <div className="col gap16" style={{ position: 'sticky', top: 64 }}>
        <Panel title="Preview" sub="Personalised for one recipient. Not sent." actions={<Seg label="Width" value={device} onChange={setDevice} options={[{ id: 'desktop', label: 'Desktop' }, { id: 'mobile', label: 'Mobile' }]} />}>
          <div className="form-grid mb12">
            <Field label="Recipient from segment"><select className="select sm" value={recipient?.id ?? ''} onChange={e => setRecipientId(e.target.value)}>
              {!(draft.category === 'marketing' ? ctx.aud.eligible : ctx.aud.members).length && <option value="">Sample recipient</option>}
              {recipient && !(draft.category === 'marketing' ? ctx.aud.eligible : ctx.aud.members).some(c => c.id === recipient.id) && <option value={recipient.id}>{fullName(recipient)} (preview as)</option>}
              {(draft.category === 'marketing' ? ctx.aud.eligible : ctx.aud.members).map(c => <option key={c.id} value={c.id}>{fullName(c)}</option>)}
            </select></Field>
            <Field label="Experience"><select className="select sm" value={expOverride || ctx.campaign?.experienceId || ''} onChange={e => setExpOverride(e.target.value)}><option value="">None</option>{ctx.experiences.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select></Field>
            <div className="full" style={{ position: 'relative' }}>
              <SearchInput value={asQuery} onChange={setAsQuery} placeholder="Test preview: preview as any contact" />
              {ctx.matches.length > 0 && <div className="panel mt4" style={{ position: 'absolute', zIndex: 5, left: 0, right: 0, boxShadow: 'var(--shadow-2)' }}><div className="divide">{ctx.matches.map(c => {
                const ok = c.consent.marketingEmail && !c.consent.unsubscribed
                return <button key={c.id} className="list-row" onClick={() => { setRecipientId(c.id); setAsQuery('') }}><span className="grow">{fullName(c)} <span className="xs faint">{c.email}</span></span>{draft.category === 'marketing' && !ok && <Badge tone="warn">No consent</Badge>}</button>
              })}</div></div>}
            </div>
          </div>
          {recipient && draft.category === 'marketing' && !(recipient.consent.marketingEmail && !recipient.consent.unsubscribed) && <div className="mb12"><Callout tone="warn">{fullName(recipient)} has not consented to marketing email, so they would be excluded. This is a test preview only.</Callout></div>}
          <div style={{ maxWidth: device === 'mobile' ? 380 : undefined, margin: '0 auto' }}>
            <EmailPreview subject={draft.subject} preview={draft.preview} blocks={draft.blocks} contact={recipient} experience={ctx.exp} category={draft.category} />
          </div>
        </Panel>
        {problems.length > 0 && stored.status === 'draft' && <Panel title="Before review"><ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>{problems.map(p => <li key={p}>{p}</li>)}</ul></Panel>}
      </div>
    </div>

    <Modal open={scheduling} onClose={() => setScheduling(false)} title="Schedule (demo)" sub="Records an intended send time. Nothing is sent."
      footer={<><Btn onClick={() => setScheduling(false)}>Cancel</Btn><Btn variant="primary" icon="clock" disabled={!when || new Date(when) < new Date()} onClick={async () => { if (await save({ status: 'scheduled-demo', scheduledFor: fromLocalInput(when) }, 'Scheduled (demo). Nothing will be sent.')) setScheduling(false) }}>Schedule (demo)</Btn></>}>
      <div className="col gap12">
        <Field label="Send time (your local time)" error={when && new Date(when) < new Date() ? 'Choose a time in the future' : undefined}><input type="datetime-local" className="input" value={when} onChange={e => setWhen(e.target.value)} /></Field>
        <div className="small muted">{ctx.aud.eligible.length} eligible recipients · {ctx.aud.excluded} excluded without consent.</div>
        <Callout tone="warn">{NOT_SENT}</Callout>
      </div>
    </Modal>
  </div>
}
export { NOT_SENT }
