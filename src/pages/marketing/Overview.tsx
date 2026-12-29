import { useDB } from '@/data/db'
import { Panel, Stat, Status, Callout, Empty, DivDot, Badge } from '@/ui/kit'
import { HBars } from '@/ui/charts'
import { useScope, inScope } from '@/shell/division'
import { fmtDate, dateInTz, relDay, today, addDays, plural } from '@/lib/format'
import { goTab, SOURCES, POST_STATUSES } from './shared'
import type { CampaignStatus, EmailCampaign, DivisionId } from '@/data/types'

const CAMPAIGN_STATUSES: CampaignStatus[] = ['planning', 'draft', 'scheduled', 'active', 'completed']
const EMAIL_STATUSES: EmailCampaign['status'][] = ['draft', 'ready-for-review', 'approved', 'scheduled-demo']

export default function MkOverview() {
  const { scope } = useScope()
  const data = useDB(d => {
    const campaigns = d.campaigns.filter(c => inScope(scope, c.division))
    const divOfEmail = (e: EmailCampaign): DivisionId | undefined => d.campaigns.find(c => c.id === e.campaignId)?.division
    const emails = d.emailCampaigns.filter(e => scope === 'all' || divOfEmail(e) === scope)
    const posts = d.socialPosts.filter(p => inScope(scope, p.division))
    const contacts = d.contacts.filter(c => c.status === 'active' && (scope === 'all' || c.divisions.includes(scope)))
    const horizon = addDays(today(), 45)
    const upcoming = [
      ...campaigns.flatMap(c => c.milestones.filter(m => !m.done && m.date <= horizon).map(m => ({ key: c.id + m.id, date: m.date, label: m.label, sub: c.name, kind: 'Milestone', division: c.division, overdue: m.date < today(), go: () => goTab('campaigns', { campaign: c.id }) }))),
      ...posts.filter(p => p.scheduledFor && ['approved', 'scheduled'].includes(p.status) && dateInTz(p.scheduledFor) >= today() && dateInTz(p.scheduledFor) <= horizon).map(p => ({ key: p.id, date: dateInTz(p.scheduledFor!), label: p.caption, sub: `${p.account} · ${p.format}`, kind: 'Social post', division: p.division, overdue: false, go: () => goTab('social', { post: p.id }) })),
      ...emails.filter(e => e.status === 'scheduled-demo' && e.scheduledFor).map(e => ({ key: e.id, date: dateInTz(e.scheduledFor!), label: e.name, sub: 'Scheduled (demo) · not sent', kind: 'Email', division: divOfEmail(e) ?? 'soul' as DivisionId, overdue: false, go: () => goTab('email', { id: e.id }) })),
    ].sort((a, b) => a.date.localeCompare(b.date))
    const bySource = SOURCES.map(s => ({ label: s.label, value: contacts.filter(c => c.source === s.id).length })).filter(r => r.value > 0).sort((a, b) => b.value - a.value)
    const consented = contacts.filter(c => c.consent.marketingEmail && !c.consent.unsubscribed).length
    return { campaigns, emails, posts, contacts, upcoming, bySource, consented }
  }, [scope])

  const count = <T extends string>(list: { status: T }[], s: T) => list.filter(x => x.status === s).length
  return <div className="col gap16">
    <Callout tone="info">Engagement and conversion figures (opens, clicks, reach) need a connected email or social provider. Command does not estimate them. Post reach typed in by staff appears on the post itself.</Callout>
    <div className="stats">
      <Stat label="Active campaigns" value={count(data.campaigns, 'active')} hint={`${data.campaigns.length} in total`} onClick={() => goTab('campaigns')} />
      <Stat label="Emails awaiting approval" value={count(data.emails, 'ready-for-review')} hint={`${count(data.emails, 'draft')} drafts`} onClick={() => goTab('email')} />
      <Stat label="Posts planned" value={data.posts.filter(p => p.status !== 'published').length} hint={`${count(data.posts, 'published')} published`} onClick={() => goTab('social')} />
      <Stat label="Contacts with email consent" value={data.consented} hint={`of ${plural(data.contacts.length, 'active contact')}`} onClick={() => goTab('segments')} />
    </div>
    <div className="grid g-main-l">
      <Panel title="Coming up" sub="Next 45 days: campaign milestones, scheduled posts and scheduled emails" tight>
        {data.upcoming.length ? <div className="divide">{data.upcoming.slice(0, 12).map(u => <button key={u.key} className="list-row" onClick={u.go}>
          <span className="tnum small" style={{ width: 76, flex: 'none', color: u.overdue ? 'var(--bad)' : undefined }}>{u.overdue ? 'Overdue' : relDay(u.date)}<span className="faint xs" style={{ display: 'block' }}>{fmtDate(u.date)}</span></span>
          <DivDot id={u.division} />
          <span className="grow"><span className="ellipsis" style={{ display: 'block' }}>{u.label}</span><span className="xs faint ellipsis" style={{ display: 'block' }}>{u.sub}</span></span>
          <Badge plain>{u.kind}</Badge>
        </button>)}</div> : <Empty icon="calendar" title="Nothing scheduled in the next 45 days" />}
      </Panel>
      <div className="col gap16">
        <Panel title="Campaigns by status">
          <HBars rows={CAMPAIGN_STATUSES.map(s => ({ label: <Status value={s} />, value: count(data.campaigns, s), onClick: () => goTab('campaigns', { status: s }) }))} />
        </Panel>
        <Panel title="Emails by status">
          <HBars rows={EMAIL_STATUSES.map(s => ({ label: <Status value={s} />, value: count(data.emails, s), onClick: () => goTab('email') }))} />
        </Panel>
      </div>
    </div>
    <div className="grid g2">
      <Panel title="Social posts by status" sub="Planning records. Nothing is posted from Command.">
        <HBars rows={POST_STATUSES.map(s => ({ label: <Status value={s} />, value: count(data.posts, s), onClick: () => goTab('social', { view: 'board' }) }))} />
      </Panel>
      <Panel title="Where contacts come from" sub="Lead source recorded on each contact (fictional data)">
        {data.bySource.length ? <HBars rows={data.bySource.map(r => ({ ...r, color: 'var(--rust)' }))} /> : <Empty title="No contacts in this division" />}
      </Panel>
    </div>
  </div>
}
