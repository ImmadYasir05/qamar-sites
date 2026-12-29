// Shared helpers for the Experiences module (list, wizard, detail tabs).
import { useState, type ReactNode } from 'react'
import type { Contact, Currency, Experience, ExperienceType, Money } from '@/data/types'
import { useDB, getDB } from '@/data/db'
import { experiences } from '@/services'
import { Btn, Callout, Field, Modal, Switch, UserSelect, attempt, confirm, toast, Avatar } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { navigate } from '@/lib/router'
import { ORG_TZ, dateInTz, fmtTzAbbr, timeInTz, toMinor, major, zonedToISO, today, diffDays, fullName, cx, fmtRange } from '@/lib/format'

export const TYPE_LABEL: Record<ExperienceType, string> = { retreat: 'Retreat', event: 'Event', academy: 'Academy' }
export const TZ_OPTIONS: { id: string; label: string }[] = [
  { id: 'America/New_York', label: 'Eastern Time (Northern Virginia)' },
  { id: 'Asia/Dhaka', label: 'Bangladesh (Dhaka)' },
  { id: 'Asia/Riyadh', label: 'Saudi Arabia (Riyadh)' },
  { id: 'Asia/Kuala_Lumpur', label: 'Malaysia (Kuala Lumpur)' },
  { id: 'Europe/London', label: 'United Kingdom (London)' },
  { id: 'Europe/Istanbul', label: 'Türkiye (Istanbul)' },
]
export const CURRENCIES: Currency[] = ['USD', 'BDT', 'SAR', 'CAD', 'GBP']

/** "Asia/Dhaka (GMT+6)" for a zone, evaluated on a given day so daylight saving is right. */
export function tzLabel(tz: string, date: string = today()) {
  try { return `${tz} (${fmtTzAbbr(zonedToISO(date, '12:00', tz), tz)})` } catch { return tz }
}
export const tzAbbr = (tz: string, date: string = today()) => { try { return fmtTzAbbr(zonedToISO(date, '12:00', tz), tz) } catch { return tz } }
export const isIntl = (e: Pick<Experience, 'timezone'>) => e.timezone !== ORG_TZ

/** 24h "14:05" → "2:05 PM". */
export function clock(t?: string) {
  if (!t) return '—'
  const [h, m] = t.split(':').map(Number)
  if (Number.isNaN(h)) return t
  return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}
/** Wall-clock time in a retreat's zone shown in the organisation's zone (e.g. "3:00 AM EST"), or null if the same zone. */
export function orgEquivalent(date: string, time: string, tz: string) {
  if (tz === ORG_TZ || !time) return null
  try {
    const iso = zonedToISO(date, time, tz)
    const d = dateInTz(iso, ORG_TZ)
    const shift = diffDays(d, date)
    return `${timeInTz(iso, ORG_TZ)} ${fmtTzAbbr(iso, ORG_TZ)}${shift < 0 ? ' (day before)' : shift > 0 ? ' (next day)' : ''}`
  } catch { return null }
}
/** An instant shown in a zone with its abbreviation: "Mar 21, 8:00 AM GMT+6". */
export function instant(iso: string, tz: string) {
  return `${fmtShort(dateInTz(iso, tz))}, ${timeInTz(iso, tz)} ${fmtTzAbbr(iso, tz)}`
}
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export function fmtShort(d: string, weekday = false) { const [y, m, dd] = d.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, dd)); return `${weekday ? WD[x.getUTCDay()] + ', ' : ''}${MON[m - 1]} ${dd}` }

/** "Today", "In 12 days", "3 days ago". */
export function inDays(d: string) { const n = diffDays(d, today()); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n > 0 ? `In ${n} days` : `${-n} days ago` }
export function daysUntil(e: Experience) {
  const n = diffDays(e.startDate, today())
  const p = experiences.phase(e)
  if (p === 'in-progress') return 'Happening now'
  if (p === 'completed') return 'Completed'
  if (p === 'cancelled') return 'Cancelled'
  if (n === 0) return 'Starts today'
  if (n === 1) return 'Starts tomorrow'
  if (n > 0) return `Starts in ${n} days`
  return `Started ${-n} days ago`
}
export const PHASE_LABEL: Record<ReturnType<typeof experiences.phase>, string> = { draft: 'Draft', upcoming: 'Upcoming', 'in-progress': 'In progress', completed: 'Completed', archived: 'Archived', cancelled: 'Cancelled' }

// ---------------------------------------------------------------- money input
export const toMajorStr = (m?: Money) => m ? String(major(m)) : ''
export function MoneyInput({ value, currency, onChange, placeholder, invalid }: { value: string; currency: Currency; onChange: (v: string) => void; placeholder?: string; invalid?: boolean }) {
  return <div className="xp-money" data-invalid={invalid || undefined}>
    <span className="xp-money-c">{currency}</span>
    <input className="input" inputMode="decimal" value={value} placeholder={placeholder ?? '0'} onChange={e => onChange(e.target.value.replace(/[^\d.]/g, ''))} />
  </div>
}
export const parseMoney = (s: string, c: Currency): Money | undefined => { const n = Number(s); return s.trim() === '' || !Number.isFinite(n) ? undefined : { amount: toMinor(n, c), currency: c } }

// ---------------------------------------------------------------- scoped styles
export const XP_CSS = `
.xp-money { display: flex; align-items: stretch; border: 1px solid var(--line-2); border-radius: 7px; background: var(--raised); overflow: hidden }
.xp-money:focus-within { border-color: var(--rust); box-shadow: 0 0 0 3px color-mix(in srgb, var(--rust) 16%, transparent) }
.xp-money[data-invalid] { border-color: var(--bad) }
.xp-money-c { display: grid; place-items: center; padding: 0 9px; font-size: 11.5px; color: var(--text-3); background: var(--surface-2); border-right: 1px solid var(--line) }
.xp-money .input { border: 0; box-shadow: none !important; border-radius: 0 }
.xp-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px }
.xp-card { display: flex; flex-direction: column; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); overflow: hidden; text-align: left; cursor: pointer; padding: 0; transition: box-shadow var(--t), border-color var(--t) }
.xp-card:hover { box-shadow: var(--shadow-2); border-color: var(--line-2) }
.xp-card .thumb { height: 74px; border-radius: 0; align-items: end; justify-items: start; padding: 10px 12px }
.xp-card .thumb span { padding: 0; text-align: left; font-size: 10.5px }
.xp-card-b { padding: 12px; display: flex; flex-direction: column; gap: 8px; flex: 1 }
.xp-h-meta { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; font-size: 12.5px; color: var(--text-2) }
.xp-h-meta > span { display: inline-flex; align-items: center; gap: 5px }
.xp-h-meta svg { width: 14px; height: 14px; color: var(--text-3) }
.xp-section { font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--text-3); margin: 0 0 8px }
.xp-fact { display: flex; gap: 8px; align-items: flex-start; font-size: 12.5px; padding: 4px 0 }
.xp-fact svg { width: 14px; height: 14px; flex: none; margin-top: 2px }
.xp-lock { display: flex; gap: 12px; align-items: flex-start; padding: 14px; border: 1px dashed var(--line-2); border-radius: var(--r-lg); background: repeating-linear-gradient(135deg, var(--surface), var(--surface) 8px, var(--surface-2) 8px, var(--surface-2) 16px); color: var(--text-2); font-size: 12.5px }
.xp-lock .ico { width: 32px; height: 32px; border-radius: 8px; background: var(--raised); border: 1px solid var(--line); display: grid; place-items: center; flex: none }
.xp-chips { display: flex; flex-wrap: wrap; gap: 6px }
.xp-pick { position: relative }
.xp-pick-list { position: absolute; left: 0; right: 0; top: calc(100% + 4px); z-index: 5; background: var(--raised); border: 1px solid var(--line); border-radius: 8px; box-shadow: var(--shadow-2); padding: 4px; max-height: 260px; overflow-y: auto }
.xp-pick-list button { display: flex; width: 100%; align-items: center; gap: 8px; padding: 6px 8px; border: 0; background: none; border-radius: 6px; cursor: pointer; text-align: left }
.xp-pick-list button:hover, .xp-pick-list button.act { background: var(--surface-2) }
.xp-steps { display: flex; gap: 4px; margin-bottom: 16px; overflow-x: auto; scrollbar-width: none }
.xp-steps button { flex: 1; min-width: 88px; display: flex; flex-direction: column; gap: 6px; border: 0; background: none; padding: 0; text-align: left; cursor: pointer; color: var(--text-3); font-size: 11.5px }
.xp-steps button i { display: block; height: 3px; border-radius: 2px; background: var(--surface-3) }
.xp-steps button.on { color: var(--text); font-weight: 550 } .xp-steps button.on i, .xp-steps button.done i { background: var(--olive) }
.xp-steps button.done { color: var(--text-2) }
.xp-steps button:disabled { cursor: default }
`
export function XPStyles() { return <style>{XP_CSS}</style> }

// ---------------------------------------------------------------- contact picker
export function ContactPicker({ onPick, exclude = [], placeholder = 'Search people by name or email' }: { onPick: (c: Contact) => void; exclude?: string[]; placeholder?: string }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [act, setAct] = useState(0)
  const list = useDB(d => {
    const s = q.trim().toLowerCase()
    if (!s) return []
    return d.contacts.filter(c => c.status === 'active' && !c.duplicateOf && !exclude.includes(c.id) && (`${c.firstName} ${c.lastName}`.toLowerCase().includes(s) || c.email.toLowerCase().includes(s))).slice(0, 8)
  }, [q, exclude.join(',')])
  const pick = (c: Contact) => { onPick(c); setQ(''); setOpen(false) }
  return <div className="xp-pick">
    <div className="input-wrap"><Icon name="search" /><input className="input" value={q} placeholder={placeholder} aria-label={placeholder} onChange={e => { setQ(e.target.value); setOpen(true); setAct(0) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
      onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setAct(a => Math.min(list.length - 1, a + 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setAct(a => Math.max(0, a - 1)) } if (e.key === 'Enter' && list[act]) { e.preventDefault(); pick(list[act]) } }} /></div>
    {open && q.trim() && <div className="xp-pick-list" role="listbox">
      {list.map((c, i) => <button key={c.id} type="button" className={cx(i === act && 'act')} onMouseDown={e => { e.preventDefault(); pick(c) }}><Avatar name={fullName(c)} /><span className="grow"><span className="strong">{fullName(c)}</span><span className="xs faint" style={{ display: 'block' }}>{c.email} · {c.city}</span></span></button>)}
      {!list.length && <div className="small faint" style={{ padding: 8 }}>No matching people.</div>}
    </div>}
  </div>
}

// ---------------------------------------------------------------- lifecycle actions
export function previewPublic(e: Experience) { window.open(`${window.location.pathname}#/site/experience/${e.slug}`, '_blank', 'noopener') }
export function duplicate(e: Experience) {
  const copy = attempt(() => experiences.duplicateExperience(e.id))
  if (copy) { toast(<>Duplicated as a draft, moved four weeks later{e.type !== 'event' ? ' with the itinerary copied' : ''}.</>, { action: { label: 'Open copy', onClick: () => navigate(`/experiences/${copy.id}`) } }) }
}
export async function cancelExperience(e: Experience) {
  const regs = experiences.registrationsFor(e.id).length
  const pars = getDB().participants.filter(p => p.experienceId === e.id && p.status !== 'cancelled').length
  const ok = await confirm({ title: `Cancel ${e.title}?`, danger: true, confirmLabel: 'Cancel experience', cancelLabel: 'Keep it',
    body: <>
      <p>The experience is marked cancelled and removed from public listings.{regs > 0 && <> {regs} registration{regs === 1 ? ' is' : 's are'} released.</>}{pars > 0 && <> {pars} participant record{pars === 1 ? '' : 's'} stay for follow-up and refunds.</>}</p>
      <p className="mt8">Cancellation emails are prepared as previews only. Nothing is sent and no refunds are made automatically.</p>
    </> })
  if (!ok) return
  attempt(() => experiences.setExperienceStatus(e.id, 'cancelled'), `${e.title} cancelled. Cancellation emails are previews only.`)
}
export function setStatus(e: Experience, status: Experience['status']) {
  const prev = e.status
  const r = attempt(() => { experiences.setExperienceStatus(e.id, status); return true })
  if (!r) return
  const msg = status === 'published' ? 'Published in Sahra Command. Publishing to sahraandsoul.com needs the approved integration.' : status === 'draft' ? 'Moved back to draft and hidden from listings.' : status === 'completed' ? 'Marked as completed.' : status === 'archived' ? 'Archived.' : 'Status updated.'
  toast(msg, { action: prev !== 'cancelled' ? { label: 'Undo', onClick: () => attempt(() => experiences.setExperienceStatus(e.id, prev)) } : undefined })
}

// ---------------------------------------------------------------- facilitator picker
export function FacilitatorPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const facs = useDB(d => d.facilitators)
  return <div className="xp-chips">{facs.map(f => <button key={f.id} type="button" className="chip" aria-pressed={value.includes(f.id)} onClick={() => onChange(value.includes(f.id) ? value.filter(x => x !== f.id) : [...value, f.id])} title={f.role}>{value.includes(f.id) && <Icon name="check" size={12} />}{f.name}</button>)}</div>
}

// ---------------------------------------------------------------- edit details
export function EditDetailsModal({ e, onClose }: { e: Experience; onClose: () => void }) {
  const cur = e.price?.currency ?? 'USD'
  const [f, setF] = useState(() => ({ title: e.title, category: e.category, destination: e.destination, timezone: e.timezone, startDate: e.startDate, endDate: e.endDate, startTime: e.startTime ?? '', endTime: e.endTime ?? '', capacity: String(e.capacity), applicationRequired: e.applicationRequired, applicationDeadline: e.applicationDeadline ?? '', waitlistEnabled: e.waitlistEnabled, isFree: e.isFree, price: toMajorStr(e.price), deposit: toMajorStr(e.deposit), summary: e.summary, description: e.description, leadId: e.leadId, facilitatorIds: e.facilitatorIds, publicStatusLabel: e.publicStatusLabel ?? '' }))
  const set = (p: Partial<typeof f>) => setF(x => ({ ...x, ...p }))
  const errs = {
    title: !f.title.trim() ? 'Required' : '',
    dates: !f.startDate || !f.endDate ? 'Required' : f.endDate < f.startDate ? 'End date is before the start date' : '',
    capacity: !(Number(f.capacity) > 0) ? 'Enter at least 1' : '',
    deadline: f.applicationRequired && f.applicationDeadline && f.applicationDeadline > f.startDate ? 'Deadline is after the start date' : '',
  }
  const verifiedTouched = e.verification.verified && (f.title !== e.title || f.startDate !== e.startDate || f.endDate !== e.endDate || f.destination !== e.destination)
  const tzList = TZ_OPTIONS.some(t => t.id === f.timezone) ? TZ_OPTIONS : [...TZ_OPTIONS, { id: f.timezone, label: f.timezone }]
  const save = () => {
    if (Object.values(errs).some(Boolean)) return
    const patch: Partial<Experience> = {
      title: f.title.trim(), category: f.category.trim(), destination: f.destination.trim(), timezone: f.timezone, startDate: f.startDate, endDate: f.endDate,
      startTime: f.startTime || undefined, endTime: f.endTime || undefined, capacity: Math.round(Number(f.capacity)), applicationRequired: f.applicationRequired,
      applicationDeadline: f.applicationRequired ? f.applicationDeadline || undefined : undefined, waitlistEnabled: f.waitlistEnabled, isFree: f.isFree,
      price: f.isFree ? undefined : parseMoney(f.price, cur), deposit: f.isFree ? undefined : parseMoney(f.deposit, cur), summary: f.summary, description: f.description,
      leadId: f.leadId, facilitatorIds: f.facilitatorIds, publicStatusLabel: f.publicStatusLabel.trim() || undefined,
    }
    const changed = (Object.keys(patch) as (keyof Experience)[]).filter(k => JSON.stringify(patch[k]) !== JSON.stringify(e[k]))
    if (!changed.length) { onClose(); return }
    const sub: Partial<Experience> = {}; changed.forEach(k => { (sub as Record<string, unknown>)[k] = patch[k] })
    if (attempt(() => { experiences.updateExperience(e.id, sub); return true }, 'Details saved') ) onClose()
  }
  return <Modal open onClose={onClose} size="wide" title="Edit details" sub={`${TYPE_LABEL[e.type]} · changes are saved to the shared record that drives listings, detail pages and calendars.`}
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={save} perm="experiences.write" disabled={Object.values(errs).some(Boolean)}>Save changes</Btn></>}>
    {verifiedTouched && <div className="mb12"><Callout tone="warn">You are changing values that were verified on sahraandsoul.com ({e.verification.fields.join(', ')}). Sahra Command will no longer match the live site until the website is updated too.</Callout></div>}
    <div className="form-grid">
      <Field label="Title" className="full" error={errs.title}><input className="input" value={f.title} onChange={ev => set({ title: ev.target.value })} /></Field>
      <Field label="Category"><input className="input" value={f.category} onChange={ev => set({ category: ev.target.value })} /></Field>
      <Field label="Destination"><input className="input" value={f.destination} onChange={ev => set({ destination: ev.target.value })} /></Field>
      <Field label="Local time zone" hint={tzLabel(f.timezone, f.startDate || undefined)}><select className="select" value={f.timezone} onChange={ev => set({ timezone: ev.target.value })}>{tzList.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}</select></Field>
      <Field label="Lead"><UserSelect className="select" value={f.leadId} allowEmpty={false} onChange={v => set({ leadId: v ?? e.leadId })} /></Field>
      <Field label="Start date" error={errs.dates}><input type="date" className="input" value={f.startDate} onChange={ev => set({ startDate: ev.target.value })} /></Field>
      <Field label="End date"><input type="date" className="input" value={f.endDate} min={f.startDate} onChange={ev => set({ endDate: ev.target.value })} /></Field>
      {e.type === 'event' && <><Field label="Start time"><input type="time" className="input" value={f.startTime} onChange={ev => set({ startTime: ev.target.value })} /></Field>
        <Field label="End time"><input type="time" className="input" value={f.endTime} onChange={ev => set({ endTime: ev.target.value })} /></Field></>}
      <Field label="Capacity" error={errs.capacity}><input className="input" type="number" min={1} value={f.capacity} onChange={ev => set({ capacity: ev.target.value })} /></Field>
      <Field label="Public status label" hint="Optional, e.g. Sold out. Overrides the automatic label."><input className="input" value={f.publicStatusLabel} onChange={ev => set({ publicStatusLabel: ev.target.value })} /></Field>
      <div className="full row wrap gap16">
        <Switch checked={f.applicationRequired} onChange={v => set({ applicationRequired: v })} label="Application required" />
        <Switch checked={f.waitlistEnabled} onChange={v => set({ waitlistEnabled: v })} label="Waitlist when full" />
        <Switch checked={f.isFree} onChange={v => set({ isFree: v })} label="Free" />
      </div>
      {f.applicationRequired && <Field label="Application deadline" error={errs.deadline}><input type="date" className="input" value={f.applicationDeadline} onChange={ev => set({ applicationDeadline: ev.target.value })} /></Field>}
      {!f.isFree && <><Field label="Price (demo)" hint="Demo values; public prices are not published."><MoneyInput currency={cur} value={f.price} onChange={v => set({ price: v })} /></Field>
        <Field label="Deposit (demo)"><MoneyInput currency={cur} value={f.deposit} onChange={v => set({ deposit: v })} /></Field></>}
      <Field label="Facilitators" className="full"><FacilitatorPicker value={f.facilitatorIds} onChange={v => set({ facilitatorIds: v })} /></Field>
      <Field label="Summary" className="full" hint={`${f.summary.length}/200 · used on listings and in emails`}><textarea className="textarea" style={{ minHeight: 56 }} maxLength={200} value={f.summary} onChange={ev => set({ summary: ev.target.value })} /></Field>
      <Field label="Description" className="full"><textarea className="textarea" style={{ minHeight: 120 }} value={f.description} onChange={ev => set({ description: ev.target.value })} /></Field>
    </div>
  </Modal>
}

// ---------------------------------------------------------------- small presentational bits
export function Locked({ title = 'Restricted secure workflow (production only)', children }: { title?: string; children: ReactNode }) {
  return <div className="xp-lock"><span className="ico"><Icon name="lock" /></span><div className="grow"><div className="strong" style={{ color: 'var(--text)' }}>{title}</div><div className="mt4">{children}</div></div></div>
}
export function NoAccess({ perm, what }: { perm: string; what: string }) {
  return <div className="panel"><div className="empty"><Icon name="lock" /><h4>{what} is restricted</h4><p>Your role can't see this (needs {perm}). Switch role in Settings to preview another view.</p></div></div>
}
export function ExpDates({ e }: { e: Experience }) { return <>{fmtRange(e.startDate, e.endDate)}{e.type === 'event' && e.startTime ? `, ${clock(e.startTime)}${e.endTime ? `–${clock(e.endTime)}` : ''}` : ''}</> }
export const useExperience = (id: string) => useDB(d => d.experiences.find(x => x.id === id), [id])
export const useCurrentRoleKey = () => useDB(d => d.settings.viewAsRoleId ?? d.users.find(u => u.id === d.settings.currentUserId)?.roleId)
export const projectFor = (expId: string) => getDB().projects.find(p => p.experienceId === expId && p.status === 'active')?.id
