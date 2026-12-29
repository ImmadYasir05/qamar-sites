// A small, safe Markdown renderer. It parses to a block tree and renders React elements only, so every piece of
// text is escaped by React. No HTML from the source is ever interpreted and no innerHTML is used.
import type { ReactNode } from 'react'
import { href } from '@/lib/router'

export type Align = 'left' | 'right' | 'center' | undefined
export type Block =
  | { t: 'h'; level: number; text: string; id: string }
  | { t: 'p'; text: string }
  | { t: 'code'; lang: string; text: string }
  | { t: 'list'; ordered: boolean; start: number; items: { text: string; task?: boolean; checked?: boolean; children: Block[] }[] }
  | { t: 'quote'; blocks: Block[] }
  | { t: 'table'; head: string[]; align: Align[]; rows: string[][] }
  | { t: 'hr' }

const LIST = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/
const FENCE = /^(\s*)(`{3,}|~{3,})\s*([\w+-]*)/
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/
const TABLE_SEP = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/
const indentOf = (s: string) => s.replace(/\t/g, '    ').match(/^ */)![0].length

/** Plain text of inline markdown, for ids and the table of contents. */
export function plain(s: string) {
  return s.replace(/`([^`]*)`/g, '$1').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(\*\*|__)(.*?)\1/g, '$2').replace(/(\*|_)(.*?)\1/g, '$2').replace(/\\(.)/g, '$1').trim()
}
export function slug(s: string) { return plain(s).toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'section' }

function isBlockStart(line: string) { return HEADING.test(line) || FENCE.test(line) || /^\s*>/.test(line) || HR.test(line) || LIST.test(line) }
function splitRow(line: string) {
  let s = line.trim()
  if (s.startsWith('|')) s = s.slice(1)
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1)
  const cells: string[] = []; let cur = ''; let inCode = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (c === '\\' && s[i + 1] === '|') { cur += '|'; i++; continue }
    if (c === '`') inCode = !inCode
    if (c === '|' && !inCode) { cells.push(cur.trim()); cur = ''; continue }
    cur += c
  }
  cells.push(cur.trim())
  return cells
}

export function parse(md: string): Block[] {
  const ids = new Map<string, number>()
  const uniq = (base: string) => { const n = ids.get(base) ?? 0; ids.set(base, n + 1); return n ? `${base}-${n}` : base }
  return parseLines(md.replace(/\r\n?/g, '\n').split('\n'), uniq)
}

function parseLines(lines: string[], uniq: (s: string) => string): Block[] {
  const out: Block[] = []
  let i = 0
  const n = lines.length
  while (i < n) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    const fence = FENCE.exec(line)
    if (fence) {
      const marker = fence[2]; const body: string[] = []; i++
      while (i < n && !lines[i].trim().startsWith(marker)) { body.push(lines[i]); i++ }
      i++
      out.push({ t: 'code', lang: fence[3] ?? '', text: body.join('\n') }); continue
    }
    const h = HEADING.exec(line)
    if (h) { out.push({ t: 'h', level: h[1].length, text: h[2], id: uniq(slug(h[2])) }); i++; continue }
    if (HR.test(line)) { out.push({ t: 'hr' }); i++; continue }
    if (/^\s*>/.test(line)) {
      const body: string[] = []
      while (i < n && lines[i].trim() && (/^\s*>/.test(lines[i]) || !isBlockStart(lines[i]))) { body.push(lines[i].replace(/^\s*> ?/, '')); i++ }
      out.push({ t: 'quote', blocks: parseLines(body, uniq) }); continue
    }
    if (line.includes('|') && i + 1 < n && TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const head = splitRow(line)
      const align: Align[] = splitRow(lines[i + 1]).map(c => c.startsWith(':') && c.endsWith(':') ? 'center' : c.endsWith(':') ? 'right' : c.startsWith(':') ? 'left' : undefined)
      i += 2
      const rows: string[][] = []
      while (i < n && lines[i].trim() && lines[i].includes('|')) { const r = splitRow(lines[i]); rows.push(head.map((_, k) => r[k] ?? '')); i++ }
      out.push({ t: 'table', head, align, rows }); continue
    }
    const lm = LIST.exec(line)
    if (lm) { const r = parseList(lines, i, uniq); out.push(r.block); i = r.next; continue }
    const para: string[] = [line.trim()]; i++
    while (i < n && lines[i].trim() && !isBlockStart(lines[i]) && !(lines[i].includes('|') && i + 1 < n && TABLE_SEP.test(lines[i + 1]))) { para.push(lines[i].trim()); i++ }
    out.push({ t: 'p', text: para.join(' ') })
  }
  return out
}

function parseList(lines: string[], start: number, uniq: (s: string) => string): { block: Block; next: number } {
  const first = LIST.exec(lines[start])!
  const base = indentOf(first[1])
  const ordered = /\d/.test(first[2])
  const items: { text: string; sub: string[] }[] = []
  let i = start
  const n = lines.length
  while (i < n) {
    const line = lines[i]
    const m = LIST.exec(line)
    if (m && indentOf(m[1]) === base && /\d/.test(m[2]) === ordered) { items.push({ text: m[3], sub: [] }); i++; continue }
    if (!line.trim()) {
      let j = i + 1; while (j < n && !lines[j].trim()) j++
      const nm = j < n ? LIST.exec(lines[j]) : null
      if (j < n && (indentOf(lines[j]) > base || (nm && indentOf(nm[1]) === base && /\d/.test(nm[2]) === ordered))) { if (indentOf(lines[j]) > base) items.at(-1)?.sub.push(''); i = j; continue }
      break
    }
    if (indentOf(line) > base && items.length) { items.at(-1)!.sub.push(line); i++; continue }
    if (items.length && !isBlockStart(line)) { const it = items.at(-1)!; if (it.sub.length) it.sub.push(line); else it.text += ' ' + line.trim(); i++; continue }
    break
  }
  const block: Block = {
    t: 'list', ordered, start: ordered ? parseInt(first[2], 10) || 1 : 1,
    items: items.map(it => {
      const task = /^\[( |x|X)\]\s+/.exec(it.text)
      const min = Math.min(...it.sub.filter(s => s.trim()).map(indentOf), 99)
      return { text: task ? it.text.slice(task[0].length) : it.text, task: !!task, checked: task ? task[1] !== ' ' : undefined, children: it.sub.length ? parseLines(it.sub.map(s => s.replace(/\t/g, '    ').slice(Math.min(min, indentOf(s)))), uniq) : [] }
    }),
  }
  return { block, next: i }
}

// ------------------------------------------------------------ inline
export interface LinkCtx { docSlugs: Set<string>; onAnchor: (id: string) => void }
function resolveLink(url: string, ctx: LinkCtx): { kind: 'external' | 'route' | 'anchor' | 'none'; to: string } {
  const u = url.trim()
  if (/^(https?:|mailto:)/i.test(u)) return { kind: 'external', to: u }
  if (u.startsWith('#')) return { kind: 'anchor', to: slug(decodeURIComponent(u.slice(1))) }
  const md = /^(?:\.{0,2}\/)*(?:docs\/)?([\w.-]+)\.md(#.*)?$/i.exec(u)
  if (md) return { kind: 'route', to: `/docs/${md[1].toLowerCase()}` }
  if (/^\/[\w\-/?=&.%]*$/.test(u)) return { kind: 'route', to: u }
  return { kind: 'none', to: '' }
}

export function inline(src: string, ctx: LinkCtx, key = 'i'): ReactNode[] {
  const out: ReactNode[] = []
  let buf = ''
  let k = 0
  const flush = () => { if (buf) { out.push(buf); buf = '' } }
  let i = 0
  while (i < src.length) {
    const c = src[i]
    const rest = src.slice(i)
    if (c === '\\' && i + 1 < src.length && /[\\`*_{}[\]()#+\-.!|<>~]/.test(src[i + 1])) { buf += src[i + 1]; i += 2; continue }
    if (c === '`') {
      const ticks = /^`+/.exec(rest)![0]
      const end = src.indexOf(ticks, i + ticks.length)
      if (end > 0) { flush(); out.push(<code key={`${key}${k++}`}>{src.slice(i + ticks.length, end).trim()}</code>); i = end + ticks.length; continue }
    }
    if (c === '!' && src[i + 1] === '[') {
      const m = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(rest)
      if (m) { flush(); out.push(<span key={`${key}${k++}`} className="md-img" title="Images are not loaded in the in-app viewer">[Image: {m[1] || 'untitled'}]</span>); i += m[0].length; continue }
    }
    if (c === '[') {
      const m = /^\[((?:[^\]\\]|\\.)+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/.exec(rest)
      if (m) {
        flush()
        const label = inline(m[1], ctx, `${key}${k}l`)
        const r = resolveLink(m[2], ctx)
        const kk = `${key}${k++}`
        if (r.kind === 'external') out.push(<a key={kk} href={r.to} target="_blank" rel="noopener noreferrer" className="md-a">{label}</a>)
        else if (r.kind === 'route') out.push(<a key={kk} href={href(r.to)} className="md-a">{label}</a>)
        else if (r.kind === 'anchor') out.push(<a key={kk} href={`#doc-${r.to}`} onClick={e => { e.preventDefault(); ctx.onAnchor(r.to) }} className="md-a">{label}</a>)
        else out.push(<span key={kk}>{label}</span>)
        i += m[0].length; continue
      }
    }
    if (c === '<') {
      const m = /^<((?:https?:\/\/|mailto:)[^>\s]+)>/i.exec(rest)
      if (m) { flush(); out.push(<a key={`${key}${k++}`} href={m[1]} target="_blank" rel="noopener noreferrer" className="md-a">{m[1].replace(/^mailto:/i, '')}</a>); i += m[0].length; continue }
    }
    if ((c === '*' || c === '_') && src[i + 1] === c) {
      const end = src.indexOf(c + c, i + 2)
      if (end > i + 2) { flush(); out.push(<strong key={`${key}${k++}`}>{inline(src.slice(i + 2, end), ctx, `${key}${k}b`)}</strong>); i = end + 2; continue }
    }
    if (c === '~' && src[i + 1] === '~') {
      const end = src.indexOf('~~', i + 2)
      if (end > i + 2) { flush(); out.push(<del key={`${key}${k++}`}>{inline(src.slice(i + 2, end), ctx, `${key}${k}s`)}</del>); i = end + 2; continue }
    }
    if ((c === '*' || c === '_') && src[i + 1] && src[i + 1] !== ' ' && (c === '*' || !/\w/.test(src[i - 1] ?? ''))) {
      let end = i + 1
      while (end < src.length) { end = src.indexOf(c, end); if (end < 0) break; if (src[end - 1] !== ' ' && src[end + 1] !== c && (c === '*' || !/\w/.test(src[end + 1] ?? ''))) break; end++ }
      if (end > i + 1) { flush(); out.push(<em key={`${key}${k++}`}>{inline(src.slice(i + 1, end), ctx, `${key}${k}e`)}</em>); i = end + 1; continue }
    }
    buf += c; i++
  }
  flush()
  return out
}

// ------------------------------------------------------------ render
export function Markdown({ blocks, ctx }: { blocks: Block[]; ctx: LinkCtx }) {
  return <>{blocks.map((b, i) => <BlockView key={i} b={b} ctx={ctx} k={String(i)} />)}</>
}
function BlockView({ b, ctx, k }: { b: Block; ctx: LinkCtx; k: string }): ReactNode {
  switch (b.t) {
    case 'h': {
      const Tag = (`h${Math.min(6, b.level)}`) as 'h1'
      return <Tag id={`doc-${b.id}`} className={`md-h md-h${b.level}`}>{inline(b.text, ctx, k)}{b.level > 1 && <a href={`#doc-${b.id}`} className="md-anchor" aria-label="Link to this section" onClick={e => { e.preventDefault(); ctx.onAnchor(b.id) }}>#</a>}</Tag>
    }
    case 'p': return <p className="md-p">{inline(b.text, ctx, k)}</p>
    case 'code': return <div className="md-code">{b.lang && <span className="md-lang">{b.lang}</span>}<pre><code>{b.text}</code></pre></div>
    case 'hr': return <hr />
    case 'quote': return <blockquote className="md-quote"><Markdown blocks={b.blocks} ctx={ctx} /></blockquote>
    case 'table': return <div className="md-table"><table>
      <thead><tr>{b.head.map((h, i) => <th key={i} style={{ textAlign: b.align[i] }}>{inline(h, ctx, `${k}h${i}`)}</th>)}</tr></thead>
      <tbody>{b.rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci} style={{ textAlign: b.align[ci] }}>{inline(c, ctx, `${k}r${ri}c${ci}`)}</td>)}</tr>)}</tbody>
    </table></div>
    case 'list': {
      const items = b.items.map((it, i) => <li key={i} className={it.task ? 'md-task' : undefined}>
        {it.task && <input type="checkbox" checked={!!it.checked} readOnly disabled aria-label={it.checked ? 'Done' : 'Not done'} />}
        <span>{inline(it.text, ctx, `${k}l${i}`)}</span>
        {it.children.length > 0 && <Markdown blocks={it.children} ctx={ctx} />}
      </li>)
      return b.ordered ? <ol className="md-list" start={b.start}>{items}</ol> : <ul className="md-list">{items}</ul>
    }
  }
}

export const MD_CSS = `
.md { font-size: 14px; line-height: 1.7; color: var(--text); max-width: 760px }
.md > :first-child { margin-top: 0 }
.md-h { position: relative; scroll-margin-top: calc(var(--top) + 16px); letter-spacing: -.01em; line-height: 1.3 }
.md-h1 { font-size: 22px; margin: 0 0 14px; font-weight: 600 }
.md-h2 { font-size: 17px; margin: 30px 0 10px; padding-top: 18px; border-top: 1px solid var(--line) }
.md-h3 { font-size: 14.5px; margin: 22px 0 8px }
.md-h4, .md-h5, .md-h6 { font-size: 13.5px; margin: 18px 0 6px; color: var(--text-2) }
.md-anchor { margin-left: 8px; color: var(--text-3); opacity: 0; font-weight: 400; transition: opacity var(--t) }
.md-h:hover .md-anchor { opacity: 1 }
.md-p { margin: 0 0 12px }
.md-a { color: var(--rust); text-decoration: underline; text-decoration-color: color-mix(in srgb, var(--rust) 35%, transparent); text-underline-offset: 2px }
.md-a:hover { text-decoration-color: currentColor }
.md-list { margin: 0 0 12px; padding-left: 22px } .md-list li { margin: 3px 0 } .md-list li > .md-list { margin: 4px 0 4px }
.md-list li > .md-p { margin: 4px 0 }
.md-task { list-style: none; margin-left: -20px !important } .md-task input { margin-right: 8px; accent-color: var(--olive); vertical-align: -2px }
.md-quote { margin: 0 0 14px; padding: 8px 14px; border-left: 3px solid var(--gold); background: var(--surface-2); border-radius: 0 8px 8px 0; color: var(--text-2) }
.md-quote .md-p:last-child { margin-bottom: 0 }
.md-code { position: relative; margin: 0 0 14px } .md-code pre { margin: 0 } .md-code code { background: none; padding: 0; font-size: 12px }
.md-lang { position: absolute; top: 6px; right: 10px; font-size: 10.5px; color: var(--text-3); font-family: var(--mono) }
.md-table { overflow-x: auto; margin: 0 0 14px; border: 1px solid var(--line); border-radius: 8px }
.md-table table { width: 100%; border-collapse: collapse; font-size: 13px }
.md-table th { text-align: left; font-weight: 600; font-size: 12px; color: var(--text-2); background: var(--surface-2); padding: 8px 12px; border-bottom: 1px solid var(--line) }
.md-table td { padding: 8px 12px; border-bottom: 1px solid var(--line); vertical-align: top } .md-table tr:last-child td { border-bottom: 0 }
.md-img { display: inline-block; padding: 2px 8px; border: 1px dashed var(--line-2); border-radius: 6px; font-size: 12px; color: var(--text-3) }
`
