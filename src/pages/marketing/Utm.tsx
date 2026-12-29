import { useEffect, useState } from 'react'
import { useDB } from '@/data/db'
import { workspace } from '@/services'
import { Btn, Panel, Field, Callout, toast } from '@/ui/kit'
import { slugify } from '@/lib/format'
import { setQuery } from '@/lib/router'

const SOURCES = ['instagram', 'newsletter', 'whatsapp', 'email', 'facebook', 'partner', 'flyer']
const MEDIUMS = ['social', 'email', 'messaging', 'referral', 'print', 'bio-link']

export default function Utm({ query }: { query: URLSearchParams }) {
  const campaigns = useDB(d => d.campaigns.map(c => ({ c, exp: d.experiences.find(e => e.id === c.experienceId) })))
  const fromId = query.get('campaign') ?? ''
  const [f, setF] = useState({ base: 'https://www.sahraandsoul.com/retreats', source: 'instagram', medium: 'social', campaign: '', content: '' })
  useEffect(() => {
    const r = campaigns.find(x => x.c.id === fromId)
    if (r) setF({ base: r.exp ? `https://www.sahraandsoul.com/retreats#${r.exp.slug}` : 'https://www.sahraandsoul.com', source: r.c.utm.source, medium: r.c.utm.medium, campaign: r.c.utm.campaign, content: '' })
  }, [fromId]) // eslint-disable-line react-hooks/exhaustive-deps
  const clean = (s: string) => slugify(s).slice(0, 60)
  const baseOk = /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(f.base)
  const ok = baseOk && f.source && f.medium && f.campaign
  // A fragment must come after the query string.
  const [path, hash] = f.base.split('#')
  const url = ok ? workspace.utmUrl(path, { source: clean(f.source), medium: clean(f.medium), campaign: clean(f.campaign), content: f.content ? clean(f.content) : undefined }) + (hash ? `#${hash}` : '') : ''
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast('Link copied') } catch { toast('Copy is blocked in this browser. Select the link and copy it.', { tone: 'bad' }) } }
  return <div className="grid g2" style={{ alignItems: 'start' }}>
    <Panel title="Build a tracked link" actions={<select className="select sm" style={{ width: 230 }} value={fromId} onChange={e => setQuery({ campaign: e.target.value || undefined })} aria-label="Prefill from campaign"><option value="">Prefill from a campaign</option>{campaigns.map(({ c }) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}>
      <div className="form-grid">
        <Field label="Page URL" className="full" error={f.base && !baseOk ? 'Enter a full address starting with https://' : undefined}><input className="input" value={f.base} onChange={e => setF({ ...f, base: e.target.value })} /></Field>
        <Field label="Source" hint="Where the click comes from"><input className="input" list="utm-sources" value={f.source} onChange={e => setF({ ...f, source: e.target.value })} /></Field>
        <Field label="Medium" hint="The type of channel"><input className="input" list="utm-mediums" value={f.medium} onChange={e => setF({ ...f, medium: e.target.value })} /></Field>
        <Field label="Campaign" hint="Lowercase, hyphenated" error={!f.campaign ? 'Required' : undefined}><input className="input" value={f.campaign} onChange={e => setF({ ...f, campaign: e.target.value })} placeholder="bd-retreat-2027" /></Field>
        <Field label="Content (optional)" hint="Tells two links in one post apart"><input className="input" value={f.content} onChange={e => setF({ ...f, content: e.target.value })} placeholder="story-swipe-up" /></Field>
      </div>
      <datalist id="utm-sources">{SOURCES.map(s => <option key={s} value={s} />)}</datalist>
      <datalist id="utm-mediums">{MEDIUMS.map(s => <option key={s} value={s} />)}</datalist>
    </Panel>
    <div className="col gap16">
      <Panel title="Your link" actions={<Btn size="sm" variant="primary" icon="copy" disabled={!url} onClick={copy}>Copy</Btn>}>
        {url ? <div className="mk-url" aria-live="polite">{url}</div> : <div className="faint small">Fill in a page, source, medium and campaign.</div>}
        {url && <div className="xs faint mt8">Values are lowercased and hyphenated so reports group cleanly.</div>}
      </Panel>
      <Callout tone="info">Visits from tracked links are reported once the website analytics integration is connected. Command does not show visit numbers until then.</Callout>
    </div>
  </div>
}
