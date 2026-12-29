import { useEffect, useMemo, useState, type CSSProperties, type DragEvent, type MouseEvent } from 'react'
import type { PageProps } from '@/shell/routes'
import type { DivisionId } from '@/data/types'
import { useDB } from '@/data/db'
import { core } from '@/services'
import { useScope, inScope, type DivisionScope } from '@/shell/division'
import { setQuery } from '@/lib/router'
import { PageHeader, Btn, Badge, Seg, Callout, Empty, DivTag, useLocalState, A } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { cx, today, addDays, addMonths, startOfMonth, endOfMonth, startOfWeek, parseDate, monthName, weekdayName, fmtDate, fmtRange, timeInTz, minutesInTz, diffDays, plural, relDay, fmtTzAbbr } from '@/lib/format'
import { buildItems, ALL_TYPES, TYPE_LABEL, sortItems, itemColor, covers, startMin, endMin, days, spanLanes, blockLayout, hhmm, type CalItem, type CalType } from './items'
import { rescheduleItem, type DropTarget } from './reschedule'
import { ItemDetail } from './Detail'
import { CreateModal } from './CreateModal'

type View = 'month' | 'week' | 'day' | 'agenda'
const VIEWS: View[] = ['month', 'week', 'day', 'agenda']
const H0 = 5, H1 = 22, PX = 44, GRID_H = (H1 - H0) * PX
const isNarrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches
const shortTime = (iso: string) => timeInTz(iso).replace(':00', '').replace(' AM', 'a').replace(' PM', 'p')
const DIVS: { id: DivisionId; name: string }[] = [{ id: 'soul', name: 'Sahra & Soul' }, { id: 'strength', name: 'Sahra & Strength' }, { id: 'strikers', name: 'Soul Strikers FC' }, { id: 'academy', name: 'Sahra Academy' }]

const CSS = `.scal{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden}
.scal-dow{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-bottom:1px solid var(--line)}
.scal-dow div{padding:8px 10px;font-size:11px;color:var(--text-3);font-weight:550}
.scal-wk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-bottom:1px solid var(--line);min-height:116px;row-gap:2px;padding-bottom:4px}
.scal-wk:last-child{border-bottom:0}
.scal-cell{grid-row:1/-1;border-right:1px solid var(--line);padding:3px 5px;cursor:pointer;min-width:0;transition:background var(--t);margin-bottom:-4px}
.scal-cell:nth-child(7){border-right:0}
.scal-cell:hover{background:color-mix(in srgb,var(--surface-2) 45%,transparent)}
.scal-cell.out{background:color-mix(in srgb,var(--surface-2) 50%,var(--surface))}.scal-cell.out .dn{color:var(--text-3)}
.scal-cell.over{background:var(--olive-soft)}
.scal-cell .dn{width:22px;height:22px;display:grid;place-items:center;font-size:11.5px;font-variant-numeric:tabular-nums;border:0;background:none;cursor:pointer;padding:0;border-radius:50%;color:var(--text)}
.scal-cell .dn:hover{background:var(--surface-3)}.scal-cell.today .dn{background:var(--rust);color:#fff}
.scal .ev{width:auto;margin:0 3px;position:relative;z-index:1;min-width:0}
.scal .ev.cl{margin-left:0;border-top-left-radius:0;border-bottom-left-radius:0}.scal .ev.cr{margin-right:0;border-top-right-radius:0;border-bottom-right-radius:0}
.scal .ev .ic{flex:none;opacity:.75}.scal .ev.draft,.scal .blk.draft{opacity:.72;font-style:italic}.scal .ev.overdue{color:var(--bad)}
.scal-more{position:relative;z-index:1;font-size:11px;color:var(--text-3);border:0;background:none;text-align:left;padding:0 6px;cursor:pointer;height:19px}
.scal-more:hover{color:var(--text)}
.scal-head{display:grid;border-bottom:1px solid var(--line)}
.scal-head button{border:0;background:none;padding:8px 6px;cursor:pointer;text-align:left;color:var(--text-2);font-size:11.5px;border-left:1px solid var(--line);min-width:0}
.scal-head button b{display:block;font-size:17px;color:var(--text);font-weight:600;font-variant-numeric:tabular-nums}
.scal-head button.today b{color:var(--rust)}
.scal-allday{display:grid;border-bottom:1px solid var(--line);row-gap:2px;padding:3px 0;min-height:28px}
.scal-allday .lbl{grid-row:1/-1;font-size:10.5px;color:var(--text-3);text-align:right;padding:4px 8px 0 0}
.scal-allday .dcell{grid-row:1/-1;border-left:1px solid var(--line);margin:-3px 0}.scal-allday .dcell.over{background:var(--olive-soft)}
.scal-body{max-height:min(640px,calc(100vh - 300px));overflow:auto;position:relative}
.scal .week .blk{right:auto}.scal .week .blk[draggable=true]{cursor:grab}.scal .week .blk.cancelled{text-decoration:line-through;opacity:.55}
.scal .week .dcol{cursor:copy}
.scal-ghost{position:absolute;left:3px;right:3px;border:1.5px dashed var(--olive);border-radius:5px;background:color-mix(in srgb,var(--olive) 10%,transparent);font-size:10.5px;padding:2px 6px;color:var(--olive-text);pointer-events:none;z-index:3}
.scal-agenda .it{display:flex;gap:10px;align-items:flex-start;padding:9px 14px;cursor:pointer;border:0;background:none;width:100%;text-align:left;color:var(--text);border-bottom:1px solid var(--line);transition:background var(--t)}
.scal-agenda .it:last-child{border-bottom:0}.scal-agenda .it:hover{background:var(--surface-2)}
.scal-agenda .tm{width:84px;flex:none;font-size:12px;color:var(--text-2);font-variant-numeric:tabular-nums;padding-top:1px}
.scal-agenda .bar{width:3px;align-self:stretch;border-radius:2px;flex:none;background:var(--dc)}
.scal-agenda .bar.task{background:none;border-left:2px dashed var(--dc)}
.scal-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:11.5px;color:var(--text-2);align-items:center}
.scal-legend i{width:9px;height:9px;border-radius:2px;display:inline-block;margin-right:6px;vertical-align:-1px}
@media (max-width:720px){.scal-wk{min-height:78px}.scal .ev{font-size:10px;min-height:16px;padding:0 3px;margin:0 1px}.scal .ev .tm,.scal .ev .ic{display:none}.scal-dow div{padding:6px 4px}.scal-cell{padding:2px}.scal-agenda .tm{width:64px}.agenda-d{grid-template-columns:72px minmax(0,1fr)!important}}`

export default function Calendar({ query }: PageProps) {
  const { scope } = useScope()
  const [storedView, setStoredView] = useLocalState<View>('calendar.view', isNarrow() ? 'agenda' : 'month')
  const qv = query.get('view') as View | null
  const view: View = qv && VIEWS.includes(qv) ? qv : storedView
  const date = /^\d{4}-\d{2}-\d{2}$/.test(query.get('date') ?? '') ? query.get('date')! : today()
  const wso = useDB(d => d.settings.weekStartsOn)
  const [division, setDivision] = useState<DivisionScope>(scope)
  useEffect(() => { setDivision(scope) }, [scope])
  const [types, setTypes] = useLocalState<CalType[]>('calendar.types', ALL_TYPES)
  const [staff, setStaff] = useState('')
  const [location, setLocation] = useState('')
  const [open, setOpen] = useState<{ item: CalItem; rect: DOMRect } | null>(null)
  const [create, setCreate] = useState<{ date: string; time?: string } | null>(null)
  const [drag, setDrag] = useState<CalItem | null>(null)
  const meta = useDB(d => ({ users: d.users, locations: d.locations, divisions: d.divisions, canCreate: core.can('classes.write', d) || core.can('experiences.write', d) }))

  const range = useMemo(() => {
    if (view === 'month') { const s = startOfWeek(startOfMonth(date), wso); const e = addDays(startOfWeek(endOfMonth(date), wso), 6); return { from: s, to: e } }
    if (view === 'week') { const s = startOfWeek(date, wso); return { from: s, to: addDays(s, 6) } }
    if (view === 'day') return { from: date, to: date }
    return { from: date, to: addDays(date, 29) }
  }, [view, date, wso])
  const all = useDB(d => buildItems(d, range.from, range.to), [range.from, range.to])
  const items = useMemo(() => all.filter(i => types.includes(i.type) && (division === 'all' || !i.division || inScope(division, i.division)) && (!staff || i.staffIds.includes(staff)) && (!location || i.locationId === location)).sort(sortItems), [all, types, division, staff, location])

  const go = (patch: { view?: View; date?: string }) => { if (patch.view) setStoredView(patch.view); setQuery({ view: patch.view ?? view, date: patch.date ?? date }) }
  const step = (dir: 1 | -1) => go({ date: view === 'month' ? addMonths(date, dir) : addDays(date, dir * (view === 'week' ? 7 : view === 'day' ? 1 : 30)) })
  useEffect(() => {
    const h = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (t.closest('input,textarea,select,[contenteditable],.modal,.drawer') || e.metaKey || e.ctrlKey || e.altKey) return; if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); if (e.key === 't') go({ date: today() }) }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  })

  const title = view === 'month' ? `${monthName(parseDate(date).getUTCMonth(), true)} ${date.slice(0, 4)}` : view === 'week' ? fmtRange(range.from, range.to) : view === 'day' ? fmtDate(date, { weekday: true, year: true }) : `${fmtRange(range.from, range.to)}`
  const openItem = (item: CalItem, e: MouseEvent) => { e.stopPropagation(); setOpen({ item, rect: (e.currentTarget as HTMLElement).getBoundingClientRect() }) }
  const newAt = (d: string, time?: string) => { if (meta.canCreate) setCreate({ date: d, time }); else go({ view: 'day', date: d }) }
  const drop = (t: DropTarget) => { const it = drag; setDrag(null); if (it) void rescheduleItem(it, t) }
  const shared = { items, openItem, newAt, drag, setDrag, drop, go }
  const toggleType = (t: CalType) => setTypes(types.includes(t) ? types.filter(x => x !== t) : [...types, t])

  return <>
    <style>{CSS}</style>
    <PageHeader title="Calendar" crumbs={[{ label: 'Command', to: '/overview' }, { label: 'Calendar' }]} sub="Retreats, events, classes, coaching, football, deadlines and tasks in one place. Times in Eastern (America/New_York)."
      actions={<>
        <Seg label="Calendar view" value={view} onChange={v => go({ view: v })} options={[{ id: 'month', label: 'Month' }, { id: 'week', label: 'Week' }, { id: 'day', label: 'Day' }, { id: 'agenda', label: 'Agenda' }]} />
        <Btn size="sm" variant="primary" icon="plus" disabled={!meta.canCreate} title={meta.canCreate ? 'New class, session or event' : "Your role can't create sessions or events"} onClick={() => setCreate({ date: date < today() ? today() : date })}>New</Btn>
      </>} />

    <div className="row wrap gap8 mb12">
      <div className="row gap4"><Btn size="sm" icon="chevronLeft" title="Previous" onClick={() => step(-1)} /><Btn size="sm" onClick={() => go({ date: today() })}>Today</Btn><Btn size="sm" icon="chevron" title="Next" onClick={() => step(1)} /></div>
      <h2 style={{ fontSize: 15, fontWeight: 600, margin: '0 6px' }} className="tnum">{title}</h2>
      <span className="xs faint hide-m">{plural(items.length, 'item')}{view === 'agenda' ? ' in the next 30 days' : ''}</span>
      <div className="row wrap gap8 end">
        <select className="select sm" style={{ width: 'auto' }} value={division} onChange={e => setDivision(e.target.value as DivisionScope)} aria-label="Division"><option value="all">All divisions</option>{DIVS.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select className="select sm" style={{ width: 'auto', maxWidth: 170 }} value={staff} onChange={e => setStaff(e.target.value)} aria-label="Staff"><option value="">All staff</option>{meta.users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select>
        <select className="select sm" style={{ width: 'auto', maxWidth: 190 }} value={location} onChange={e => setLocation(e.target.value)} aria-label="Location"><option value="">All locations</option>{meta.locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
      </div>
    </div>
    <div className="row wrap gap4 mb12" role="group" aria-label="Event types">
      {ALL_TYPES.map(t => <button key={t} className="chip" style={{ cursor: 'pointer' }} aria-pressed={types.includes(t)} onClick={() => toggleType(t)}>{types.includes(t) && <Icon name="check" size={11} />}{TYPE_LABEL[t]}</button>)}
      {types.length < ALL_TYPES.length && <Btn size="xs" variant="ghost" onClick={() => setTypes(ALL_TYPES)}>Show all</Btn>}
    </div>

    <div className="scal">
      {view === 'month' && <MonthView {...shared} date={date} from={range.from} to={range.to} />}
      {(view === 'week' || view === 'day') && <TimeGrid {...shared} days={days(range.from, view === 'week' ? 7 : 1)} />}
      {view === 'agenda' && <Agenda {...shared} from={range.from} />}
    </div>

    <div className="row wrap between gap12 mt12">
      <div className="scal-legend">{meta.divisions.map(dv => <span key={dv.id}><i style={{ background: dv.color }} />{dv.name}{!dv.confirmed && <span className="faint"> (unconfirmed)</span>}</span>)}<span><i style={{ border: '1px dashed var(--text-3)' }} />Task</span><span className="row gap4"><Icon name="flag" size={12} />Deadline</span><span style={{ fontStyle: 'italic', opacity: .75 }}>Draft</span></div>
      <span className="xs faint">Drag sessions and events to reschedule. Arrow keys move between {view === 'agenda' ? 'periods' : `${view}s`}.</span>
    </div>
    <div className="mt16"><Callout icon="calendar">Google Calendar sync requires configuration (<A to="/settings/integrations" className="strong">Settings → Integrations</A>). Nothing here is shared with an external calendar in the demonstration.</Callout></div>

    {open && <ItemDetail item={open.item} anchor={open.rect} onClose={() => setOpen(null)} />}
    {create && <CreateModal date={create.date} time={create.time} onClose={() => setCreate(null)} onCreated={d => { if (d < range.from || d > range.to) go({ date: d }) }} />}
  </>
}

type Shared = { items: CalItem[]; openItem: (i: CalItem, e: MouseEvent) => void; newAt: (d: string, t?: string) => void; drag: CalItem | null; setDrag: (i: CalItem | null) => void; drop: (t: DropTarget) => void; go: (p: { view?: View; date?: string }) => void }

function ItemChip({ item, onOpen, setDrag, span, style }: { item: CalItem; onOpen: (i: CalItem, e: MouseEvent) => void; setDrag: (i: CalItem | null) => void; span?: { cl: boolean; cr: boolean }; style?: CSSProperties }) {
  const icon = item.ref.kind === 'deadline' ? 'flag' : item.ref.kind === 'payment' ? 'coins' : null
  return <button type="button" className={cx('ev', span && 'span', span?.cl && 'cl', span?.cr && 'cr', item.type === 'tasks' && 'task', item.cancelled && 'cancelled', item.draft && 'draft', item.overdue && 'overdue')}
    style={{ ['--dc' as string]: itemColor(item), ...style }} draggable={!!item.movable}
    onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', item.key); setDrag(item) }} onDragEnd={() => setDrag(null)}
    onClick={e => onOpen(item, e)} title={`${item.title}${item.sub ? ` · ${item.sub}` : ''}${item.start ? ` · ${timeInTz(item.start)}` : ''}${item.draft ? ' (draft)' : ''}${item.movable ? ' · drag to move' : ''}`}>
    {!span && item.type !== 'tasks' && <i />}{icon && <Icon name={icon} size={11} className="ic" />}{!item.allDay && item.start && <span className="tm">{shortTime(item.start)}</span>}<span className="ellipsis">{span?.cl ? '… ' : ''}{item.title}</span>
  </button>
}

// ------------------------------------------------------------ Month
function MonthView({ items, openItem, newAt, setDrag, drop, go, date, from, to }: Shared & { date: string; from: string; to: string }) {
  const [over, setOver] = useState<string | null>(null)
  const narrow = isNarrow()
  const maxRows = narrow ? 3 : 4
  const all = days(from, diffDays(to, from) + 1)
  const weeks = Array.from({ length: all.length / 7 }, (_, k) => all.slice(k * 7, k * 7 + 7))
  const month = date.slice(0, 7), t0 = today()
  const colAt = (e: DragEvent<HTMLDivElement>, wk: string[]) => { const r = e.currentTarget.getBoundingClientRect(); return wk[Math.max(0, Math.min(6, Math.floor((e.clientX - r.left) / (r.width / 7))))] }
  return <>
    <div className="scal-dow">{weeks[0].map(d => <div key={d}>{weekdayName(parseDate(d).getUTCDay())}</div>)}</div>
    {weeks.map(wk => {
      const { segs, lanes } = spanLanes(items, wk)
      const per = wk.map(day => {
        const singles = items.filter(i => !(i.allDay && i.startDate !== i.endDate) && i.startDate === day)
        const avail = Math.max(1, maxRows - lanes)
        const shown = singles.length <= avail ? singles : singles.slice(0, avail - 1)
        return { day, shown, more: singles.length - shown.length }
      })
      const rows = Math.max(0, ...per.map(p => p.shown.length + (p.more ? 1 : 0))) + lanes
      return <div key={wk[0]} className="scal-wk" style={{ gridTemplateRows: rows ? `26px repeat(${rows}, 19px) minmax(0, 1fr)` : '26px minmax(0, 1fr)' }}
        onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOver(colAt(e, wk)) }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null) }}
        onDrop={e => { e.preventDefault(); setOver(null); drop({ date: colAt(e, wk) }) }}>
        {wk.map((day, c) => <div key={day} className={cx('scal-cell', day.slice(0, 7) !== month && 'out', day === t0 && 'today', over === day && 'over')} style={{ gridColumn: c + 1 }} onClick={() => newAt(day)} role="gridcell" aria-label={fmtDate(day, { weekday: true })}>
          <button type="button" className="dn" title="Open day" onClick={e => { e.stopPropagation(); go({ view: 'day', date: day }) }}>{parseDate(day).getUTCDate()}</button>
        </div>)}
        {segs.map(s => <ItemChip key={s.item.key + wk[0]} item={s.item} onOpen={openItem} setDrag={setDrag} span={{ cl: s.contL, cr: s.contR }} style={{ gridColumn: `${s.c0 + 1} / ${s.c1 + 2}`, gridRow: s.lane + 2 }} />)}
        {per.map((p, c) => <div key={p.day} style={{ display: 'contents' }}>
          {p.shown.map((i, k) => <ItemChip key={i.key} item={i} onOpen={openItem} setDrag={setDrag} style={{ gridColumn: c + 1, gridRow: lanes + k + 2 }} />)}
          {p.more > 0 && <button type="button" className="scal-more" style={{ gridColumn: c + 1, gridRow: lanes + p.shown.length + 2 }} onClick={() => go({ view: 'day', date: p.day })}>+{p.more} more</button>}
        </div>)}
      </div>
    })}
  </>
}

// ------------------------------------------------------------ Week and day
function useNow() { const [n, setN] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => setN(new Date()), 60000); return () => clearInterval(t) }, []); return n }
function TimeGrid({ items, openItem, newAt, drag, setDrag, drop, go, days: ds }: Shared & { days: string[] }) {
  const [over, setOver] = useState<{ date: string; minutes?: number } | null>(null)
  const now = useNow()
  const t0 = today()
  const cols = `56px repeat(${ds.length}, minmax(0, 1fr))`
  const allDay = items.filter(i => i.allDay)
  const timed = items.filter(i => !i.allDay)
  const { segs, lanes } = spanLanes(allDay, ds)
  const single = ds.length === 1
  const perDay = ds.map(day => { const s = allDay.filter(i => i.startDate === i.endDate && i.startDate === day); const cap = single ? 99 : 3; return { day, shown: s.length > cap ? s.slice(0, cap - 1) : s, more: s.length > cap ? s.length - cap + 1 : 0 } })
  const adRows = lanes + Math.max(0, ...perDay.map(p => p.shown.length + (p.more ? 1 : 0)))
  const slotAt = (e: { clientY: number; currentTarget: HTMLElement }) => { const r = e.currentTarget.getBoundingClientRect(); const m = H0 * 60 + Math.round(((e.clientY - r.top) / PX * 60) / 30) * 30; return Math.max(H0 * 60, Math.min(H1 * 60 - 30, m)) }
  const dragDur = drag?.start && drag.end ? Math.max(30, (new Date(drag.end).getTime() - new Date(drag.start).getTime()) / 60000) : 60
  const nowMin = minutesInTz(now)
  const fmtMin = (m: number) => { const h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }
  return <>
    <div className="scal-head" style={{ gridTemplateColumns: cols }}>
      <div className="xs faint" style={{ padding: '8px 6px', alignSelf: 'end' }}>{fmtTzAbbr(now.toISOString(), 'America/New_York')}</div>
      {ds.map(d => <button key={d} type="button" className={cx(d === t0 && 'today')} onClick={() => go({ view: 'day', date: d })} title="Open day">{weekdayName(parseDate(d).getUTCDay())}<b>{parseDate(d).getUTCDate()}</b></button>)}
    </div>
    <div className="scal-allday" style={{ gridTemplateColumns: cols, gridTemplateRows: `repeat(${Math.max(1, adRows)}, 19px)` }}>
      <div className="lbl" style={{ gridColumn: 1 }}>All day</div>
      {ds.map((d, c) => <div key={d} className={cx('dcell', over?.date === d && over.minutes === undefined && 'over')} style={{ gridColumn: c + 2 }}
        onDragOver={e => { e.preventDefault(); setOver({ date: d }) }} onDragLeave={() => setOver(null)} onDrop={e => { e.preventDefault(); setOver(null); drop({ date: d }) }} onClick={() => newAt(d)} />)}
      {segs.map(s => <ItemChip key={s.item.key} item={s.item} onOpen={openItem} setDrag={setDrag} span={{ cl: s.contL, cr: s.contR }} style={{ gridColumn: `${s.c0 + 2} / ${s.c1 + 3}`, gridRow: s.lane + 1 }} />)}
      {perDay.map((p, c) => <div key={p.day} style={{ display: 'contents' }}>
        {p.shown.map((i, k) => <ItemChip key={i.key} item={i} onOpen={openItem} setDrag={setDrag} style={{ gridColumn: c + 2, gridRow: lanes + k + 1 }} />)}
        {p.more > 0 && <button type="button" className="scal-more" style={{ gridColumn: c + 2, gridRow: lanes + p.shown.length + 1 }} onClick={() => go({ view: 'day', date: p.day })}>+{p.more} more</button>}
      </div>)}
    </div>
    <div className="scal-body">
      <div className="week" style={{ gridTemplateColumns: cols, paddingTop: 6 }}>
        <div className="hcol">{Array.from({ length: H1 - H0 }, (_, k) => <div key={k} className="hr">{k === 0 ? '' : fmtMin((H0 + k) * 60).replace(':00', '')}</div>)}</div>
        {ds.map(d => {
          const layout = blockLayout(timed.filter(i => covers(i, d) && i.startDate === d))
          return <div key={d} className={cx('dcol', over?.date === d && over.minutes !== undefined && 'over')} style={{ height: GRID_H }}
            onClick={e => newAt(d, hhmm(slotAt(e)))}
            onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; const m = slotAt(e); if (over?.date !== d || over.minutes !== m) setOver({ date: d, minutes: m }) }}
            onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null) }}
            onDrop={e => { e.preventDefault(); const m = slotAt(e); setOver(null); drop({ date: d, minutes: m }) }}>
            {layout.map(({ item: i, col, cols: n }) => {
              const s = startMin(i), en = Math.max(endMin(i), s + 20)
              const top = Math.max(0, (s - H0 * 60) / 60 * PX), h = Math.max(18, (Math.min(en, H1 * 60) - Math.max(s, H0 * 60)) / 60 * PX - 2)
              return <button key={i.key} type="button" className={cx('blk', i.cancelled && 'cancelled', i.draft && 'draft')} draggable={!!i.movable}
                style={{ ['--dc' as string]: itemColor(i), top, height: h, left: `calc(${(col / n) * 100}% + 2px)`, width: `calc(${100 / n}% - 4px)` }}
                onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', i.key); setDrag(i) }} onDragEnd={() => setDrag(null)}
                onClick={e => openItem(i, e)} title={`${i.title} · ${timeInTz(i.start!)} to ${timeInTz(i.end!)}${i.movable ? ' · drag to move' : ''}`}>
                <div className="strong ellipsis">{i.title}</div>{h > 30 && <div className="faint ellipsis">{timeInTz(i.start!)}–{timeInTz(i.end!)}</div>}
              </button>
            })}
            {over?.date === d && over.minutes !== undefined && drag && <div className="scal-ghost" style={{ top: (over.minutes - H0 * 60) / 60 * PX, height: dragDur / 60 * PX - 2 }}>{fmtMin(over.minutes)}</div>}
            {d === t0 && nowMin >= H0 * 60 && nowMin <= H1 * 60 && <div className="now-line" style={{ top: (nowMin - H0 * 60) / 60 * PX }} />}
          </div>
        })}
      </div>
    </div>
  </>
}

// ------------------------------------------------------------ Agenda
function Agenda({ items, openItem, from }: Shared & { from: string }) {
  const ds = days(from, 30)
  const groups = ds.map(day => ({ day, list: items.filter(i => i.startDate === day || (day === from && i.startDate < from && i.endDate >= from)) })).filter(g => g.list.length)
  if (!groups.length) return <Empty icon="calendar" title="Nothing in the next 30 days" body="Try showing more event types or clearing the staff and location filters." />
  return <div className="scal-agenda">{groups.map(g => <div key={g.day} className="agenda-d">
    <div className="dh">{weekdayName(parseDate(g.day).getUTCDay())}<b>{parseDate(g.day).getUTCDate()}</b><span className="xs faint">{monthName(parseDate(g.day).getUTCMonth())}{g.day === today() ? ' · Today' : ''}</span></div>
    <div>{g.list.map(i => {
      const multi = i.allDay && i.startDate !== i.endDate
      const tm = multi ? (i.startDate < g.day ? `Day ${diffDays(g.day, i.startDate) + 1} of ${diffDays(i.endDate, i.startDate) + 1}` : `${diffDays(i.endDate, i.startDate) + 1} days`) : i.allDay ? (i.type === 'tasks' ? 'Due' : 'All day') : timeInTz(i.start!)
      return <button key={i.key} type="button" className="it" onClick={e => openItem(i, e)} style={{ ['--dc' as string]: itemColor(i) }}>
        <span className="tm">{tm}</span><span className={cx('bar', i.type === 'tasks' && 'task')} />
        <span className="grow" style={{ minWidth: 0 }}>
          <span className="row gap8"><span className={cx('strong ellipsis small', i.cancelled && 'faint')} style={i.cancelled ? { textDecoration: 'line-through' } : undefined}>{i.title}</span>{i.draft && <Badge plain>Draft</Badge>}{i.cancelled && <Badge tone="bad" plain>Cancelled</Badge>}{i.overdue && <Badge tone="bad" plain>Overdue</Badge>}</span>
          <span className="row gap8 xs faint mt4 wrap"><span>{TYPE_LABEL[i.type].replace(/s$/, '')}</span>{i.division && <DivTag id={i.division} short />}{i.sub && <span>{i.sub}</span>}{multi && <span>{fmtRange(i.startDate, i.endDate)}</span>}{!i.allDay && i.end && <span>until {timeInTz(i.end)}</span>}{i.type === 'tasks' && <span>{relDay(i.startDate)}</span>}</span>
        </span>
        <Icon name="chevron" size={14} />
      </button>
    })}</div>
  </div>)}</div>
}
