import { useEffect, useState, type ReactNode } from 'react'
import type { Currency, DivisionId, Notification, Settings } from '@/data/types'
import { Btn, Field, Switch, Badge, DivTag, UserSelect, Callout, Panel, Seg, attempt, toast, useLocalState, A, KV } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { core } from '@/services'
import { fmtMoney, convert, monthName, toMinor } from '@/lib/format'
import { writeSettings, changedKeys } from './writer'

export const CURRENCIES: Currency[] = ['USD', 'CAD', 'GBP', 'BDT', 'SAR']
const TIMEZONES = ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Toronto', 'Europe/London', 'Asia/Riyadh', 'Asia/Dhaka']

export function SectionHead({ title, sub, actions }: { title: string; sub?: ReactNode; actions?: ReactNode }) {
  return <div className="row mb16" style={{ alignItems: 'flex-start' }}><div className="grow"><h2 style={{ fontSize: 15 }}>{title}</h2>{sub && <div className="small muted mt4" style={{ maxWidth: 680 }}>{sub}</div>}</div>{actions}</div>
}
export function useCanManage() { return useDB(() => core.can('settings.manage')) }
export function ReadOnlyNote({ perm = 'settings.manage' }: { perm?: string }) { return <div className="mb16"><Callout>Your role can view these settings but not change them (needs {perm}).</Callout></div> }

// ------------------------------------------------------------ organisation profile
type OrgForm = Pick<Settings, 'orgName' | 'legalName' | 'timezone' | 'reportingCurrency' | 'fiscalYearStart'>
const ORG_LABELS: Partial<Record<keyof OrgForm, string>> = { orgName: 'Organisation name', legalName: 'Legal name', timezone: 'Time zone', reportingCurrency: 'Reporting currency', fiscalYearStart: 'Fiscal year start' }
export function OrganisationSection() {
  const s = useDB(d => d.settings)
  const can = useCanManage()
  const pick = (): OrgForm => ({ orgName: s.orgName, legalName: s.legalName, timezone: s.timezone, reportingCurrency: s.reportingCurrency, fiscalYearStart: s.fiscalYearStart })
  const [f, setF] = useState<OrgForm>(pick)
  useEffect(() => { setF(pick()) }, [s.orgName, s.legalName, s.timezone, s.reportingCurrency, s.fiscalYearStart]) // eslint-disable-line react-hooks/exhaustive-deps
  const changed = changedKeys(pick(), f, ORG_LABELS)
  const save = () => { if (!f.orgName.trim()) { toast('Organisation name is required.', { tone: 'bad' }); return } attempt(() => writeSettings('Organisation profile', `Changed ${changed.join(', ')}`, st => { Object.assign(st, { ...f, orgName: f.orgName.trim(), legalName: f.legalName.trim() }) }), 'Organisation profile saved') }
  return <>
    <SectionHead title="Organisation profile" sub="Used on invoices, exports and email footers. Changes are recorded in the audit history." />
    {!can && <ReadOnlyNote />}
    <Panel footer={<div className="row"><span className="small faint grow">{changed.length ? `Unsaved: ${changed.join(', ')}` : 'All changes saved'}</span><Btn disabled={!changed.length} onClick={() => setF(pick())}>Discard</Btn><Btn variant="primary" perm="settings.manage" disabled={!changed.length} onClick={save}>Save</Btn></div>}>
      <div className="form-grid">
        <Field label="Organisation name"><input className="input" value={f.orgName} disabled={!can} onChange={e => setF({ ...f, orgName: e.target.value })} /></Field>
        <Field label="Legal name" hint="Shown on invoices. Confirm with the founder before going live."><input className="input" value={f.legalName} disabled={!can} onChange={e => setF({ ...f, legalName: e.target.value })} /></Field>
        <Field label="Organisation time zone" hint="Dates and reports use this zone. Retreats keep their own local zone."><select className="select" value={f.timezone} disabled={!can} onChange={e => setF({ ...f, timezone: e.target.value })}>{TIMEZONES.map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}</select></Field>
        <Field label="Reporting currency" hint="Converted totals use this currency, always labelled “at demo rates”."><select className="select" value={f.reportingCurrency} disabled={!can} onChange={e => setF({ ...f, reportingCurrency: e.target.value as Currency })}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Fiscal year starts in"><select className="select" value={f.fiscalYearStart} disabled={!can} onChange={e => setF({ ...f, fiscalYearStart: Number(e.target.value) })}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(i, true)}</option>)}</select></Field>
      </div>
    </Panel>
  </>
}

// ------------------------------------------------------------ divisions
export function DivisionsSection() {
  const divisions = useDB(d => d.divisions)
  const conf = useDB(d => d.settings.divisions)
  const can = useCanManage()
  const set = (id: DivisionId, label: string, recipe: (c: Settings['divisions'][DivisionId]) => void) => attempt(() => writeSettings(`Division: ${divisions.find(x => x.id === id)?.name}`, label, s => recipe(s.divisions[id])), 'Division updated')
  return <>
    <SectionHead title="Divisions" sub="Each division has its own manager and default currency. Soul Strikers FC and Sahra Academy offerings are not yet confirmed by the founder, so their records are labelled throughout." />
    {!can && <ReadOnlyNote />}
    <div className="tbl-wrap"><div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>Division</th><th>Status</th><th>Enabled</th><th>Manager</th><th>Default currency</th></tr></thead>
      <tbody>{divisions.map(dv => { const c = conf[dv.id]; return <tr key={dv.id}>
        <td><div className="strong"><DivTag id={dv.id} /></div><div className="xs faint">{dv.handle} · {dv.description}</div></td>
        <td>{dv.confirmed ? <Badge tone="ok">Confirmed</Badge> : <Badge tone="warn" title="Offerings not yet confirmed by the founder">Unconfirmed</Badge>}</td>
        <td><Switch checked={c.enabled} disabled={!can} onChange={v => set(dv.id, v ? 'Enabled' : 'Disabled', x => { x.enabled = v })} /></td>
        <td style={{ minWidth: 170 }}>{can ? <UserSelect value={c.managerId} onChange={v => set(dv.id, `Manager → ${core.userName(v)}`, x => { x.managerId = v })} /> : core.userName(c.managerId)}</td>
        <td><select className="select sm" style={{ width: 90 }} value={c.defaultCurrency} disabled={!can} onChange={e => set(dv.id, `Default currency → ${e.target.value}`, x => { x.defaultCurrency = e.target.value as Currency })}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></td>
      </tr> })}</tbody>
    </table></div></div>
    <div className="xs faint mt8">Disabling a division hides it from new records in production. In the demonstration its existing records stay visible.</div>
  </>
}

// ------------------------------------------------------------ branding
const SWATCHES: { name: string; hex: string; use: string }[] = [
  { name: 'Night', hex: '#0E1013', use: 'Site hero backgrounds' },
  { name: 'Paper', hex: '#F4EEE5', use: 'Pages and email body' },
  { name: 'Sand', hex: '#DCCFBC', use: 'Rules and borders' },
  { name: 'Olive', hex: '#4E5A33', use: 'Primary actions' },
  { name: 'Rust', hex: '#A2543A', use: 'Accent and Sahra & Soul' },
  { name: 'Gold', hex: '#B8935F', use: 'Highlights and dividers' },
]
export function BrandingSection() {
  const brand = useDB(d => d.settings.brand)
  const theme = useDB(d => d.settings.theme)
  const copy = (hex: string) => { navigator.clipboard?.writeText(hex); toast(`${hex} copied`) }
  return <>
    <SectionHead title="Branding" sub="The palette and wordmark are taken from sahraandsoul.com and calmed for daily use inside Command." />
    <div className="grid g2">
      <Panel title="Wordmark">
        <div style={{ background: '#0E1013', borderRadius: 8, padding: '28px 16px', textAlign: 'center' }}>
          <div className="brand-type" style={{ color: '#F4EEE5', fontSize: 20, letterSpacing: '.24em' }}>{brand.wordmark}</div>
          <div style={{ width: 54, height: 1, background: '#B8935F', margin: '12px auto 0' }} />
        </div>
        <div style={{ background: '#F4EEE5', borderRadius: 8, padding: '18px 16px', textAlign: 'center', marginTop: 8 }}>
          <div className="brand-type" style={{ color: '#1A1714', fontSize: 15, letterSpacing: '.22em' }}>{brand.wordmark}</div>
        </div>
        <div className="xs faint mt8">Set in Marcellus. Used for small brand moments only; the interface uses Inter Tight.</div>
      </Panel>
      <Panel title="Interface theme" sub="Saved for this demo workspace">
        <Seg label="Theme" value={theme} onChange={v => core.setTheme(v)} options={[{ id: 'light', label: 'Light', icon: 'sun' }, { id: 'dark', label: 'Dark', icon: 'moon' }, { id: 'system', label: 'Match device', icon: 'phone' }]} />
        <div className="small muted mt12">Dark mode keeps the same warm palette with lighter accents for contrast.</div>
        <KV items={[['Primary', <span className="row"><i style={{ width: 14, height: 14, borderRadius: 3, background: brand.primary, display: 'inline-block' }} /><code>{brand.primary}</code></span>], ['Accent', <span className="row"><i style={{ width: 14, height: 14, borderRadius: 3, background: brand.accent, display: 'inline-block' }} /><code>{brand.accent}</code></span>]]} />
      </Panel>
    </div>
    <div className="section-title mt16">Palette</div>
    <div className="grid g3" style={{ gap: 10 }}>{SWATCHES.map(s => <button key={s.name} className="panel" onClick={() => copy(s.hex)} style={{ padding: 0, textAlign: 'left', cursor: 'pointer', overflow: 'hidden' }} title="Copy hex">
      <div style={{ height: 56, background: s.hex, borderBottom: '1px solid var(--line)' }} />
      <div style={{ padding: '8px 10px' }}><div className="row"><span className="strong small grow">{s.name}</span><code className="xs">{s.hex}</code></div><div className="xs faint">{s.use}</div></div>
    </button>)}</div>
  </>
}

// ------------------------------------------------------------ currency & FX
const USED: Record<Currency, string> = { USD: 'Local events, classes, coaching, Academy', CAD: 'Occasional Canadian participants', GBP: 'Occasional UK participants', BDT: 'Bangladesh ground costs', SAR: 'Umrah hotels and transport' }
export function CurrencySection() {
  const s = useDB(d => d.settings)
  const rows = CURRENCIES.map(c => ({ c, rate: s.fxToUSD[c], sample: convert({ amount: toMinor(100, c), currency: c }, s.reportingCurrency, s.fxToUSD) }))
  return <>
    <SectionHead title="Currency and exchange rates" sub="Money is stored in whole minor units (cents, paisa, halala) with its currency. Different currencies are never added together." />
    <Callout tone="info">{s.fxNote}</Callout>
    <div className="tbl-wrap mt12"><div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>Currency</th><th className="num">1 unit in USD</th><th className="num">100 units in {s.reportingCurrency}</th><th>Typically used for</th></tr></thead>
      <tbody>{rows.map(r => <tr key={r.c}><td className="strong">{r.c}{r.c === s.reportingCurrency && <span className="faint xs"> · reporting</span>}</td><td className="num tnum">{r.rate}</td><td className="num tnum">{fmtMoney(r.sample)}</td><td className="small muted">{USED[r.c]}</td></tr>)}</tbody>
    </table></div></div>
    <Panel title="Conversion rules" className="mt16">
      <ul className="col gap8 small muted" style={{ margin: 0, paddingLeft: 18 }}>
        <li>Totals are shown per currency by default, for example “$4,200 + SAR 18,000”.</li>
        <li>Where a single figure helps, amounts are converted into {s.reportingCurrency} and labelled “at demo rates”.</li>
        <li>Payments, refunds and invoices always stay in the currency they were made in.</li>
        <li>Production would use the payment provider's settlement rates for each payout, not a fixed table.</li>
      </ul>
    </Panel>
  </>
}

// ------------------------------------------------------------ reporting preferences
export function ReportingSection() {
  const s = useDB(d => d.settings)
  const can = useCanManage()
  const [converted, setConverted] = useLocalState('pref.convertedTotals', true)
  const [period, setPeriod] = useLocalState<'30' | '90' | 'ytd' | 'fy'>('pref.defaultPeriod', '90')
  return <>
    <SectionHead title="Reporting preferences" sub="How dashboards and exports present numbers." />
    <div className="grid g2">
      <Panel title="Organisation-wide">
        <div className="col gap12">
          <Field label="Weeks start on" hint="Calendars and weekly reports."><Seg label="Week start" value={String(s.weekStartsOn) as '0' | '1'} onChange={v => attempt(() => writeSettings('Reporting preferences', `Weeks start on ${v === '0' ? 'Sunday' : 'Monday'}`, st => { st.weekStartsOn = v === '0' ? 0 : 1 }), 'Saved')} options={[{ id: '0', label: 'Sunday' }, { id: '1', label: 'Monday' }]} /></Field>
          <KV items={[['Reporting currency', s.reportingCurrency], ['Fiscal year', `Starts in ${monthName(s.fiscalYearStart - 1, true)}`], ['Time zone', s.timezone]]} />
          <A to="/settings/organisation" className="small" ><span className="row gap4">Change in organisation profile<Icon name="chevron" size={12} /></span></A>
          {!can && <span className="xs faint">Changing these needs settings.manage.</span>}
        </div>
      </Panel>
      <Panel title="On this device" sub="Saved in this browser only">
        <div className="col gap12">
          <Switch checked={converted} onChange={setConverted} label="Show converted totals next to per-currency totals" />
          <Field label="Default reporting period"><select className="select" value={period} onChange={e => setPeriod(e.target.value as typeof period)}><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="ytd">Calendar year to date</option><option value="fy">Fiscal year to date</option></select></Field>
        </div>
      </Panel>
    </div>
    <div className="mt12"><Callout>Command is operational reporting. Year-end accounts and tax come from approved accounting software.</Callout></div>
  </>
}

// ------------------------------------------------------------ communication templates
export function TemplatesSection() {
  const tpls = useDB(d => d.emailTemplates)
  const group = (cat: 'transactional' | 'marketing') => tpls.filter(t => t.category === cat)
  return <>
    <SectionHead title="Communication templates" sub="Branded email templates. Transactional emails relate to something a person applied for, booked or bought; marketing emails only go to people with marketing consent." actions={<Btn size="sm" icon="mail" to="/marketing?tab=email">Open email studio</Btn>} />
    <div className="grid g2">{(['transactional', 'marketing'] as const).map(cat => <Panel key={cat} title={cat === 'transactional' ? 'Transactional' : 'Marketing'} sub={`${group(cat).length} templates`} tight>
      <div className="divide">{group(cat).map(t => <A key={t.id} to={`/marketing?tab=email&template=${t.id}`} className="list-row">
        <div className="grow" style={{ minWidth: 0 }}><div className="strong small ellipsis">{t.name}</div><div className="xs faint ellipsis">{t.subject}</div></div>
        {t.division === 'all' ? <span className="xs faint">All</span> : <DivTag id={t.division} short />}
        <Icon name="chevron" size={13} className="faint" />
      </A>)}</div>
    </Panel>)}</div>
    <div className="xs faint mt8">Every preview is labelled “Not sent”. Sending needs an approved email provider.</div>
  </>
}

// ------------------------------------------------------------ notifications
const KINDS: { id: Notification['kind']; label: string; hint: string }[] = [
  { id: 'application', label: 'Applications', hint: 'New and updated applications.' },
  { id: 'review', label: 'Reviews and approvals', hint: 'Emails and content waiting for approval.' },
  { id: 'event', label: 'Events and retreats', hint: 'Upcoming dates and capacity changes.' },
  { id: 'task', label: 'Tasks', hint: 'Assigned, due and overdue tasks.' },
  { id: 'payment', label: 'Payments', hint: 'Simulated payments, balances and refunds.' },
  { id: 'class', label: 'Classes', hint: 'Fajr Move Club and training sessions.' },
  { id: 'pass', label: 'Class passes', hint: 'Passes about to expire.' },
  { id: 'content', label: 'Website content', hint: 'Drafts and scheduled pages.' },
  { id: 'integration', label: 'Integrations', hint: 'Configuration and connection problems.' },
  { id: 'automation', label: 'Automations', hint: 'Automation runs and errors.' },
]
export function NotificationsSection() {
  const prefs = useDB(d => d.settings.notificationPrefs)
  const can = useCanManage()
  return <>
    <SectionHead title="Notification preferences" sub="Choose which kinds appear in the notification centre. Nothing is emailed or pushed in the demonstration." />
    {!can && <ReadOnlyNote />}
    <Panel tight><div className="divide">{KINDS.map(k => <div key={k.id} className="list-row">
      <div className="grow"><div className="strong small">{k.label}</div><div className="xs faint">{k.hint}</div></div>
      <Switch checked={prefs[k.id]} disabled={!can} onChange={v => attempt(() => writeSettings('Notification preferences', `${k.label} ${v ? 'on' : 'off'}`, s => { s.notificationPrefs[k.id] = v }), `${k.label} notifications ${v ? 'on' : 'off'}`)} />
    </div>)}</div></Panel>
  </>
}
