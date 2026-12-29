// Helpers shared by the Overview, Analytics and Division workspace pages.
import type { DB, DivisionId, Ref, Money, Currency, PublicFormKey } from '@/data/types'
import type { Period } from '@/services/finance'
import { analytics } from '@/services'
import type { PeriodKey } from '@/services/analytics'
import { DateRange } from '@/ui/kit'
import { setQuery } from '@/lib/router'
import { addDays, diffDays, fmtDate, fmtMoney, today, monthName, parseDate, dateInTz, endOfMonth, convert } from '@/lib/format'

export const PERIOD_KEYS: PeriodKey[] = ['today', 'week', 'month', 'quarter', 'year', 'custom']
export const DIV_IDS: DivisionId[] = ['soul', 'strength', 'strikers', 'academy']

const isKey = (s: string | null): s is PeriodKey => !!s && (PERIOD_KEYS as string[]).includes(s)
const isDay = (s: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s)

/** Reads the reporting period from the URL query (?period=&from=&to=) and writes changes back to it. */
export function usePeriodQuery(query: URLSearchParams, fallback: PeriodKey = 'month') {
  const raw = query.get('period')
  const key: PeriodKey = isKey(raw) ? raw : fallback
  const from = query.get('from'), to = query.get('to')
  const custom = isDay(from) && isDay(to) ? { from: from!, to: to! } : { from: addDays(today(), -30), to: today() }
  const period = analytics.periodFor(key, custom)
  return {
    key, period, custom,
    setKey: (k: PeriodKey) => setQuery(k === 'custom' ? { period: k, from: custom.from, to: custom.to } : { period: k === fallback ? undefined : k, from: undefined, to: undefined }),
    setCustom: (v: { from: string; to: string }) => setQuery({ period: 'custom', from: v.from, to: v.to }),
  }
}

export function PeriodControl({ value, custom, onKey, onCustom, label = 'Reporting period' }: { value: PeriodKey; custom: { from: string; to: string }; onKey: (k: PeriodKey) => void; onCustom: (v: { from: string; to: string }) => void; label?: string }) {
  return <div className="row gap4 wrap">
    <select className="select sm" aria-label={label} value={value} onChange={e => onKey(e.target.value as PeriodKey)} style={{ width: 'auto' }}>
      {PERIOD_KEYS.map(k => <option key={k} value={k}>{analytics.PERIOD_LABEL[k]}</option>)}
    </select>
    {value === 'custom' && <DateRange value={custom} onChange={onCustom} />}
  </div>
}

export type Bucket = 'day' | 'week' | 'month'
export function bucketFor(p: Period): Bucket { const n = diffDays(p.to, p.from) + 1; return n <= 31 ? 'day' : n <= 126 ? 'week' : 'month' }
export function bucketLabel(key: string, b: Bucket) {
  if (b === 'month') return monthName(Number(key.slice(5, 7)) - 1)
  return fmtDate(key, { year: false })
}
export function bucketTitle(key: string, b: Bucket) {
  if (b === 'month') return `${monthName(Number(key.slice(5, 7)) - 1, true)} ${key.slice(0, 4)}`
  if (b === 'week') return `Week of ${fmtDate(key)}`
  return fmtDate(key, { weekday: true })
}
/** Inclusive date span of a bucket key, clipped to the period. */
export function bucketSpan(key: string, b: Bucket, p: Period) {
  const from = b === 'month' ? `${key}-01` : key
  const to = b === 'month' ? endOfMonth(`${key}-01`) : b === 'week' ? addDays(key, 6) : key
  return { from: from < p.from ? p.from : from, to: to > p.to ? p.to : to }
}
/** Bucket keys covering a period, matching finance.revenueSeries (weeks start on Sunday). */
export function bucketKeys(p: Period, b: Bucket) {
  const keys: string[] = []
  for (let day = p.from; day <= p.to; day = addDays(day, 1)) { const k = keyOf(day, b); if (keys[keys.length - 1] !== k) keys.push(k) }
  return keys
}
export function keyOf(day: string, b: Bucket) { return b === 'month' ? day.slice(0, 7) : b === 'week' ? addDays(day, -parseDate(day).getUTCDay()) : day }

/** Change ratio for Stat deltas. Undefined when there is nothing meaningful to compare with. */
export function delta(cur: number, prev: number, label = 'vs previous period') { return prev > 0 ? { value: (cur - prev) / prev, label } : undefined }

export const money0 = (m: Money) => fmtMoney(m, { noCents: true })
export const moneyC = (m: Money) => fmtMoney(m, { compact: true, noCents: true })
export const rcFmt = (c: Currency) => (minor: number) => fmtMoney({ amount: minor, currency: c }, { compact: true, noCents: true })
export const listMoney = (list: Money[]) => list.length ? list.map(money0).join(' · ') : '—'
export const toRc = (d: DB, m: Money) => convert(m, d.settings.reportingCurrency, d.settings.fxToUSD)

export const FORM_DIVISION: Record<PublicFormKey, DivisionId | undefined> = {
  'retreat-application': 'soul', 'training-application': 'strength', 'fajr-pass': 'strength', 'football-registration': 'strikers', 'academy-interest': 'academy', newsletter: undefined, 'general-enquiry': undefined,
}
export const FORM_LABEL: Record<PublicFormKey, string> = {
  'retreat-application': 'Retreat application', 'training-application': 'Training application', 'fajr-pass': 'Fajr pass', 'football-registration': 'Football registration', 'academy-interest': 'Academy interest', newsletter: 'Newsletter', 'general-enquiry': 'General enquiry',
}

/** Division a registration belongs to, through its session or experience. */
export function registrationDivision(d: DB, r: DB['registrations'][number]): DivisionId | undefined {
  if (r.sessionId) return d.sessions.find(s => s.id === r.sessionId)?.division
  if (r.experienceId) return d.experiences.find(e => e.id === r.experienceId)?.division
  return undefined
}
export function attendanceDivision(d: DB, a: DB['attendance'][number]): DivisionId | undefined {
  if (a.sessionId) return d.sessions.find(s => s.id === a.sessionId)?.division
  if (a.experienceId) return d.experiences.find(e => e.id === a.experienceId)?.division
  return undefined
}
export function campaignDivision(d: DB, campaignId?: string) { return campaignId ? d.campaigns.find(c => c.id === campaignId)?.division : undefined }

/** Where a referenced record lives in the app. */
export function refHref(r?: Ref): string | undefined {
  if (!r) return undefined
  switch (r.type) {
    case 'contact': return `/community/${r.id}`
    case 'experience': return `/experiences/${r.id}`
    case 'application': return `/applications/${r.id}`
    case 'invoice': return `/finance?tab=invoices&invoice=${r.id}`
    case 'payment': return `/finance?tab=payments&payment=${r.id}`
    case 'expense': return `/finance?tab=expenses`
    case 'task': return `/operations?task=${r.id}`
    case 'project': return `/operations?project=${r.id}`
    case 'campaign': return `/marketing?campaign=${r.id}`
    case 'email': return `/marketing?tab=email&email=${r.id}`
    case 'post': return `/marketing?tab=social&post=${r.id}`
    case 'segment': return `/marketing?tab=segments`
    case 'resource': return `/academy?resource=${r.id}`
    case 'order': return `/academy?tab=orders&order=${r.id}`
    case 'session': return `/calendar?session=${r.id}`
    case 'pass': return `/strength?tab=passes`
    case 'coaching': return `/strength/clients/${r.id}`
    case 'football': return `/football/players/${r.id}`
    case 'content': return `/website?entry=${r.id}`
    case 'thread': return `/inbox?thread=${r.id}`
    case 'document': return `/docs`
    case 'automation': return `/automations?automation=${r.id}`
    case 'partial': return `/applications?tab=partials`
    case 'participant': return undefined
    case 'user': return `/settings/team`
  }
}

/** Latest activity and audit entries merged, newest first. Audit entries carry no division, so they only show in the all-divisions view. */
export function recentOps(d: DB, scope: 'all' | DivisionId, limit = 12) {
  const act = d.activity.filter(a => scope === 'all' || a.division === scope).map(a => ({ at: a.at, label: a.label, division: a.division, href: refHref(a.related) ?? (a.contactId ? `/community/${a.contactId}` : undefined), who: a.actorId, kind: a.type }))
  const aud = scope === 'all' ? d.audit.map(a => ({ at: a.at, label: `${a.entity.label}: ${a.action.replace(/[.-]/g, ' ')}${a.detail ? ` (${a.detail})` : ''}`, division: undefined as DivisionId | undefined, href: refHref(a.entity), who: a.actorId, kind: 'audit' })) : []
  return [...act, ...aud].sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit)
}

/** Monthly contact growth, scoped to a division when one is chosen. */
export function contactGrowth(d: DB, scope: 'all' | DivisionId, months = 6) {
  const t = today(); const out: { key: string; total: number; added: number }[] = []
  const list = d.contacts.filter(c => c.status === 'active' && (scope === 'all' || c.divisions.includes(scope)))
  for (let i = months - 1; i >= 0; i--) {
    const ms = shiftMonth(t, -i); const end = endOfMonth(ms)
    out.push({ key: ms.slice(0, 7), total: list.filter(c => dateInTz(c.createdAt) <= end).length, added: list.filter(c => dateInTz(c.createdAt).slice(0, 7) === ms.slice(0, 7)).length })
  }
  return out
}
function shiftMonth(d: string, n: number) { const x = parseDate(d.slice(0, 8) + '01'); x.setUTCMonth(x.getUTCMonth() + n); return x.toISOString().slice(0, 10) }

export const STYLE = `
.ov-q { display: flex; align-items: center; gap: 10px; padding: 8px 14px; min-height: 44px; transition: background var(--t) }
.ov-q:hover { background: var(--surface-2) }
.ov-q .ic { width: 26px; height: 26px; border-radius: 7px; display: grid; place-items: center; flex: none; background: var(--surface-2); color: var(--text-2) }
.ov-q .ic svg { width: 14px; height: 14px }
.ov-q .ic.bad { background: var(--bad-soft); color: var(--bad) } .ov-q .ic.warn { background: var(--warn-soft); color: var(--warn) } .ov-q .ic.info { background: var(--info-soft); color: var(--info) } .ov-q .ic.gold { background: var(--gold-soft); color: color-mix(in srgb, var(--gold) 70%, var(--text)) }
.ov-q .t { font-weight: 500; font-size: 13px }
.ov-q .m { font-size: 11.5px; color: var(--text-3) }
.ov-gh { display: flex; align-items: center; gap: 8px; width: 100%; border: 0; background: var(--surface-2); padding: 5px 14px; cursor: pointer; text-align: left; border-bottom: 1px solid var(--line) }
.ov-gh:hover .end { color: var(--text) }
.ov-q + .ov-q { border-top: 1px solid var(--line) }
.ov-dl { display: grid; grid-template-columns: 74px minmax(0, 1fr); gap: 10px; align-items: baseline; padding: 7px 14px; font-size: 12.5px }
.ov-dl:hover { background: var(--surface-2) }
.ov-dl .w { font-size: 11.5px; color: var(--text-3); font-variant-numeric: tabular-nums }
.ov-dl .w.late { color: var(--bad) }
.ov-div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 12px; padding: 10px 14px; transition: background var(--t) }
.ov-div:hover { background: var(--surface-2) }
.ov-div .facts { grid-column: 1 / -1; display: flex; gap: 14px; flex-wrap: wrap; font-size: 11.5px; color: var(--text-3) }
.ov-div .facts b { color: var(--text-2); font-weight: 600; font-variant-numeric: tabular-nums }
.ov-foot { font-size: 11.5px; color: var(--text-3); display: flex; align-items: center; gap: 6px; margin-top: 18px }
.ov-mini { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px }
.ov-mini > * { display: block; border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; min-width: 0 }
.ov-mini > a:hover { background: var(--surface-2) }
.ov-mini .k { font-size: 11px; color: var(--text-3) } .ov-mini .v { font-size: 16px; font-weight: 600; font-variant-numeric: tabular-nums; letter-spacing: -.01em }
.ov-cust label { display: flex; align-items: center; gap: 10px; padding: 7px 2px; border-bottom: 1px solid var(--line); cursor: pointer; font-size: 13px }
.ov-cust label:last-child { border-bottom: 0 }
@media (max-width: 720px) { .ov-dl { grid-template-columns: 64px minmax(0, 1fr) } .ov-q { padding: 8px 12px } }
`
export function Styles() { return <style>{STYLE}</style> }
