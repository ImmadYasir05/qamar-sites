import type { PageProps } from '@/shell/routes'
import { PageHeader, Tabs, Btn } from '@/ui/kit'
import { useDB } from '@/data/db'
import { MK_TABS, MK_CSS, goTab, type MkTab } from './shared'
import MkOverview from './Overview'
import Campaigns from './Campaigns'
import EmailTab from './Email'
import Segments from './Segments'
import Social from './Social'
import Assets from './Assets'
import Utm from './Utm'

export default function Marketing({ query }: PageProps) {
  const raw = query.get('tab') as MkTab | null
  const tab: MkTab = raw && MK_TABS.some(t => t.id === raw) ? raw : query.get('campaign') ? 'campaigns' : 'overview'
  const counts = useDB(d => ({ campaigns: d.campaigns.length, email: d.emailCampaigns.length, segments: d.segments.length, social: d.socialPosts.length }))
  const sub: Record<MkTab, string> = {
    overview: 'Campaigns, email, social and lead sources across every division.',
    campaigns: 'Plan a campaign around an experience, with milestones, email, social and assets in one place.',
    email: 'Draft, preview and approve email. Nothing is sent from the demonstration.',
    segments: 'Audiences built from rules. Marketing email only counts people who consented.',
    social: 'Plan and track posts. Publishing to Instagram needs an approved integration.',
    assets: 'Creative files for campaigns, events and the brand.',
    utm: 'Tracked links for campaigns, so website visits can be attributed.',
  }
  return <>
    <style>{MK_CSS}</style>
    <PageHeader title="Marketing" crumbs={[{ label: 'Business' }, { label: 'Marketing' }]} sub={sub[tab]}
      actions={<>
        <Btn size="sm" icon="mail" onClick={() => goTab('email', { new: '1' })} perm="marketing.write">New email</Btn>
        <Btn size="sm" variant="primary" icon="plus" onClick={() => goTab('campaigns', { new: '1' })} perm="marketing.write">New campaign</Btn>
      </>} />
    <Tabs tabs={MK_TABS.map(t => ({ ...t, count: t.id in counts ? counts[t.id as keyof typeof counts] : undefined }))} value={tab} onChange={t => goTab(t)} />
    <div className="mt16">
      {tab === 'overview' && <MkOverview />}
      {tab === 'campaigns' && <Campaigns query={query} />}
      {tab === 'email' && <EmailTab query={query} />}
      {tab === 'segments' && <Segments query={query} />}
      {tab === 'social' && <Social query={query} />}
      {tab === 'assets' && <Assets query={query} />}
      {tab === 'utm' && <Utm query={query} />}
    </div>
  </>
}
