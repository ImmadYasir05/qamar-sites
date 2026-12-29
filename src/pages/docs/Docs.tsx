// In-app documentation viewer. Reads the Markdown files in /docs at build time and renders them safely.
import { useEffect, useMemo, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import { PageHeader, Empty, SearchInput, Btn, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { navigate, href } from '@/lib/router'
import { parse, plain, Markdown, MD_CSS, type Block, type LinkCtx } from './markdown'

const files = import.meta.glob<string>('../../../docs/*.md', { query: '?raw', import: 'default', eager: true })
const ORDER = ['readme', 'demo-guide', 'architecture', 'api', 'simulated', 'security', 'deployment']
const EXPECTED = ['README.md', 'DEMO-GUIDE.md', 'ARCHITECTURE.md', 'API.md', 'SIMULATED.md', 'SECURITY.md', 'DEPLOYMENT.md']

interface Doc { slug: string; file: string; md: string; title: string; blocks: Block[]; words: number }
const DOCS: Doc[] = Object.entries(files ?? {}).map(([path, md]) => {
  const file = path.split('/').pop() ?? path
  const slug = file.replace(/\.md$/i, '').toLowerCase()
  const text = typeof md === 'string' ? md : ''
  const blocks = parse(text)
  const h = blocks.find((b): b is Extract<Block, { t: 'h' }> => b.t === 'h')
  return { slug, file, md: text, title: h ? plain(h.text) : file.replace(/\.md$/i, ''), blocks, words: text.split(/\s+/).filter(Boolean).length }
}).sort((a, b) => { const ia = ORDER.indexOf(a.slug), ib = ORDER.indexOf(b.slug); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.slug.localeCompare(b.slug) })

const CSS = `
.doc-wrap { display: grid; grid-template-columns: 220px minmax(0, 1fr) 200px; gap: 28px; align-items: start }
.doc-nav, .doc-toc { position: sticky; top: calc(var(--top) + 16px); max-height: calc(100vh - var(--top) - 32px); overflow-y: auto }
.doc-nav a { display: flex; flex-direction: column; padding: 7px 10px; border-radius: 6px; color: var(--text-2); font-size: 13px; transition: background var(--t), color var(--t) }
.doc-nav a:hover { background: var(--surface-2); color: var(--text) }
.doc-nav a[aria-current='page'] { background: var(--surface-2); color: var(--text); font-weight: 550 }
.doc-nav a .f { font-size: 10.5px; color: var(--text-3); font-family: var(--mono); font-weight: 400 }
.doc-toc .gl, .doc-nav .gl { font-size: 10.5px; font-weight: 600; letter-spacing: .08em; text-transform: uppercase; color: var(--text-3); padding: 0 10px 6px }
.doc-toc a { display: block; padding: 3px 10px; font-size: 12px; color: var(--text-3); border-left: 2px solid var(--line); line-height: 1.4; transition: color var(--t), border-color var(--t) }
.doc-toc a:hover { color: var(--text) } .doc-toc a.l3 { padding-left: 20px } .doc-toc a.on { color: var(--text); border-left-color: var(--rust) }
.doc-body { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); padding: 28px 32px 36px; min-width: 0 }
.doc-hit { display: block; padding: 8px 10px; border-radius: 6px } .doc-hit:hover { background: var(--surface-2) }
.doc-hit mark { background: var(--gold-soft); color: inherit; border-radius: 2px; padding: 0 1px }
.doc-m { display: none }
@media (max-width: 1200px) { .doc-wrap { grid-template-columns: 200px minmax(0, 1fr) } .doc-toc { display: none } }
@media (max-width: 860px) { .doc-wrap { grid-template-columns: minmax(0, 1fr) } .doc-nav { display: none } .doc-m { display: block; margin-bottom: 12px } .doc-body { padding: 18px 16px 24px } }
`

function scrollTo(id: string) {
  const el = document.getElementById(`doc-${id}`)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function Docs({ params }: PageProps) {
  const want = (params[0] ?? '').toLowerCase()
  const doc = DOCS.find(d => d.slug === want) ?? DOCS.find(d => d.slug === 'readme') ?? DOCS[0]
  const [q, setQ] = useState('')
  const [active, setActive] = useState('')
  const toc = useMemo(() => doc ? doc.blocks.filter((b): b is Extract<Block, { t: 'h' }> => b.t === 'h' && (b.level === 2 || b.level === 3)) : [], [doc])
  const ctx: LinkCtx = useMemo(() => ({ docSlugs: new Set(DOCS.map(d => d.slug)), onAnchor: scrollTo }), [])

  useEffect(() => { window.scrollTo?.({ top: 0 }); document.querySelector('.content')?.scrollTo?.({ top: 0 }); setActive('') }, [doc?.slug])
  useEffect(() => {
    if (!toc.length || typeof IntersectionObserver === 'undefined') return
    const els = toc.map(t => document.getElementById(`doc-${t.id}`)).filter((x): x is HTMLElement => !!x)
    const io = new IntersectionObserver(entries => { const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (vis) setActive(vis.target.id.replace(/^doc-/, '')) }, { rootMargin: '-60px 0px -70% 0px' })
    els.forEach(e => io.observe(e))
    return () => io.disconnect()
  }, [toc])

  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(); if (s.length < 2) return []
    return DOCS.flatMap(d => { const idx = d.md.toLowerCase().indexOf(s); if (idx < 0 && !d.title.toLowerCase().includes(s)) return []; const count = d.md.toLowerCase().split(s).length - 1; const at = Math.max(0, idx); const snippet = idx >= 0 ? d.md.slice(Math.max(0, at - 50), at + s.length + 70).replace(/[#*`>|_[\]]/g, '').replace(/\s+/g, ' ') : ''; return [{ d, count, snippet }] })
  }, [q])

  if (!DOCS.length) return <>
    <PageHeader title="Documentation" crumbs={[{ label: 'Documentation' }]} sub="Architecture, security, the public API and what is simulated." />
    <div className="panel"><Empty icon="book" title="Documentation is being written" body={<>The viewer reads Markdown files from the project's <code>docs</code> folder: {EXPECTED.join(', ')}. They appear here as soon as they are added.</>} /></div>
  </>

  const copyLink = () => { navigator.clipboard?.writeText(location.href.split('#')[0] + href(`/docs/${doc.slug}`)); toast('Link copied') }
  const highlight = (text: string) => { const s = q.trim(); if (!s) return text; const i = text.toLowerCase().indexOf(s.toLowerCase()); if (i < 0) return text; return <>{text.slice(0, i)}<mark>{text.slice(i, i + s.length)}</mark>{text.slice(i + s.length)}</> }

  return <>
    <style>{CSS}{MD_CSS}</style>
    <PageHeader title="Documentation" crumbs={[{ label: 'Documentation', to: '/docs' }, { label: doc.title }]} sub="How Sahra Command is built, secured and deployed, and what the demonstration simulates."
      actions={<><Btn size="sm" icon="link" onClick={copyLink}>Copy link</Btn><Btn size="sm" icon="download" onClick={() => { const url = URL.createObjectURL(new Blob([doc.md], { type: 'text/markdown' })); const a = document.createElement('a'); a.href = url; a.download = doc.file; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }}>Download .md</Btn></>} />
    <div className="doc-m">
      <select className="select" value={doc.slug} onChange={e => navigate(`/docs/${e.target.value}`)} aria-label="Document">{DOCS.map(d => <option key={d.slug} value={d.slug}>{d.title}</option>)}</select>
    </div>
    <div className="doc-wrap">
      <nav className="doc-nav" aria-label="Documents">
        <SearchInput value={q} onChange={setQ} placeholder="Search docs" />
        <div style={{ height: 10 }} />
        {q.trim().length >= 2 ? <>
          <div className="gl">{hits.length ? `${hits.length} document${hits.length === 1 ? '' : 's'}` : 'No matches'}</div>
          {hits.map(h => <a key={h.d.slug} href={href(`/docs/${h.d.slug}`)} className="doc-hit"><div className="small strong">{h.d.title} <span className="faint xs">{h.count}</span></div>{h.snippet && <div className="xs faint">…{highlight(h.snippet)}…</div>}</a>)}
        </> : <>
          <div className="gl">Documents</div>
          {DOCS.map(d => <a key={d.slug} href={href(`/docs/${d.slug}`)} aria-current={d.slug === doc.slug ? 'page' : undefined}><span>{d.title}</span><span className="f">{d.file}</span></a>)}
        </>}
        {want && !DOCS.some(d => d.slug === want) && <div className="xs faint" style={{ padding: '10px' }}>“{want}” was not found, so the first document is shown.</div>}
      </nav>
      <article className="doc-body">
        <div className="row xs faint mb16"><Icon name="file" size={13} /><span className="mono">docs/{doc.file}</span><span className="end">{Math.max(1, Math.round(doc.words / 220))} min read</span></div>
        <div className="md"><Markdown blocks={doc.blocks} ctx={ctx} /></div>
        <DocPager slug={doc.slug} />
      </article>
      <aside className="doc-toc" aria-label="On this page">
        {toc.length > 0 && <><div className="gl">On this page</div>{toc.map(t => <a key={t.id} href={`#doc-${t.id}`} className={`${t.level === 3 ? 'l3' : ''}${active === t.id ? ' on' : ''}`} onClick={e => { e.preventDefault(); setActive(t.id); scrollTo(t.id) }}>{plain(t.text)}</a>)}</>}
      </aside>
    </div>
  </>
}

function DocPager({ slug }: { slug: string }) {
  const i = DOCS.findIndex(d => d.slug === slug)
  const prev = DOCS[i - 1], next = DOCS[i + 1]
  if (!prev && !next) return null
  return <div className="row mt24" style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
    {prev && <a href={href(`/docs/${prev.slug}`)} className="small"><span className="faint xs" style={{ display: 'block' }}>Previous</span><span className="row gap4"><Icon name="chevronLeft" size={13} />{prev.title}</span></a>}
    {next && <a href={href(`/docs/${next.slug}`)} className="small end" style={{ textAlign: 'right' }}><span className="faint xs" style={{ display: 'block' }}>Next</span><span className="row gap4">{next.title}<Icon name="chevron" size={13} /></span></a>}
  </div>
}
