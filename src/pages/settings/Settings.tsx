// Settings: organisation, people, permissions, integrations, data and the demonstration itself.
import type { ComponentType } from 'react'
import type { PageProps } from '@/shell/routes'
import { PageHeader, Badge } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { navigate, href } from '@/lib/router'
import { cx } from '@/lib/format'
import { OrganisationSection, DivisionsSection, BrandingSection, CurrencySection, ReportingSection, TemplatesSection, NotificationsSection } from './OrgSections'
import { UsersSection, RolesSection, IntegrationsSection, SecuritySection } from './TeamSections'
import { DataSection, AuditSection, RetentionSection, DemoSection } from './DataSections'

interface Sec { id: string; label: string; icon: string; C: ComponentType }
const NAV: { group: string; items: Sec[] }[] = [
  { group: 'Organisation', items: [
    { id: 'organisation', label: 'Organisation profile', icon: 'overview', C: OrganisationSection },
    { id: 'divisions', label: 'Divisions', icon: 'layers', C: DivisionsSection },
    { id: 'branding', label: 'Branding', icon: 'star', C: BrandingSection },
    { id: 'currency', label: 'Currency and FX', icon: 'coins', C: CurrencySection },
    { id: 'reporting', label: 'Reporting preferences', icon: 'chart', C: ReportingSection },
  ] },
  { group: 'Communication', items: [
    { id: 'templates', label: 'Communication templates', icon: 'mail', C: TemplatesSection },
    { id: 'notifications', label: 'Notification preferences', icon: 'bell', C: NotificationsSection },
  ] },
  { group: 'People and access', items: [
    { id: 'team', label: 'Users and team', icon: 'people', C: UsersSection },
    { id: 'roles', label: 'Roles and permissions', icon: 'shield', C: RolesSection },
    { id: 'security', label: 'Account security', icon: 'lock', C: SecuritySection },
  ] },
  { group: 'Systems and data', items: [
    { id: 'integrations', label: 'Integrations', icon: 'link', C: IntegrationsSection },
    { id: 'data', label: 'Data import and export', icon: 'download', C: DataSection },
    { id: 'audit', label: 'Audit history', icon: 'history', C: AuditSection },
    { id: 'retention', label: 'Data retention', icon: 'clock', C: RetentionSection },
    { id: 'demo', label: 'Demonstration', icon: 'sparkle', C: DemoSection },
  ] },
]
const ALL = NAV.flatMap(g => g.items)
const ALIAS: Record<string, string> = { org: 'organisation', profile: 'organisation', users: 'team', permissions: 'roles', fx: 'currency', export: 'data', import: 'data', reset: 'demo' }

const CSS = `
.set-wrap { display: grid; grid-template-columns: 224px minmax(0, 1fr); gap: 24px; align-items: start }
.set-nav { position: sticky; top: calc(var(--top) + 16px); display: flex; flex-direction: column; gap: 1px }
.set-nav .gl { font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--text-3); padding: 12px 10px 4px }
.set-nav .gl:first-child { padding-top: 0 }
.set-nav a { display: flex; align-items: center; gap: 9px; height: 32px; padding: 0 10px; border-radius: 6px; color: var(--text-2); font-size: 13px; transition: background var(--t), color var(--t) }
.set-nav a:hover { background: var(--surface-2); color: var(--text) }
.set-nav a[aria-current='page'] { background: var(--surface-2); color: var(--text); font-weight: 550 }
.set-nav a svg { width: 15px; height: 15px; flex: none; color: var(--text-3) }
.set-mnav { display: none }
.set-ic { width: 30px; height: 30px; border-radius: 7px; display: grid; place-items: center; flex: none; background: var(--surface-2); color: var(--text-2) }
.set-matrix th.c, .set-matrix td.c { text-align: center; width: 76px; padding: 0 6px }
.set-matrix th.c { font-size: 11px; white-space: nowrap }
.set-matrix td.c.on { background: color-mix(in srgb, var(--olive-soft) 60%, transparent) }
.set-matrix tr.g td { background: var(--surface-2); font-size: 11px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: var(--text-3); height: 30px }
.set-matrix td { height: 38px }
@media (max-width: 900px) { .set-wrap { grid-template-columns: minmax(0, 1fr) } .set-nav { display: none } .set-mnav { display: block; margin-bottom: 16px } }
`

export default function SettingsPage({ params, query }: PageProps) {
  const raw = (params[0] || query.get('tab') || 'organisation').toLowerCase()
  const id = ALIAS[raw] ?? raw
  const sec = ALL.find(s => s.id === id) ?? ALL[0]
  const viewAs = useDB(d => d.settings.viewAsRoleId)
  const C = sec.C
  return <>
    <style>{CSS}</style>
    <PageHeader title="Settings" crumbs={[{ label: 'Settings', to: '/settings' }, { label: sec.label }]} sub="Organisation, people, access, integrations and data." meta={viewAs ? <Badge tone="gold" plain>Previewing another role. Some settings are read-only.</Badge> : undefined} />
    <div className="set-wrap">
      <nav className="set-nav" aria-label="Settings sections">
        {NAV.map(g => <div key={g.group} style={{ display: 'contents' }}>
          <div className="gl">{g.group}</div>
          {g.items.map(s => <a key={s.id} href={href(`/settings/${s.id}`)} aria-current={s.id === sec.id ? 'page' : undefined}><Icon name={s.icon} />{s.label}</a>)}
        </div>)}
      </nav>
      <div className="set-mnav">
        <select className="select" value={sec.id} onChange={e => navigate(`/settings/${e.target.value}`)} aria-label="Settings section">
          {NAV.map(g => <optgroup key={g.group} label={g.group}>{g.items.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</optgroup>)}
        </select>
      </div>
      <div className={cx('page-in')} key={sec.id} style={{ minWidth: 0 }}><C /></div>
    </div>
  </>
}
