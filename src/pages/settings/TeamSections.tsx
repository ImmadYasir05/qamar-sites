import { useState } from 'react'
import type { Integration, Permission, Role, RoleId } from '@/data/types'
import { Btn, Field, Badge, Status, UserAvatar, Callout, Panel, Modal, DataTable, type Column, KV, toast, useLocalState } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB } from '@/data/db'
import { core } from '@/services'
import { relTime, fmtDateTime } from '@/lib/format'
import { SectionHead } from './OrgSections'

// ------------------------------------------------------------ users & team
interface Invite { id: string; name: string; email: string; roleId: RoleId; at: string }
export function UsersSection() {
  const users = useDB(d => d.users)
  const roles = useDB(d => d.roles)
  const me = useDB(d => d.settings.currentUserId)
  const canTeam = useDB(() => core.can('team.manage'))
  const [invites, setInvites] = useLocalState<Invite[]>('settings.invites', [])
  const [open, setOpen] = useState(false)
  const roleName = (id: RoleId) => roles.find(r => r.id === id)?.name ?? id
  type U = (typeof users)[number]
  const cols: Column<U>[] = [
    { key: 'name', header: 'Name', sort: u => u.name, render: u => <div className="row"><UserAvatar id={u.id} /><div style={{ minWidth: 0 }}><div className="strong">{u.name}{u.id === me && <span className="faint xs"> · you</span>}</div><div className="xs faint">{u.title}</div></div></div> },
    { key: 'role', header: 'Role', sort: u => roleName(u.roleId), render: u => <span className="small">{roleName(u.roleId)}</span> },
    { key: 'email', header: 'Email', render: u => <span className="small mono">{u.email}</span> },
    { key: 'kind', header: 'Record', render: u => u.fictional ? <Badge plain>Fictional</Badge> : <Badge tone="olive" plain>Founder (real name)</Badge> },
  ]
  return <>
    <SectionHead title="Users and team" sub="Everyone except the founder is a fictional team member created for the demonstration." actions={<Btn size="sm" variant="primary" icon="plus" perm="team.manage" onClick={() => setOpen(true)}>Invite user</Btn>} />
    <DataTable rows={users} columns={cols} rowKey={u => u.id} mobileCard={u => <><div className="strong">{u.name}</div><div className="kv"><span>{roleName(u.roleId)}</span><span>{u.fictional ? 'Fictional' : 'Founder'}</span></div></>} />
    <div className="section-title mt24">Pending invitations <span className="faint xs">{invites.length}</span></div>
    {invites.length ? <Panel tight><div className="divide">{invites.map(i => <div key={i.id} className="list-row">
      <span className="avatar">{i.name.slice(0, 1).toUpperCase() || '?'}</span>
      <div className="grow" style={{ minWidth: 0 }}><div className="strong small">{i.name}</div><div className="xs faint">{i.email} · {roleName(i.roleId)} · recorded {relTime(i.at)}</div></div>
      <Badge tone="gold" plain>Pending · not sent</Badge>
      <Btn size="xs" variant="ghost" disabled={!canTeam} onClick={() => { setInvites(invites.filter(x => x.id !== i.id)); toast('Invitation removed') }}>Revoke</Btn>
    </div>)}</div></Panel> : <div className="small faint">No pending invitations.</div>}
    {open && <InviteModal roles={roles} onClose={() => setOpen(false)} onSave={i => { setInvites([i, ...invites]); setOpen(false); toast('Invitation recorded. No email was sent.') }} />}
  </>
}
function InviteModal({ roles, onClose, onSave }: { roles: Role[]; onClose: () => void; onSave: (i: Invite) => void }) {
  const [f, setF] = useState({ name: '', email: '', roleId: 'viewer' as RoleId })
  const [touched, setTouched] = useState(false)
  const errs = { name: f.name.trim() ? '' : 'Required', email: /.+@.+\..+/.test(f.email) ? '' : 'Enter a valid email' }
  const role = roles.find(r => r.id === f.roleId)
  return <Modal open onClose={onClose} title="Invite a team member" sub="Recorded in this browser only"
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" onClick={() => { setTouched(true); if (errs.name || errs.email) return; onSave({ id: `inv_${Date.now().toString(36)}`, ...f, name: f.name.trim(), at: new Date().toISOString() }) }}>Record invitation</Btn></>}>
    <div className="col gap12">
      <div className="form-grid">
        <Field label="Name" error={touched ? errs.name : ''}><input className="input" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} data-autofocus /></Field>
        <Field label="Email" error={touched ? errs.email : ''} hint="Use an example.com address in the demo."><input className="input" type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Role" className="full" hint={role?.description}><select className="select" value={f.roleId} onChange={e => setF({ ...f, roleId: e.target.value as RoleId })}>{roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
      </div>
      <Callout>No email is sent. In production the identity provider emails a one-time invitation link, and the person sets up their own sign-in with multi-factor authentication.</Callout>
    </div>
  </Modal>
}

// ------------------------------------------------------------ roles & permissions
const GROUPS: { label: string; perms: [Permission, string][] }[] = [
  { label: 'Community', perms: [['contacts.read', 'View contacts'], ['contacts.write', 'Edit contacts'], ['contacts.import', 'Import'], ['contacts.export', 'Export'], ['contacts.delete', 'Delete and merge']] },
  { label: 'Applications', perms: [['applications.read', 'View'], ['applications.write', 'Edit and request info'], ['applications.decide', 'Accept or decline']] },
  { label: 'Experiences', perms: [['experiences.read', 'View'], ['experiences.write', 'Edit'], ['experiences.publish', 'Publish'], ['participants.restricted', 'Restricted participant records']] },
  { label: 'Strength and football', perms: [['classes.checkin', 'Class check-in'], ['classes.write', 'Edit classes'], ['coaching.read', 'View coaching'], ['coaching.write', 'Edit coaching'], ['football.read', 'View football'], ['football.write', 'Edit football']] },
  { label: 'Academy', perms: [['academy.read', 'View'], ['academy.write', 'Edit']] },
  { label: 'Finance', perms: [['finance.read', 'View'], ['finance.write', 'Record payments and invoices'], ['finance.export', 'Export']] },
  { label: 'Marketing and website', perms: [['marketing.read', 'View marketing'], ['marketing.write', 'Edit drafts'], ['website.read', 'View website content'], ['website.publish', 'Publish website content']] },
  { label: 'Workspace', perms: [['tasks.write', 'Edit tasks'], ['automations.manage', 'Manage automations']] },
  { label: 'Organisation', perms: [['settings.manage', 'Organisation settings'], ['team.manage', 'Team and invitations'], ['demo.reset', 'Reset demo data']] },
]
const SHORT: Record<RoleId, string> = { founder: 'Founder', 'division-manager': 'Division mgr', 'retreat-coordinator': 'Retreats', 'training-coordinator': 'Training', 'football-coordinator': 'Football', 'academy-manager': 'Academy', marketing: 'Marketing', finance: 'Finance', viewer: 'Viewer' }
export function RolesSection() {
  const roles = useDB(d => d.roles)
  const users = useDB(d => d.users)
  const viewAs = useDB(d => d.settings.viewAsRoleId)
  const ownRole = useDB(d => core.currentUser(d).roleId)
  const active = viewAs ?? ownRole
  const preview = (r: Role) => { core.setViewAs(r.id === ownRole ? undefined : r.id); toast(r.id === ownRole ? 'Back to your own role' : `Previewing as ${r.name}. Buttons your role can't use are disabled.`, { tone: 'info' }) }
  return <>
    <SectionHead title="Roles and permissions" sub="Least privilege: each role gets only what its work needs. Preview the app as any role to see what it can and can't do." />
    <Callout icon="shield">In production every permission is enforced on the server, at the data and action level, not only by hiding buttons. A request without the permission is refused and logged. The demonstration runs the same checks in the browser so the behaviour matches.</Callout>
    <div className="tbl-wrap mt16"><div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>Role</th><th>Scope</th><th className="num">People</th><th className="num">Permissions</th><th /></tr></thead>
      <tbody>{roles.map(r => <tr key={r.id} className={r.id === active ? 'sel' : undefined}>
        <td><div className="strong">{r.name}</div><div className="xs faint" style={{ whiteSpace: 'normal' }}>{r.description}</div></td>
        <td className="small">{r.divisions === 'all' ? 'All divisions' : r.divisions.map(d => d[0].toUpperCase() + d.slice(1)).join(', ')}</td>
        <td className="num tnum">{users.filter(u => u.roleId === r.id).length}</td>
        <td className="num tnum">{r.permissions.length}</td>
        <td className="num">{r.id === active ? <Badge tone="olive">{viewAs ? 'Previewing' : 'Your role'}</Badge> : <Btn size="xs" icon="eye" onClick={() => preview(r)}>Preview as this role</Btn>}</td>
      </tr>)}</tbody>
    </table></div></div>
    {viewAs && <div className="row mt8"><span className="small muted grow">You are previewing the app as {roles.find(r => r.id === viewAs)?.name}.</span><Btn size="sm" onClick={() => { core.setViewAs(undefined); toast('Back to your own role') }}>Stop previewing</Btn></div>}
    <div className="section-title mt24">Permission matrix <span className="faint xs">read-only</span></div>
    <div className="tbl-wrap"><div className="tbl-scroll"><table className="tbl set-matrix">
      <thead><tr><th style={{ minWidth: 200 }}>Permission</th>{roles.map(r => <th key={r.id} className="c" title={r.name} style={r.id === active ? { color: 'var(--text)' } : undefined}>{SHORT[r.id]}</th>)}</tr></thead>
      <tbody>{GROUPS.map(g => [
        <tr key={g.label} className="g"><td colSpan={roles.length + 1}>{g.label}</td></tr>,
        ...g.perms.map(([p, label]) => <tr key={p}><td><div className="small">{label}</div><div className="xs faint mono">{p}</div></td>{roles.map(r => <td key={r.id} className={`c${r.id === active ? ' on' : ''}`}>{r.permissions.includes(p) ? <Icon name="check" size={14} style={{ color: 'var(--ok)' }} aria-label="Allowed" /> : <span className="faint" aria-label="Not allowed">–</span>}</td>)}</tr>),
      ])}</tbody>
    </table></div></div>
  </>
}

// ------------------------------------------------------------ integrations
const NEEDS: Record<string, string[]> = {
  int_stripe: ['A Stripe account in live mode, owned by the organisation', 'A restricted API key stored server-side in a secret manager', 'A webhook endpoint that verifies Stripe signatures before recording any payment', 'Mapping of deposits and balances to experiences and invoices'],
  int_jotform: ['A Jotform API key stored server-side', 'A webhook from the personal-training form to the Command API', 'Field mapping reviewed by the training coordinator', 'Duplicate matching on email before a contact is created'],
  int_gforms: ['Google Workspace authorisation (OAuth) by an organisation admin', 'A watch on the New Members Form and retreat forms', 'Field mapping for each form', 'A decision on which form stays the source of truth'],
  int_gcal: ['A Google account and calendar chosen for each division', 'OAuth consent with the narrowest calendar scope', 'Rules for which direction each calendar syncs', 'Retreat dates synced in their local time zone'],
  int_email: ['An approved email provider account', 'A verified sending domain (SPF, DKIM and DMARC)', 'Unsubscribe and consent handling for marketing email', 'Founder approval before the first live send'],
  int_accounting: ['The organisation\'s chosen accounting platform', 'OAuth authorisation by the finance manager', 'A chart of accounts mapping for each expense category', 'A monthly export review, not automatic posting'],
  int_storage: ['An encrypted storage bucket with access policies per role', 'Retention and deletion rules for participant documents', 'Virus scanning on upload', 'Access logging for restricted files'],
  int_site: ['The Sahra & Soul 2.0 public API deployed with read-only published data', 'A CORS allowlist for sahraandsoul.com', 'Publishing that requires an approved person', 'Form submissions received through a signed server endpoint'],
  int_whatsapp: ['A WhatsApp Business API account approved by Meta', 'Approved message templates', 'Recorded opt-in for each member', 'A person reviewing every outgoing announcement'],
}
export function IntegrationsSection() {
  const list = useDB(d => d.integrations)
  const [open, setOpen] = useState<Integration | null>(null)
  return <>
    <SectionHead title="Integrations" sub="No integration is live in the demonstration. Each card says honestly what state it is in and what it would take to connect." />
    <div className="grid g2" style={{ gap: 12 }}>{list.map(i => <section key={i.id} className="panel" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="panel-h"><span className="set-ic"><Icon name={ICON[i.category] ?? 'link'} /></span><div className="grow"><h3>{i.name}</h3><div className="xs faint">{i.category}</div></div><Status value={i.status} /></div>
      <div className="panel-b col gap8 grow">
        <div className="small">{i.description}</div>
        {(i.replaces ?? COMPLEMENTS[i.id]) && <div className="xs muted"><span className="faint">Replaces or complements:</span> {i.replaces ?? COMPLEMENTS[i.id]}</div>}
        <div className="xs faint">{i.notes}</div>
      </div>
      <div className="panel-f row"><span className="xs faint grow">{STATUS_NOTE[i.status]}</span><Btn size="sm" icon="gear" onClick={() => setOpen(i)}>Configure</Btn></div>
    </section>)}</div>
    {open && <Modal open onClose={() => setOpen(null)} title={`Configure ${open.name}`} sub={<Status value={open.status} />} footer={<Btn variant="primary" onClick={() => setOpen(null)}>Close</Btn>}>
      <div className="col gap12">
        <p className="small">{open.description}</p>
        <div><div className="section-title">What connecting needs</div>
          <ul className="col gap4 small muted" style={{ margin: 0, paddingLeft: 18 }}>{(NEEDS[open.id] ?? ['An account with the provider', 'Credentials stored server-side', 'A reviewed field mapping']).map(n => <li key={n}>{n}</li>)}</ul>
        </div>
        <Callout icon="key">Keys and tokens are stored server-side in a secret manager and never in the browser. This screen does not accept credentials, so nothing can be connected from the demonstration.</Callout>
        {(open.replaces ?? COMPLEMENTS[open.id]) && <KV items={[['Replaces or complements', open.replaces ?? COMPLEMENTS[open.id]]]} />}
      </div>
    </Modal>}
  </>
}
const COMPLEMENTS: Record<string, string> = { int_gforms: 'Google Forms used for the New Members Form and retreat forms', int_gcal: 'Calendars updated by hand', int_email: 'Emails sent one by one from a personal inbox', int_accounting: 'Spreadsheet reconciliation of payouts', int_storage: 'Shared drive folders and email attachments', int_site: 'Manual edits to sahraandsoul.com', int_whatsapp: 'WhatsApp group announcements sent by hand' }
const ICON: Record<string, string> = { Payments: 'wallet', Forms: 'file', Scheduling: 'calendar', Email: 'mail', Finance: 'coins', Files: 'folder', Website: 'globe', Messaging: 'phone' }
const STATUS_NOTE: Record<Integration['status'], string> = { 'not-connected': 'Nothing is exchanged with this service.', demo: 'Simulated locally. No real calls are made.', 'requires-configuration': 'Waiting on decisions and credentials.', 'connection-error': 'Last attempt failed. Check the configuration.' }

// ------------------------------------------------------------ account security
export function SecuritySection() {
  const user = useDB(d => core.currentUser(d))
  const role = useDB(d => core.currentRole(d))
  const seeded = useDB(d => d.settings.demoSeededAt)
  return <>
    <SectionHead title="Account security" sub="The demonstration has no real sign-in. This is what is simulated today and what production requires." />
    <div className="grid g3">
      <Panel title="Sign-in"><KV items={[['Signed in as', <span className="row"><UserAvatar id={user.id} />{user.name}</span>], ['Role', role.name], ['Method', <Badge tone="gold" plain>Demo identity</Badge>]]} /><div className="xs faint mt8">There is no password in the demonstration.</div></Panel>
      <Panel title="Multi-factor authentication"><Badge tone="warn">Not available in the demo</Badge><div className="small muted mt8">Required for every account in production, with an authenticator app or security key.</div></Panel>
      <Panel title="Sessions"><div className="list-row" style={{ padding: 0 }}><Icon name="globe" /><div className="grow"><div className="small strong">This browser</div><div className="xs faint">Demo data seeded {fmtDateTime(seeded)}</div></div><Badge tone="ok" plain>Current</Badge></div><div className="xs faint mt8">Data lives in this browser's local storage only.</div></Panel>
    </div>
    <Panel title="Production requirements" className="mt16">
      <ul className="col gap8 small" style={{ margin: 0, paddingLeft: 18 }}>
        {['Sign-in through a managed identity provider, with multi-factor authentication enforced for all staff', 'Short sessions with automatic sign-out and the ability to revoke sessions remotely', 'Permissions enforced on the server for every read and write, with least privilege by default', 'Restricted participant data (health, passports, IDs, emergency contacts) in a separate encrypted workflow with access logging', 'Secrets for integrations stored in a secret manager, rotated regularly, never sent to the browser', 'An immutable audit log of sign-ins, exports, permission changes and decisions', 'Encrypted backups, tested restores and a documented incident response plan'].map(t => <li key={t}>{t}</li>)}
      </ul>
    </Panel>
  </>
}
