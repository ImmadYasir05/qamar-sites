import { useEffect, useMemo, useState } from 'react'
import { Modal, Btn, Field, UserSelect, attempt, Callout, Switch } from '@/ui/kit'
import { useDB, getDB } from '@/data/db'
import { contacts, experiences, workspace } from '@/services'
import { navigate } from '@/lib/router'
import { addDays, today, weekdayName, fullName } from '@/lib/format'
import type { DivisionId, Priority } from '@/data/types'

export type QuickKind = 'contact' | 'event' | 'task' | 'campaign'
export function QuickCreate({ kind, onClose }: { kind: QuickKind | null; onClose: () => void }) {
  if (kind === 'contact') return <NewContact onClose={onClose} />
  if (kind === 'event') return <NewEvent onClose={onClose} />
  if (kind === 'task') return <NewTask onClose={onClose} />
  if (kind === 'campaign') return <NewCampaign onClose={onClose} />
  return null
}
const DIVS: { id: DivisionId; name: string }[] = [{ id: 'soul', name: 'Sahra & Soul' }, { id: 'strength', name: 'Sahra & Strength' }, { id: 'strikers', name: 'Soul Strikers FC' }, { id: 'academy', name: 'Sahra Academy' }]

export function NewContact({ onClose, onCreated }: { onClose: () => void; onCreated?: (id: string) => void }) {
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', phone: '', city: '', region: 'VA', newsletter: false, marketingEmail: false, whatsapp: false, divisions: ['soul'] as DivisionId[], tags: '' })
  const [touched, setTouched] = useState(false)
  const dups = useMemo(() => f.email.length > 4 || (f.firstName && f.lastName) ? contacts.findDuplicates({ firstName: f.firstName, lastName: f.lastName, email: f.email, phone: f.phone || undefined }) : [], [f.email, f.firstName, f.lastName, f.phone])
  const errs = { firstName: !f.firstName.trim() ? 'Required' : '', email: !/.+@.+\..+/.test(f.email) ? 'Enter a valid email' : '' }
  const save = () => { setTouched(true); if (errs.firstName || errs.email) return; const c = attempt(() => contacts.createContact({ ...f, tags: f.tags.split(',').map(s => s.trim()).filter(Boolean), ownerId: getDB().settings.currentUserId, source: 'manual', communityMember: false, phone: f.phone || undefined }), 'Contact created'); if (c) { onClose(); onCreated ? onCreated(c.id) : navigate(`/community/${c.id}`) } }
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  return <Modal open onClose={onClose} title="New contact" sub="Fictional demonstration record" footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save}>Create contact</Btn></>}>
    <div className="form-grid">
      <Field label="First name" error={touched ? errs.firstName : ''}><input className="input" value={f.firstName} onChange={e => set({ firstName: e.target.value })} data-autofocus /></Field>
      <Field label="Last name"><input className="input" value={f.lastName} onChange={e => set({ lastName: e.target.value })} /></Field>
      <Field label="Email" error={touched ? errs.email : ''} hint="Use example.com addresses in the demo."><input className="input" type="email" value={f.email} onChange={e => set({ email: e.target.value })} /></Field>
      <Field label="Phone (optional)"><input className="input" value={f.phone} onChange={e => set({ phone: e.target.value })} /></Field>
      <Field label="City"><input className="input" value={f.city} onChange={e => set({ city: e.target.value })} /></Field>
      <Field label="State / region"><input className="input" value={f.region} onChange={e => set({ region: e.target.value })} /></Field>
      <Field label="Division interests" className="full"><div className="row wrap">{DIVS.map(d => <button key={d.id} className="chip" aria-pressed={f.divisions.includes(d.id)} onClick={() => set({ divisions: f.divisions.includes(d.id) ? f.divisions.filter(x => x !== d.id) : [...f.divisions, d.id] })}>{d.name}</button>)}</div></Field>
      <Field label="Tags" hint="Comma separated" className="full"><input className="input" value={f.tags} onChange={e => set({ tags: e.target.value })} /></Field>
      <div className="full col gap4"><span className="label">Consent (record only what the person agreed to)</span><label className="check"><input type="checkbox" checked={f.newsletter} onChange={e => set({ newsletter: e.target.checked, marketingEmail: e.target.checked && f.marketingEmail })} />Subscribed to the member newsletter</label><label className="check"><input type="checkbox" disabled={!f.newsletter} checked={f.marketingEmail} onChange={e => set({ marketingEmail: e.target.checked })} />Agreed to marketing email</label><label className="check"><input type="checkbox" checked={f.whatsapp} onChange={e => set({ whatsapp: e.target.checked })} />Joined the WhatsApp community</label></div>
    </div>
    {dups.length > 0 && <div className="mt12"><Callout tone="warn"><strong>Possible duplicate.</strong> {dups.map(d => <span key={d.id}><a href={`#/community/${d.id}`} onClick={onClose} style={{ textDecoration: 'underline' }}>{fullName(d)}</a> ({d.email}) </span>)} already exists. Open the existing record instead, or create anyway and merge later.</Callout></div>}
  </Modal>
}

function NewEvent({ onClose }: { onClose: () => void }) {
  const locations = useDB(d => d.locations.filter(l => l.kind !== 'destination'))
  const [f, setF] = useState({ title: '', division: 'soul' as DivisionId, category: 'Community', locationId: 'loc_hall', date: addDays(today(), 14), startTime: '18:30', endTime: '20:30', capacity: 40, isFree: true, price: 0, repeat: false, weekdays: [] as number[], until: addDays(today(), 70), interval: 1 })
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p })
  const conflicts = useMemo(() => experiences.conflicts({ start: f.date, end: f.date, locationId: f.locationId }), [f.date, f.locationId])
  const save = () => {
    if (!f.title.trim()) return
    const loc = locations.find(l => l.id === f.locationId)
    const e = attempt(() => experiences.createExperience({ type: 'event', division: f.division, title: f.title.trim(), status: 'draft', category: f.category, destination: loc?.city ?? '', locationId: f.locationId, timezone: 'America/New_York', startDate: f.date, endDate: f.date, startTime: f.startTime, endTime: f.endTime, capacity: Number(f.capacity), applicationRequired: false, isFree: f.isFree, price: f.isFree ? undefined : { amount: Math.round(Number(f.price) * 100), currency: 'USD' }, waitlistEnabled: true, summary: '', description: '', facilitatorIds: [], leadId: getDB().settings.currentUserId, recurrence: f.repeat ? { freq: 'weekly', interval: f.interval, byWeekday: f.weekdays.length ? f.weekdays : undefined, until: f.until } : undefined }), f.repeat ? 'Recurring event created as drafts' : 'Event created as a draft')
    if (e) { onClose(); navigate(`/experiences/${e.id}`) }
  }
  return <Modal open onClose={onClose} title="New event" size="wide" footer={<><span className="faint small grow">Created as a draft. Publishing to the website is a separate step.</span><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save} disabled={!f.title.trim()}>Create draft</Btn></>}>
    <div className="form-grid">
      <Field label="Title" className="full"><input className="input" value={f.title} onChange={e => set({ title: e.target.value })} data-autofocus placeholder="e.g. Sisters' hike and halaqa" /></Field>
      <Field label="Division"><select className="select" value={f.division} onChange={e => set({ division: e.target.value as DivisionId })}>{DIVS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
      <Field label="Category"><select className="select" value={f.category} onChange={e => set({ category: e.target.value })}>{['Community', 'Workshop', 'Community walk', 'Day retreat', 'Class', 'Fundraiser'].map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Location"><select className="select" value={f.locationId} onChange={e => set({ locationId: e.target.value })}>{locations.map(l => <option key={l.id} value={l.id}>{l.name}{l.verified ? '' : ' (demo)'}</option>)}</select></Field>
      <Field label="Date"><input type="date" className="input" value={f.date} onChange={e => set({ date: e.target.value })} /></Field>
      <Field label="Starts"><input type="time" className="input" value={f.startTime} onChange={e => set({ startTime: e.target.value })} /></Field>
      <Field label="Ends"><input type="time" className="input" value={f.endTime} onChange={e => set({ endTime: e.target.value })} /></Field>
      <Field label="Capacity"><input type="number" min={1} className="input" value={f.capacity} onChange={e => set({ capacity: Number(e.target.value) })} /></Field>
      <Field label="Price"><div className="row"><Switch checked={f.isFree} onChange={v => set({ isFree: v })} label="Free" />{!f.isFree && <input className="input" type="number" min={0} style={{ width: 110 }} value={f.price} onChange={e => set({ price: Number(e.target.value) })} aria-label="Price in USD" />}</div></Field>
      <div className="full col gap8"><Switch checked={f.repeat} onChange={v => set({ repeat: v })} label="Repeats weekly" />
        {f.repeat && <div className="row wrap gap12"><div className="row wrap gap4">{[0, 1, 2, 3, 4, 5, 6].map(w => <button key={w} className="chip" aria-pressed={f.weekdays.includes(w)} onClick={() => set({ weekdays: f.weekdays.includes(w) ? f.weekdays.filter(x => x !== w) : [...f.weekdays, w] })}>{weekdayName(w)}</button>)}</div><label className="row small">Every <select className="select sm" style={{ width: 70 }} value={f.interval} onChange={e => set({ interval: Number(e.target.value) })}><option value={1}>1</option><option value={2}>2</option><option value={4}>4</option></select> week(s) until <input type="date" className="input sm" style={{ width: 140 }} value={f.until} onChange={e => set({ until: e.target.value })} /></label></div>}
      </div>
    </div>
    {conflicts.length > 0 && <div className="mt12"><Callout tone="warn"><strong>Possible conflict.</strong> {conflicts.map(c => `${c.label} (${c.when.slice(0, 10)})`).join(', ')} uses this location on the same day.</Callout></div>}
  </Modal>
}

export function NewTask({ onClose, defaults }: { onClose: () => void; defaults?: Partial<import('@/data/types').Task> }) {
  const projects = useDB(d => d.projects.filter(p => p.status === 'active'))
  const [t, setT] = useState(() => workspace.newTask({ assigneeId: getDB().settings.currentUserId, dueDate: addDays(today(), 3), ...defaults }))
  useEffect(() => { if (defaults) setT(x => ({ ...x, ...defaults })) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => { if (!t.title.trim()) return; if (attempt(() => workspace.saveTask(t), 'Task created') !== undefined || true) onClose() }
  return <Modal open onClose={onClose} title="New task" footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save} disabled={!t.title.trim()}>Create task</Btn></>}>
    <div className="form-grid">
      <Field label="Title" className="full"><input className="input" value={t.title} onChange={e => setT({ ...t, title: e.target.value })} data-autofocus onKeyDown={e => { if (e.key === 'Enter') save() }} /></Field>
      <Field label="Assignee"><UserSelect className="select" value={t.assigneeId} onChange={v => setT({ ...t, assigneeId: v })} /></Field>
      <Field label="Due"><input type="date" className="input" value={t.dueDate ?? ''} onChange={e => setT({ ...t, dueDate: e.target.value || undefined })} /></Field>
      <Field label="Priority"><select className="select" value={t.priority} onChange={e => setT({ ...t, priority: e.target.value as Priority })}>{['low', 'medium', 'high', 'urgent'].map(p => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}</select></Field>
      <Field label="Division"><select className="select" value={t.division ?? ''} onChange={e => setT({ ...t, division: (e.target.value || undefined) as DivisionId })}><option value="">None</option>{DIVS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
      <Field label="Project" className="full"><select className="select" value={t.projectId ?? ''} onChange={e => setT({ ...t, projectId: e.target.value || undefined })}><option value="">No project</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <Field label="Notes" className="full"><textarea className="textarea" value={t.description} onChange={e => setT({ ...t, description: e.target.value })} /></Field>
    </div>
  </Modal>
}

function NewCampaign({ onClose }: { onClose: () => void }) {
  const exps = useDB(d => d.experiences.filter(e => e.status === 'published' || e.status === 'draft'))
  const segs = useDB(d => d.segments)
  const [expId, setExpId] = useState('exp_bangladesh')
  const [name, setName] = useState('')
  const [seg, setSeg] = useState('seg_alumnae')
  const exp = exps.find(e => e.id === expId)
  const save = () => { const c = workspace.newCampaignFor(exp, name || `${exp?.title ?? 'New'} campaign`, seg); if (attempt(() => workspace.saveCampaign(c), 'Campaign draft created') !== undefined || true) { onClose(); navigate(`/marketing?campaign=${c.id}`) } }
  return <Modal open onClose={onClose} title="Draft a campaign" footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save}>Create draft</Btn></>}>
    <div className="col gap12">
      <Field label="Experience"><select className="select" value={expId} onChange={e => setExpId(e.target.value)}><option value="">Not linked to an experience</option>{exps.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}</select></Field>
      <Field label="Campaign name"><input className="input" value={name} onChange={e => setName(e.target.value)} placeholder={exp ? `${exp.title}: final call` : 'Campaign name'} /></Field>
      <Field label="Audience segment" hint="Only people with marketing consent receive marketing email."><select className="select" value={seg} onChange={e => setSeg(e.target.value)}>{segs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
    </div>
  </Modal>
}
