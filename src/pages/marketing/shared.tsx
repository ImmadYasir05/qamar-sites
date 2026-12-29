// Shared helpers for the Marketing module (local to this folder).
import type { DB, Application, EmailBlock, SegmentRule, SocialPost, DocumentFile } from '@/data/types'
import { dateInTz, startOfWeek, addDays, today, fmtDate } from '@/lib/format'
import { setQuery } from '@/lib/router'

export type MkTab = 'overview' | 'campaigns' | 'email' | 'segments' | 'social' | 'assets' | 'utm'
export const MK_TABS: { id: MkTab; label: string }[] = [
  { id: 'overview', label: 'Overview' }, { id: 'campaigns', label: 'Campaigns' }, { id: 'email', label: 'Email' },
  { id: 'segments', label: 'Segments' }, { id: 'social', label: 'Social' }, { id: 'assets', label: 'Assets' }, { id: 'utm', label: 'UTM builder' },
]
/** Switches tab and clears every record-level query key so each tab opens on its list. */
export const goTab = (tab: MkTab, extra: Record<string, string | undefined> = {}) =>
  setQuery({ tab, campaign: undefined, id: undefined, new: undefined, segment: undefined, post: undefined, view: undefined, folder: undefined, status: undefined, ...extra }, false)

export const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T

// ---------------------------------------------------------------- email blocks
export const BLOCK_TYPES: { id: EmailBlock['type']; label: string; icon: string }[] = [
  { id: 'heading', label: 'Heading', icon: 'edit' }, { id: 'text', label: 'Text', icon: 'list' }, { id: 'button', label: 'Button', icon: 'link' },
  { id: 'details', label: 'Details box', icon: 'info' }, { id: 'quote', label: 'Quote', icon: 'star' }, { id: 'divider', label: 'Divider', icon: 'more' }, { id: 'image', label: 'Image', icon: 'image' },
]
export const PLACEHOLDERS: { key: string; label: string }[] = [
  { key: 'first_name', label: 'First name' }, { key: 'last_name', label: 'Last name' },
  { key: 'experience_title', label: 'Experience title' }, { key: 'experience_dates', label: 'Experience dates' },
  { key: 'experience_destination', label: 'Destination' }, { key: 'experience_summary', label: 'Experience summary' },
  { key: 'experience_url', label: 'Experience link' }, { key: 'application_deadline', label: 'Application deadline' },
  { key: 'deposit_amount', label: 'Deposit amount' }, { key: 'site_url', label: 'Website link' },
]
export const KNOWN_KEYS = new Set(PLACEHOLDERS.map(p => p.key))
/** Placeholders used in an email that the preview cannot resolve (they stay visible, nothing is guessed). */
export function unknownPlaceholders(texts: string[]) {
  const out = new Set<string>()
  for (const t of texts) for (const m of t.matchAll(/\{\{(\w+)\}\}/g)) if (!KNOWN_KEYS.has(m[1])) out.add(m[1])
  return [...out]
}

// ---------------------------------------------------------------- segments
export type RuleField = SegmentRule['field']
export const RULE_FIELDS: { id: RuleField; label: string }[] = [
  { id: 'division', label: 'Division interest' }, { id: 'tag', label: 'Tag' }, { id: 'consent', label: 'Has consent for' },
  { id: 'newsletter', label: 'Newsletter subscriber' }, { id: 'communityMember', label: 'Community member' }, { id: 'city', label: 'City or area' },
  { id: 'source', label: 'Lead source' }, { id: 'attendedExperience', label: 'Attended experience' }, { id: 'hasActivePass', label: 'Has an active class pass' },
]
export function ruleValues(field: RuleField, d: DB): { id: string; label: string }[] {
  switch (field) {
    case 'division': return d.divisions.map(x => ({ id: x.id, label: x.name }))
    case 'tag': return [...new Set(d.contacts.flatMap(c => c.tags))].sort().map(t => ({ id: t, label: t }))
    case 'consent': return [{ id: 'marketingEmail', label: 'Marketing email' }, { id: 'whatsapp', label: 'WhatsApp' }, { id: 'sms', label: 'SMS' }]
    case 'newsletter': case 'communityMember': case 'hasActivePass': return [{ id: 'true', label: 'Yes' }, { id: 'false', label: 'No' }]
    case 'city': return [{ id: 'DMV', label: 'DMV (VA, MD, DC)' }, ...[...new Set(d.contacts.map(c => c.city).filter(Boolean))].sort().map(c => ({ id: c, label: c }))]
    case 'source': return SOURCES.map(s => ({ id: s.id, label: s.label }))
    case 'attendedExperience': return d.experiences.map(e => ({ id: e.id, label: e.title }))
  }
}
export const OPS: { id: SegmentRule['op']; label: string }[] = [{ id: 'is', label: 'is' }, { id: 'includes', label: 'includes' }, { id: 'is-not', label: 'is not' }]
export function describeRule(r: SegmentRule, d: DB) {
  const f = RULE_FIELDS.find(x => x.id === r.field)?.label ?? r.field
  const v = ruleValues(r.field, d).find(x => x.id === r.value)?.label ?? r.value
  if (r.field === 'hasActivePass') return r.op === 'is-not' ? 'Has no active class pass' : 'Has an active class pass'
  return `${f} ${OPS.find(o => o.id === r.op)?.label ?? r.op} ${v}`
}

export const SOURCES: { id: string; label: string }[] = [
  { id: 'website', label: 'Website' }, { id: 'instagram', label: 'Instagram' }, { id: 'referral', label: 'Referral' }, { id: 'event', label: 'Event' },
  { id: 'jotform', label: 'Jotform' }, { id: 'google-forms', label: 'Google Forms' }, { id: 'whatsapp', label: 'WhatsApp' }, { id: 'manual', label: 'Added by staff' }, { id: 'import', label: 'Import' },
]

// ---------------------------------------------------------------- social
export const ACCOUNTS = ['@sahraandsoul', '@sahraandstrength', '@soulstrikersfc', '@sahracademy']
export const ACCOUNT_DIV: Record<string, SocialPost['division']> = { '@sahraandsoul': 'soul', '@sahraandstrength': 'strength', '@soulstrikersfc': 'strikers', '@sahracademy': 'academy' }
export const POST_STATUSES: SocialPost['status'][] = ['idea', 'draft', 'in-review', 'approved', 'scheduled', 'published']
export const FORMATS: SocialPost['format'][] = ['feed', 'story', 'reel', 'carousel']
export const POST_CATEGORIES = ['Announcement', 'Education', 'Engagement', 'Deadline', 'Schedule', 'Community', 'Product', 'Event']
export const MK_FOLDERS = ['Marketing assets', 'Brand assets', 'Event materials']
export const assetDocs = (d: DB): DocumentFile[] => d.documents.filter(x => MK_FOLDERS.includes(x.folder) || x.kind === 'image')

// ---------------------------------------------------------------- application activity
/** Applications per week for one experience. Every record is fictional demo data. */
export function weeklyApplications(apps: Application[], weeks = 12) {
  const end = startOfWeek(today())
  const min = addDays(end, -7 * (weeks - 1)), cap = addDays(end, -7 * 25)
  const first = apps.length ? startOfWeek(dateInTz(apps.reduce((a, b) => a.submittedAt < b.submittedAt ? a : b).submittedAt)) : min
  const start = first < min ? (first < cap ? cap : first) : min
  const labels: string[] = []
  for (let w = start; w <= end; w = addDays(w, 7)) labels.push(w)
  const bucket = (s: (a: Application) => boolean) => labels.map(w => apps.filter(a => s(a) && startOfWeek(dateInTz(a.submittedAt)) === w).length)
  return {
    labels, axis: (i: number) => fmtDate(labels[i], { year: false }),
    series: [
      { key: 'open', label: 'In review', color: 'var(--gold)', values: bucket(a => ['new', 'under-review', 'info-requested'].includes(a.status)) },
      { key: 'accepted', label: 'Accepted', color: 'var(--olive)', values: bucket(a => a.status === 'accepted') },
      { key: 'other', label: 'Waitlisted, declined or withdrawn', color: 'var(--text-3)', values: bucket(a => ['waitlisted', 'declined', 'withdrawn'].includes(a.status)) },
    ],
  }
}

export const toLocalInput = (iso?: string) => { if (!iso) return ''; const dt = new Date(iso); const p = (n: number) => String(n).padStart(2, '0'); return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}T${p(dt.getHours())}:${p(dt.getMinutes())}` }
export const fromLocalInput = (v: string) => v ? new Date(v).toISOString() : undefined

/** Scoped styles for this module (prefix mk-). */
export const MK_CSS = `
.mk-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}
.mk-asset{border:1px solid var(--line);border-radius:10px;background:var(--surface);overflow:hidden;cursor:pointer;text-align:left;padding:0;transition:box-shadow var(--t),border-color var(--t)}
.mk-asset:hover{box-shadow:var(--shadow-2);border-color:var(--line-2)}
.mk-asset .thumb{border-radius:0;height:110px}
.mk-asset .b{padding:9px 11px}
.mk-tpl{border:1px solid var(--line);border-radius:10px;background:var(--surface);overflow:hidden;display:flex;flex-direction:column}
.mk-tpl .pv{height:210px;overflow:hidden;position:relative;background:#F4EEE5;border-bottom:1px solid var(--line)}
.mk-tpl .pv>div{transform:scale(.46);transform-origin:top left;width:217%;pointer-events:none}
.mk-tpl .pv::after{content:'';position:absolute;left:0;right:0;bottom:0;height:40px;background:linear-gradient(transparent,#F4EEE5)}
.mk-block{border:1px solid var(--line);border-radius:9px;background:var(--surface);padding:8px 10px}
.mk-block.focus{border-color:var(--rust);box-shadow:0 0 0 3px color-mix(in srgb,var(--rust) 12%,transparent)}
.mk-ig{width:100%;max-width:320px;margin:0 auto;border-radius:18px;border:1px solid var(--line-2);background:var(--raised);overflow:hidden;font-size:12.5px}
.mk-ig .hd{display:flex;align-items:center;gap:8px;padding:9px 11px}
.mk-ig .av{width:28px;height:28px;border-radius:50%;background:var(--olive);color:#F4EEE5;display:grid;place-items:center;font-family:var(--brand-font);font-size:11px}
.mk-ig .media{position:relative;display:grid;place-items:center;border-radius:0}
.mk-ig .media.sq{aspect-ratio:1/1}.mk-ig .media.tall{aspect-ratio:9/16}
.mk-ig .media .ov{position:absolute;left:12px;right:12px;bottom:14px;color:#F4EEE5;font-size:13px;line-height:1.35;text-shadow:0 1px 8px rgba(0,0,0,.4)}
.mk-ig .bars{position:absolute;top:8px;left:10px;right:10px;display:flex;gap:3px}.mk-ig .bars i{flex:1;height:2px;border-radius:2px;background:rgba(244,238,229,.45)}.mk-ig .bars i:first-child{background:#F4EEE5}
.mk-ig .dots{display:flex;gap:4px;justify-content:center;padding:6px 0 0}.mk-ig .dots i{width:5px;height:5px;border-radius:50%;background:var(--line-2)}.mk-ig .dots i:first-child{background:var(--rust)}
.mk-ig .act{display:flex;gap:12px;padding:8px 11px 2px;color:var(--text-2)}
.mk-ig .cap{padding:4px 11px 12px;line-height:1.45}
.mk-cal-post{display:block;width:100%;text-align:left;border:0;border-radius:4px;padding:2px 5px;font-size:11px;line-height:1.3;cursor:pointer;background:color-mix(in srgb,var(--dc) 14%,transparent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)}
.mk-cal-post:hover{background:color-mix(in srgb,var(--dc) 24%,transparent)}
.mk-steps{display:flex;gap:6px;margin-bottom:14px}.mk-steps span{flex:1;font-size:11.5px;color:var(--text-3);border-top:2px solid var(--surface-3);padding-top:6px}.mk-steps span.on{color:var(--text);border-color:var(--olive)}
.mk-pick{display:flex;gap:10px;align-items:flex-start;width:100%;text-align:left;border:1px solid var(--line);border-radius:9px;padding:10px 12px;background:var(--surface);cursor:pointer}
.mk-pick[aria-pressed='true']{border-color:var(--olive);background:var(--olive-soft)}
.mk-url{word-break:break-all;font-family:var(--mono);font-size:12px;background:var(--surface-2);border:1px solid var(--line);border-radius:8px;padding:10px 12px}
`
