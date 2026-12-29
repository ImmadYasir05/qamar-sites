// Sahra Academy workspace. Offerings are unconfirmed: resources, orders and access records are demonstration data.
import { useEffect, useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Money, Resource, Currency } from '@/data/types'
import { PageHeader, Tabs, Btn, Badge, Status, Verified, Simulated, Stat, Panel, Empty, Callout, Drawer, Modal, Field, KV, DataTable, Seg, SearchInput, attempt, confirm, toast, type Column } from '@/ui/kit'
import { HBars, DIV_COLORS } from '@/ui/charts'
import { ContactLink, EmailPreview } from '@/ui/records'
import { Icon } from '@/ui/icons'
import { useDB, getDB } from '@/data/db'
import { programmes, core } from '@/services'
import { setQuery, navigate } from '@/lib/router'
import { addDays, byCurrency, dateInTz, fmtDate, fmtRange, fmtMoney, fullName, major, plural, relTime, slugify, toMinor, today } from '@/lib/format'
import { uid } from '@/lib/ids'
import { ContactPicker } from '@/pages/strength/shared'

type TabId = 'overview' | 'resources' | 'orders' | 'access' | 'experiences' | 'communications'
const FORMAT_LABEL: Record<Resource['format'], string> = { pdf: 'PDF', workbook: 'Workbook', 'video-course': 'Video course', audio: 'Audio', bundle: 'Bundle' }
const CATEGORIES = ['Journals', 'Teaching resources', 'Workbooks', 'Audio', 'Guides']
const PUBLISH_NOTE = 'Published here means listed in the Academy catalogue inside Sahra Command. Publishing to sahraandsoul.com needs the approved integration.'
const MoneyCell = ({ m }: { m: Money }) => <span className="tnum">{fmtMoney(m)} <span className="xs faint">{m.currency}</span></span>
const moneyList = (list: Money[]) => list.length ? list.map(m => `${fmtMoney(m)} ${m.currency}`).join(' · ') : '$0 USD'

export default function Academy({ query }: PageProps) {
  const tab = (query.get('tab') as TabId) || (query.get('order') ? 'orders' : 'overview')
  const counts = useDB(d => ({ resources: d.resources.length, orders: d.orders.length, access: d.entitlements.filter(e => !e.revokedAt).length }))
  const [newRes, setNewRes] = useState(false)
  return <>
    <PageHeader title="Sahra Academy" sub="Digital resources, orders, access and Academy experiences."
      crumbs={[{ label: 'Divisions' }, { label: 'Sahra Academy' }]}
      meta={<Badge tone="gold">Unconfirmed offering · demo data</Badge>}
      actions={<Btn size="sm" variant="primary" icon="plus" perm="academy.write" onClick={() => setNewRes(true)}>New resource</Btn>} />
    <Tabs<TabId> value={tab} onChange={t => setQuery({ tab: t === 'overview' ? undefined : t, order: undefined, resource: undefined })} tabs={[
      { id: 'overview', label: 'Overview' }, { id: 'resources', label: 'Resources', count: counts.resources }, { id: 'orders', label: 'Orders', count: counts.orders },
      { id: 'access', label: 'Access', count: counts.access }, { id: 'experiences', label: 'Experiences' }, { id: 'communications', label: 'Customer communications' },
    ]} />
    <div className="mt16 col gap16">
      <Callout tone="warn"><strong>Unconfirmed offering.</strong> The founder has not confirmed Sahra Academy's resources or experiences. Titles, prices and orders here are demonstration data. Do not store or publish copyrighted material without permission.</Callout>
      {tab === 'overview' && <Overview />}
      {tab === 'resources' && <Resources />}
      {tab === 'orders' && <Orders />}
      {tab === 'access' && <Access />}
      {tab === 'experiences' && <ExperiencesTab />}
      {tab === 'communications' && <Communications />}
    </div>
    {(query.get('resource') || newRes) && <ResourceEditor id={newRes ? null : query.get('resource')} onClose={() => { setNewRes(false); setQuery({ resource: undefined }) }} onCreated={id => { setNewRes(false); setQuery({ tab: 'resources', resource: id }) }} />}
    {query.get('order') && <OrderDrawer id={query.get('order')!} onClose={() => setQuery({ order: undefined })} />}
  </>
}

// ================================================================== Overview
function Overview() {
  const v = useDB(d => {
    const since = addDays(today(), -30)
    const recent = d.orders.filter(o => dateInTz(o.at) >= since)
    const paid = recent.filter(o => o.status === 'paid')
    const active = d.entitlements.filter(e => !e.revokedAt)
    return {
      published: d.resources.filter(r => r.status === 'published').length, total: d.resources.length,
      drafts: d.resources.filter(r => r.status === 'draft'),
      recent: recent.length, refunded: recent.filter(o => o.status === 'refunded').length,
      revenue: byCurrency(paid.map(o => o.total)),
      access: active.length, downloads: active.reduce((a, e) => a + e.downloads, 0),
      top: d.resources.map(r => ({ r, n: d.orders.filter(o => o.status === 'paid' && o.items.some(i => i.resourceId === r.id)).length })).filter(x => x.n).sort((a, b) => b.n - a.n),
      latest: [...d.orders].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map(o => ({ o, name: fullName(d.contacts.find(c => c.id === o.contactId)), title: d.resources.find(r => r.id === o.items[0]?.resourceId)?.title ?? '' })),
      tasks: d.tasks.filter(t => t.division === 'academy' && t.status !== 'done'),
    }
  })
  return <>
    <div className="stats">
      <Stat label="Published resources" value={`${v.published} of ${v.total}`} onClick={() => setQuery({ tab: 'resources' })} />
      <Stat label="Orders, last 30 days" value={v.recent} hint={v.refunded ? `${v.refunded} refunded` : 'none refunded'} onClick={() => setQuery({ tab: 'orders' })} />
      <Stat label="Paid, last 30 days" value={<span style={{ fontSize: v.revenue.length > 1 ? 16 : undefined }}>{moneyList(v.revenue)}</span>} hint={<><Simulated /> per currency, not converted</>} />
      <Stat label="People with access" value={v.access} hint={`${plural(v.downloads, 'download')}`} onClick={() => setQuery({ tab: 'access' })} />
    </div>
    <div className="grid g-main">
      <div className="col gap16">
        <Panel title="Orders by resource" sub="Paid orders, all time">
          <HBars rows={v.top.map(x => ({ label: x.r.title, value: x.n, color: DIV_COLORS.academy, onClick: () => setQuery({ resource: x.r.id }) }))} />
          {!v.top.length && <Empty title="No paid orders" />}
        </Panel>
        <Panel title="Recent orders" tight actions={<Btn size="xs" variant="ghost" onClick={() => setQuery({ tab: 'orders' })}>All orders</Btn>}>
          <div className="divide">{v.latest.map(({ o, name, title }) => <button key={o.id} className="list-row" style={{ width: '100%', border: 0, background: 'none', textAlign: 'left' }} onClick={() => setQuery({ tab: 'orders', order: o.id })}>
            <Icon name="receipt" />
            <div className="grow" style={{ minWidth: 0 }}><div className="ellipsis"><span className="strong">{o.number}</span> · {name}</div><div className="xs faint ellipsis">{title} · {relTime(o.at)}</div></div>
            <MoneyCell m={o.total} /><Status value={o.status} />
          </button>)}</div>
        </Panel>
      </div>
      <div className="col gap16">
        <Panel title="Drafts waiting" tight>
          <div className="divide">{v.drafts.map(r => <button key={r.id} className="list-row" style={{ width: '100%', border: 0, background: 'none', textAlign: 'left' }} onClick={() => setQuery({ resource: r.id })}>
            <Icon name="file" /><div className="grow"><div>{r.title}</div><div className="xs faint">v{r.version} · updated {relTime(r.updatedAt)}</div></div><Status value="draft" />
          </button>)}</div>
          {!v.drafts.length && <Empty title="No drafts" />}
        </Panel>
        <Panel title="Open tasks" tight>
          <div className="divide">{v.tasks.map(t => <a key={t.id} href={`#/operations?task=${t.id}`} className="list-row"><Icon name="checks" /><div className="grow"><div className="ellipsis">{t.title}</div><div className="xs faint">{t.dueDate ? fmtDate(t.dueDate) : 'No due date'} · {core.userName(t.assigneeId)}</div></div></a>)}</div>
          {!v.tasks.length && <Empty title="No open tasks" />}
        </Panel>
      </div>
    </div>
  </>
}

// ================================================================== Resources
function Resources() {
  const [status, setStatus] = useState<'all' | Resource['status']>('all')
  const [q, setQ] = useState('')
  const rows = useDB(d => d.resources.filter(r => (status === 'all' || r.status === status) && (!q || `${r.title} ${r.category}`.toLowerCase().includes(q.toLowerCase()))).map(r => ({ r, orders: d.orders.filter(o => o.items.some(i => i.resourceId === r.id) && o.status === 'paid').length })), [status, q])
  type Row = typeof rows[number]
  const cols: Column<Row>[] = [
    { key: 't', header: 'Resource', sort: r => r.r.title, render: r => <div><div className="strong">{r.r.title}</div><div className="xs faint">{r.r.category} · {FORMAT_LABEL[r.r.format]}</div></div> },
    { key: 's', header: 'Status', sort: r => r.r.status, render: r => <Status value={r.r.status} /> },
    { key: 'p', header: 'Price', num: true, sort: r => r.r.price.amount, render: r => <MoneyCell m={r.r.price} /> },
    { key: 'v', header: 'Version', num: true, sort: r => r.r.version, render: r => `v${r.r.version}` },
    { key: 'o', header: 'Paid orders', num: true, sort: r => r.orders, render: r => r.orders },
    { key: 'u', header: 'Updated', sort: r => r.r.updatedAt, render: r => <span className="small muted">{relTime(r.r.updatedAt)}</span>, hideBelow: 900 },
  ]
  return <DataTable rows={rows} columns={cols} rowKey={r => r.r.id} onRowClick={r => setQuery({ resource: r.r.id })} initialSort={{ key: 't', dir: 1 }}
    toolbar={<div className="filters" style={{ padding: '10px 12px 0' }}>
      <Seg value={status} onChange={setStatus} options={[{ id: 'all', label: 'All' }, { id: 'published', label: 'Published' }, { id: 'draft', label: 'Draft' }, { id: 'archived', label: 'Archived' }]} label="Status" />
      <SearchInput value={q} onChange={setQ} placeholder="Search resources" className="grow" />
    </div>}
    footerNote={PUBLISH_NOTE}
    mobileCard={r => <div><div className="row between"><span className="strong">{r.r.title}</span><Status value={r.r.status} /></div><div className="kv"><span>{fmtMoney(r.r.price)} {r.r.price.currency}</span><span>v{r.r.version}</span><span>{r.orders} orders</span></div></div>} />
}

function blankResource(): Resource {
  const now = new Date().toISOString(), by = getDB().settings.currentUserId
  return { id: uid('res'), title: '', slug: '', category: CATEGORIES[0], format: 'pdf', price: { amount: 0, currency: 'USD' }, status: 'draft', description: '', preview: '', version: 1, versions: [{ v: 1, at: now, by, note: 'First draft', body: '' }], confirmed: false, authorId: by, updatedAt: now }
}
function ResourceEditor({ id, onClose, onCreated }: { id: string | null; onClose: () => void; onCreated: (id: string) => void }) {
  const stored = useDB(d => id ? d.resources.find(r => r.id === id) : undefined, [id])
  const isNew = !id
  const [draft, setDraft] = useState<Resource>(() => stored ? structuredClone(stored) : blankResource())
  const [priceStr, setPriceStr] = useState(String(major(draft.price)))
  const [note, setNote] = useState('')
  const [openV, setOpenV] = useState<number | null>(null)
  const canWrite = useDB(() => core.can('academy.write'))
  useEffect(() => { if (stored) { setDraft(structuredClone(stored)); setPriceStr(String(major(stored.price))) } }, [stored?.id, stored?.updatedAt, stored?.status]) // eslint-disable-line react-hooks/exhaustive-deps
  const owners = useDB(d => id ? d.entitlements.filter(e => e.resourceId === id && !e.revokedAt).length : 0, [id])
  if (id && !stored) return <Drawer open onClose={onClose} title="Resource not found"><Empty title="This resource no longer exists" /></Drawer>
  const set = (p: Partial<Resource>) => setDraft({ ...draft, ...p })
  const price = (): Money => ({ amount: toMinor(Number(priceStr) || 0, draft.price.currency), currency: draft.price.currency })
  const err = !draft.title.trim() ? 'Add a title.' : priceStr === '' || !(Number(priceStr) >= 0) ? 'Enter a price (0 for free).' : ''
  const dirty = !stored || JSON.stringify({ ...stored, updatedAt: '' }) !== JSON.stringify({ ...draft, price: price(), updatedAt: '' })
  const build = (): Resource => ({ ...structuredClone(draft), title: draft.title.trim(), slug: draft.slug || slugify(draft.title), price: price(), versions: isNew ? [{ ...draft.versions[0], body: draft.description }] : draft.versions })
  const save = (withNote?: string) => {
    if (err) return
    const r = build()
    if (attempt(() => { programmes.saveResource(r, withNote); return true }, withNote ? `Saved as version ${r.version}` : isNew ? 'Draft resource created' : 'Changes saved')) { setNote(''); if (isNew) onCreated(r.id) }
  }
  const setStatus = async (s: Resource['status']) => {
    if (!stored) return
    if (s === 'published' && !await confirm({ title: `Publish ${stored.title}?`, body: <>It becomes available for orders in the Academy catalogue. {PUBLISH_NOTE} Only publish material you own or have permission to sell.</>, confirmLabel: 'Publish' })) return
    if (s === 'archived' && !await confirm({ title: `Archive ${stored.title}?`, body: `It is removed from the catalogue. ${owners ? `${plural(owners, 'person', 'people')} with access keep it.` : ''}`, confirmLabel: 'Archive', danger: true })) return
    const prev = stored.status
    if (attempt(() => { programmes.setResourceStatus(stored.id, s); return true })) toast(s === 'published' ? 'Published in the Academy catalogue' : s === 'archived' ? 'Resource archived' : 'Moved back to draft', { action: { label: 'Undo', onClick: () => attempt(() => programmes.setResourceStatus(stored.id, prev)) } })
  }
  return <Drawer open onClose={onClose} wide title={isNew ? 'New resource' : stored!.title} sub={isNew ? 'Created as a draft' : <span className="row gap4"><Status value={stored!.status} /> v{stored!.version} · updated {relTime(stored!.updatedAt)}</span>}
    footer={<>
      {!isNew && stored!.status !== 'archived' && <Btn variant="ghost" perm="academy.write" onClick={() => setStatus('archived')}>Archive</Btn>}
      {!isNew && stored!.status === 'published' && <Btn perm="academy.write" onClick={() => setStatus('draft')}>Unpublish</Btn>}
      {!isNew && stored!.status !== 'published' && <Btn perm="academy.write" icon="globe" onClick={() => setStatus('published')}>{stored!.status === 'archived' ? 'Restore and publish' : 'Publish'}</Btn>}
      <span className="grow" />
      <Btn onClick={onClose}>Close</Btn>
      <Btn variant="primary" perm="academy.write" disabled={!!err || !dirty} onClick={() => save()}>{isNew ? 'Create draft' : 'Save changes'}</Btn>
    </>}>
    <div className="col gap16">
      <Callout tone="warn">Unconfirmed offering. Do not store or publish copyrighted material without permission. The demo stores descriptions only, never real files.</Callout>
      <div className="form-grid">
        <Field label="Title" className="full"><input className="input" value={draft.title} disabled={!canWrite} onChange={e => set({ title: e.target.value })} placeholder="e.g. Ramadan Reflection Journal" /></Field>
        <Field label="Category"><select className="select" value={draft.category} disabled={!canWrite} onChange={e => set({ category: e.target.value })}>{[...new Set([...CATEGORIES, draft.category])].map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Format"><select className="select" value={draft.format} disabled={!canWrite} onChange={e => set({ format: e.target.value as Resource['format'] })}>{Object.entries(FORMAT_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <Field label="Price"><input className="input tnum" inputMode="decimal" value={priceStr} disabled={!canWrite} onChange={e => setPriceStr(e.target.value.replace(/[^\d.]/g, ''))} /></Field>
        <Field label="Currency" hint="Orders are recorded in the buyer's currency; totals are never mixed."><select className="select" value={draft.price.currency} disabled={!canWrite} onChange={e => set({ price: { ...draft.price, currency: e.target.value as Currency } })}>{(['USD', 'CAD', 'GBP'] as Currency[]).map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Description" className="full"><textarea className="textarea" rows={3} value={draft.description} disabled={!canWrite} onChange={e => set({ description: e.target.value })} style={{ height: 'auto', padding: 10 }} /></Field>
        <Field label="Preview text" hint="Shown to customers before they buy." className="full"><textarea className="textarea" rows={2} value={draft.preview} disabled={!canWrite} onChange={e => set({ preview: e.target.value })} style={{ height: 'auto', padding: 10 }} /></Field>
      </div>
      {err && <Callout tone="warn">{err}</Callout>}
      {!isNew && <Panel title="Save as a new version" sub="Keeps the previous description in the history.">
        <div className="row"><input className="input grow" value={note} disabled={!canWrite} onChange={e => setNote(e.target.value)} placeholder="What changed? e.g. Corrected day 12 prompt" /><Btn perm="academy.write" disabled={!note.trim() || !!err} onClick={() => save(note.trim())}>Save as v{stored!.version + 1}</Btn></div>
      </Panel>}
      {!isNew && <div>
        <div className="section-title">Version history <span className="faint">{stored!.versions.length}</span></div>
        <div className="divide" style={{ border: '1px solid var(--line)', borderRadius: 8 }}>
          {[...stored!.versions].reverse().map(ver => <div key={ver.v}>
            <button className="list-row" style={{ width: '100%', border: 0, background: 'none', textAlign: 'left' }} onClick={() => setOpenV(openV === ver.v ? null : ver.v)} aria-expanded={openV === ver.v}>
              <Badge tone={ver.v === stored!.version ? 'ok' : 'neutral'}>v{ver.v}</Badge>
              <div className="grow"><div>{ver.note}</div><div className="xs faint">{core.userName(ver.by)} · {fmtDate(dateInTz(ver.at), { year: true })}</div></div>
              <Icon name={openV === ver.v ? 'chevronUp' : 'chevronDown'} />
            </button>
            {openV === ver.v && <div className="small muted" style={{ padding: '0 14px 12px 50px', whiteSpace: 'pre-wrap' }}>{ver.body || 'No description saved with this version.'}</div>}
          </div>)}
        </div>
      </div>}
      {!isNew && <KV items={[['People with access', owners], ['Slug', <span className="mono small">{stored!.slug}</span>], ['Confirmed by founder', stored!.confirmed ? 'Yes' : 'No (unconfirmed offering)']]} />}
    </div>
  </Drawer>
}

// ================================================================== Orders
function Orders() {
  const [status, setStatus] = useState<'all' | 'paid' | 'refunded' | 'pending'>('all')
  const [q, setQ] = useState('')
  const rows = useDB(d => d.orders.map(o => { const c = d.contacts.find(x => x.id === o.contactId); return { o, name: fullName(c), titles: o.items.map(i => d.resources.find(r => r.id === i.resourceId)?.title ?? 'Removed resource').join(', ') } })
    .filter(r => (status === 'all' || r.o.status === status) && (!q || `${r.o.number} ${r.name} ${r.titles}`.toLowerCase().includes(q.toLowerCase()))), [status, q])
  type Row = typeof rows[number]
  const totals = byCurrency(rows.filter(r => r.o.status === 'paid').map(r => r.o.total))
  const cols: Column<Row>[] = [
    { key: 'n', header: 'Order', sort: r => r.o.number, render: r => <span className="strong tnum">{r.o.number}</span> },
    { key: 'c', header: 'Customer', sort: r => r.name, render: r => <span onClick={e => e.stopPropagation()}><ContactLink id={r.o.contactId} /></span> },
    { key: 'r', header: 'Resource', render: r => <span className="ellipsis" style={{ display: 'block', maxWidth: 260 }}>{r.titles}</span> },
    { key: 't', header: 'Total', num: true, sort: r => r.o.total.currency + String(r.o.total.amount).padStart(9, '0'), render: r => <MoneyCell m={r.o.total} /> },
    { key: 's', header: 'Status', sort: r => r.o.status, render: r => <Status value={r.o.status} /> },
    { key: 'd', header: 'Date', sort: r => r.o.at, render: r => <span className="small muted">{fmtDate(dateInTz(r.o.at))}</span> },
  ]
  return <DataTable rows={rows} columns={cols} rowKey={r => r.o.id} onRowClick={r => setQuery({ order: r.o.id })} initialSort={{ key: 'd', dir: -1 }}
    toolbar={<div className="filters" style={{ padding: '10px 12px 0' }}>
      <Seg value={status} onChange={setStatus} options={[{ id: 'all', label: 'All' }, { id: 'paid', label: 'Paid' }, { id: 'refunded', label: 'Refunded' }, { id: 'pending', label: 'Pending' }]} label="Status" />
      <SearchInput value={q} onChange={setQ} placeholder="Search orders" className="grow" />
      <Simulated>Simulated payments</Simulated>
    </div>}
    footerNote={<>{rows.length} orders · paid totals by currency: {moneyList(totals)}</>}
    mobileCard={r => <div><div className="row between"><span className="strong">{r.o.number} · {r.name}</span><Status value={r.o.status} /></div><div className="kv"><span>{r.titles}</span><span>{fmtMoney(r.o.total)} {r.o.total.currency}</span><span>{fmtDate(dateInTz(r.o.at))}</span></div></div>} />
}
function OrderDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const v = useDB(d => {
    const o = d.orders.find(x => x.id === id)
    if (!o) return null
    return { o, pay: d.payments.find(p => p.id === o.paymentId), items: o.items.map(i => ({ ...i, r: d.resources.find(r => r.id === i.resourceId) })), ents: d.entitlements.filter(e => e.orderId === o.id), name: fullName(d.contacts.find(c => c.id === o.contactId)) }
  }, [id])
  if (!v) return <Drawer open onClose={onClose} title="Order not found"><Empty title="This order no longer exists" /></Drawer>
  const { o } = v
  return <Drawer open onClose={onClose} title={`${o.number} · ${v.name}`} sub={`${fmtDate(dateInTz(o.at), { year: true })} · ${o.total.currency}`} footer={<><Btn onClick={onClose}>Close</Btn><Btn icon="user" to={`/community/${o.contactId}`}>Contact profile</Btn></>}>
    <div className="col gap16">
      <div className="row"><Status value={o.status} /><Simulated /></div>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>Item</th><th className="num">Price</th></tr></thead>
        <tbody>{v.items.map((i, k) => <tr key={k} className="click" onClick={() => i.r && navigate(`/academy?tab=resources&resource=${i.r.id}`)}><td>{i.r?.title ?? 'Removed resource'}</td><td className="num"><MoneyCell m={i.price} /></td></tr>)}
          <tr><td className="strong">Total</td><td className="num strong"><MoneyCell m={o.total} /></td></tr></tbody></table></div>
      <KV items={[['Customer', <ContactLink id={o.contactId} />], ['Payment', v.pay ? <span>{v.pay.reference} · {v.pay.method === 'stripe-link' ? 'Stripe payment link (simulated)' : v.pay.method} · <Status value={v.pay.status} /></span> : '—'], ['Access', v.ents.length ? v.ents.map(e => e.revokedAt ? `Revoked ${fmtDate(dateInTz(e.revokedAt))}` : `Active · ${plural(e.downloads, 'download')}`).join(', ') : 'No access record']]} />
      {o.total.currency !== 'USD' && <div className="xs faint">Charged in {o.total.currency}. Amounts in different currencies are reported separately and never added together.</div>}
      <div className="xs faint">Refunds are recorded in Finance as simulated refunds. No real money moved.</div>
    </div>
  </Drawer>
}

// ================================================================== Access
function Access() {
  const [state, setState] = useState<'active' | 'revoked' | 'all'>('active')
  const [q, setQ] = useState('')
  const [granting, setGranting] = useState(false)
  const rows = useDB(d => d.entitlements.map(e => ({ e, name: fullName(d.contacts.find(c => c.id === e.contactId)), r: d.resources.find(r => r.id === e.resourceId) }))
    .filter(x => (state === 'all' || (state === 'active' ? !x.e.revokedAt : !!x.e.revokedAt)) && (!q || `${x.name} ${x.r?.title}`.toLowerCase().includes(q.toLowerCase()))), [state, q])
  type Row = typeof rows[number]
  const revoke = async (x: Row) => {
    if (!await confirm({ title: `Revoke access for ${x.name}?`, body: `${x.name} will no longer be able to download ${x.r?.title}. This does not refund the order; refunds are handled in Finance.`, confirmLabel: 'Revoke access', danger: true })) return
    if (attempt(() => { programmes.revokeAccess(x.e.id); return true })) toast(`Access revoked for ${x.name}`, { action: { label: 'Undo', onClick: () => attempt(() => programmes.grantAccess(x.e.contactId, x.e.resourceId), 'Access granted again') } })
  }
  const cols: Column<Row>[] = [
    { key: 'c', header: 'Person', sort: x => x.name, render: x => <span onClick={e => e.stopPropagation()}><ContactLink id={x.e.contactId} /></span> },
    { key: 'r', header: 'Resource', sort: x => x.r?.title ?? '', render: x => x.r?.title ?? 'Removed resource' },
    { key: 's', header: 'Source', sort: x => x.e.source, render: x => x.e.source === 'order' ? <span>Order {getDB().orders.find(o => o.id === x.e.orderId)?.number}</span> : x.e.source === 'manual' ? 'Granted manually' : 'Retreat' },
    { key: 'g', header: 'Granted', sort: x => x.e.grantedAt, render: x => <span className="small muted">{fmtDate(dateInTz(x.e.grantedAt))}</span> },
    { key: 'dl', header: 'Downloads', num: true, sort: x => x.e.downloads, render: x => x.e.downloads },
    { key: 'st', header: 'Status', render: x => x.e.revokedAt ? <Badge tone="bad">Revoked</Badge> : <Badge tone="ok">Active</Badge> },
    { key: 'a', header: '', render: x => !x.e.revokedAt ? <Btn size="xs" variant="ghost" perm="academy.write" onClick={e => { e.stopPropagation(); revoke(x) }}>Revoke</Btn> : null },
  ]
  return <>
    <DataTable rows={rows} columns={cols} rowKey={x => x.e.id} initialSort={{ key: 'g', dir: -1 }}
      toolbar={<div className="filters" style={{ padding: '10px 12px 0' }}>
        <Seg value={state} onChange={setState} options={[{ id: 'active', label: 'Active' }, { id: 'revoked', label: 'Revoked' }, { id: 'all', label: 'All' }]} label="Access" />
        <SearchInput value={q} onChange={setQ} placeholder="Search people or resources" className="grow" />
        <Btn size="sm" variant="primary" icon="key" perm="academy.write" onClick={() => setGranting(true)}>Grant access</Btn>
      </div>}
      footerNote="Downloads are counted by the delivery link. In production, links are signed and expire."
      mobileCard={x => <div><div className="row between"><span className="strong">{x.name}</span>{x.e.revokedAt ? <Badge tone="bad">Revoked</Badge> : <Badge tone="ok">Active</Badge>}</div><div className="kv"><span>{x.r?.title}</span><span>{plural(x.e.downloads, 'download')}</span></div></div>} />
    {granting && <GrantAccess onClose={() => setGranting(false)} />}
  </>
}
function GrantAccess({ onClose }: { onClose: () => void }) {
  const resources = useDB(d => d.resources.filter(r => r.status !== 'archived'))
  const [cid, setCid] = useState<string>()
  const [rid, setRid] = useState(resources[0]?.id ?? '')
  const has = useDB(d => !!cid && d.entitlements.some(e => e.contactId === cid && e.resourceId === rid && !e.revokedAt), [cid, rid])
  const save = () => { if (cid && attempt(() => { programmes.grantAccess(cid, rid); return true }, 'Access granted')) onClose() }
  return <Modal open onClose={onClose} title="Grant access" sub="For gifts, scholarships or corrections. No order or payment is created."
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="academy.write" disabled={!cid || !rid || has} onClick={save}>Grant access</Btn></>}>
    <div className="col gap12">
      <Field label="Person"><ContactPicker value={cid} onChange={setCid} /></Field>
      <Field label="Resource"><select className="select" value={rid} onChange={e => setRid(e.target.value)}>{resources.map(r => <option key={r.id} value={r.id}>{r.title}{r.status === 'draft' ? ' (draft)' : ''}</option>)}</select></Field>
      {has && <Callout tone="info">This person already has access to this resource.</Callout>}
      <div className="xs faint">A delivery email would be prepared as a preview, not sent.</div>
    </div>
  </Modal>
}

// ================================================================== Experiences
function ExperiencesTab() {
  const rows = useDB(d => d.experiences.filter(e => e.division === 'academy').map(e => ({ e, apps: d.applications.filter(a => a.experienceId === e.id), open: d.applications.filter(a => a.experienceId === e.id && ['new', 'under-review', 'info-requested'].includes(a.status)).length })))
  return <Panel title="Academy experiences" sub="Teaching retreats and workshops (unconfirmed)" tight actions={<Btn size="xs" variant="ghost" to="/experiences">All experiences</Btn>}>
    <div className="divide">{rows.map(({ e, apps, open }) => <a key={e.id} href={`#/experiences/${e.id}`} className="list-row" style={{ alignItems: 'flex-start' }}>
      <div className="thumb t-academy" style={{ width: 56, height: 42, flex: 'none' }}><span>Academy</span></div>
      <div className="grow" style={{ minWidth: 0 }}>
        <div className="row wrap gap4"><span className="strong">{e.title}</span><Status value={e.status} /><Verified compact v={e.verification} /></div>
        <div className="xs faint mt4">{fmtRange(e.startDate, e.endDate)} · {e.destination} · capacity {e.capacity}{e.price ? ` · ${fmtMoney(e.price)} demo price` : ''}</div>
        <div className="small muted mt4 ellipsis">{e.summary}</div>
      </div>
      <div style={{ textAlign: 'right', flex: 'none' }}><div className="strong tnum">{apps.length}</div><div className="xs faint">{plural(apps.length, 'application')}{open ? ` · ${open} to review` : ''}</div></div>
    </a>)}</div>
    {!rows.length && <Empty icon="compass" title="No Academy experiences" />}
    <div className="xs faint" style={{ padding: '8px 14px' }}>Applications are reviewed and decided by a person in Applications.</div>
  </Panel>
}

// ================================================================== Customer communications
function Communications() {
  const tpl = useDB(d => d.emailTemplates.find(t => t.key === 'academy_delivery'))
  const orders = useDB(d => d.orders.filter(o => o.status === 'paid').sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20).map(o => ({ o, name: fullName(d.contacts.find(c => c.id === o.contactId)), r: d.resources.find(r => r.id === o.items[0]?.resourceId) })))
  const [oid, setOid] = useState(orders[0]?.o.id ?? '')
  const sel = orders.find(x => x.o.id === oid)
  const contact = useDB(d => d.contacts.find(c => c.id === sel?.o.contactId), [sel?.o.contactId])
  const extra = useMemo(() => ({ resource_title: sel?.r?.title ?? 'your resource', download_link: 'Secure download link (generated at send time)' }), [sel])
  if (!tpl) return <Empty icon="mail" title="Delivery template missing" body="The academy_delivery template is not in this workspace." />
  return <div className="grid g-main">
    <div className="col gap12">
      <div className="row wrap"><Badge tone="gold">Preview only · not sent</Badge><span className="small muted">{tpl.name} · transactional</span></div>
      <EmailPreview subject={tpl.subject} preview={tpl.preview} blocks={tpl.blocks} contact={contact} category="transactional" extra={extra} />
    </div>
    <div className="col gap16">
      <Panel title="Preview for an order">
        <Field label="Order"><select className="select" value={oid} onChange={e => setOid(e.target.value)}>{orders.map(x => <option key={x.o.id} value={x.o.id}>{x.o.number} · {x.name} · {x.r?.title}</option>)}</select></Field>
        <div className="xs faint mt8">Placeholders fill from the order. This is the message a customer would receive after a paid order.</div>
      </Panel>
      <Callout tone="info">Sending needs the approved email integration. Download links would be signed, expiring links created by the server; the demo never generates real links. Edit the template wording in Marketing.</Callout>
      <Btn icon="edit" to="/marketing">Open templates in Marketing</Btn>
    </div>
  </div>
}
