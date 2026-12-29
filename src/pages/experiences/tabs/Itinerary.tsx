// Interactive itinerary builder: days, activity blocks, drag and drop (with keyboard alternatives) and a participant preview.
import { useState } from 'react'
import type { ActivityBlock, Experience, ItineraryDay } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, core, workspace } from '@/services'
import { Btn, Badge, Seg, Modal, Field, Callout, MoreMenu, Empty, attempt, confirm, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { addDays, cx, diffDays } from '@/lib/format'
import { tzLabel, clock, orgEquivalent, fmtShort } from '../shared'

const KINDS: { id: ActivityBlock['kind']; label: string; icon: string; color: string }[] = [
  { id: 'worship', label: 'Worship', icon: 'moon', color: 'var(--olive)' },
  { id: 'learning', label: 'Learning', icon: 'book', color: 'var(--div-academy)' },
  { id: 'service', label: 'Service', icon: 'heart', color: 'var(--rust)' },
  { id: 'activity', label: 'Activity', icon: 'compass', color: 'var(--div-strikers)' },
  { id: 'meal', label: 'Meal', icon: 'sun', color: 'var(--gold)' },
  { id: 'travel', label: 'Travel', icon: 'plane', color: 'var(--info)' },
  { id: 'rest', label: 'Rest', icon: 'bed', color: 'var(--text-3)' },
]
const kindOf = (k: ActivityBlock['kind']) => KINDS.find(x => x.id === k) ?? KINDS[3]
type View = 'builder' | 'split' | 'preview'
type Drop = { dayId: string; index: number } | null

const CSS = `
.xpi-day { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r-lg); transition: border-color var(--t), background var(--t) }
.xpi-day.over { border-color: color-mix(in srgb, var(--olive) 45%, transparent); background: color-mix(in srgb, var(--olive-soft) 40%, var(--surface)) }
.xpi-dh { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--line) }
.xpi-dn { width: 38px; height: 38px; border-radius: 8px; background: var(--surface-2); display: grid; place-items: center; text-align: center; line-height: 1.05; flex: none }
.xpi-dn b { display: block; font-size: 15px } .xpi-dn small { font-size: 9.5px; color: var(--text-3); text-transform: uppercase; letter-spacing: .06em }
.xpi-title { border: 1px solid transparent; background: none; font-weight: 600; font-size: 13.5px; padding: 3px 6px; border-radius: 6px; margin-left: -6px; width: 100%; min-width: 0 }
.xpi-title:hover { border-color: var(--line) } .xpi-title:focus { outline: none; border-color: var(--rust); background: var(--raised) }
.xpi-list { padding: 6px; display: flex; flex-direction: column; gap: 4px; min-height: 44px }
.xpi-b { position: relative; display: grid; grid-template-columns: 16px 92px minmax(0, 1fr) auto; gap: 10px; align-items: start; padding: 8px 8px 8px 6px; border-radius: 8px; border: 1px solid transparent; background: var(--surface); transition: background var(--t), border-color var(--t), opacity var(--t) }
.xpi-b:hover { background: var(--surface-2); border-color: var(--line) }
.xpi-b.dragging { opacity: .4 }
.xpi-b .grip { cursor: grab; color: var(--text-3); padding-top: 2px } .xpi-b .grip:active { cursor: grabbing }
.xpi-b .acts { display: flex; gap: 2px; opacity: .55; transition: opacity var(--t) } .xpi-b:hover .acts, .xpi-b:focus-within .acts { opacity: 1 }
.xpi-b .kind { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: var(--text-2) } .xpi-b .kind i { width: 7px; height: 7px; border-radius: 2px }
.xpi-ind { height: 2px; border-radius: 2px; background: var(--rust); margin: -1px 6px; box-shadow: 0 0 0 2px color-mix(in srgb, var(--rust) 20%, transparent) }
.xpi-note { display: flex; gap: 6px; align-items: flex-start; font-size: 12px; margin-top: 4px; padding: 4px 8px; border-radius: 6px }
.xpi-note svg { width: 12px; height: 12px; flex: none; margin-top: 2px }
.xpi-note.pub { background: var(--info-soft); color: var(--text) } .xpi-note.int { background: var(--warn-soft); color: var(--text) }
.xpi-add { border: 1px dashed var(--line-2); background: none; border-radius: 8px; height: 34px; color: var(--text-3); cursor: pointer; font-size: 12.5px; display: flex; align-items: center; justify-content: center; gap: 6px; width: 100% }
.xpi-add:hover { color: var(--text); border-color: var(--text-3); background: var(--surface-2) }
.xpi-pv { background: #F4EEE5; color: #1A1714; border: 1px solid var(--line); border-radius: var(--r-lg); overflow: hidden }
.xpi-pv h4 { font-family: var(--brand-font); font-weight: 400; font-size: 17px; letter-spacing: .02em }
.xpi-pv .pv-b { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 12px; padding: 8px 0; border-top: 1px solid #E6DCCB; font-size: 13.5px }
.xpi-pv .pv-t { color: #8A8070; font-variant-numeric: tabular-nums; font-size: 12.5px }
@media (max-width: 640px) { .xpi-b { grid-template-columns: 14px minmax(0, 1fr) auto } .xpi-b .tcol { grid-column: 2; grid-row: 1 } .xpi-b .bcol { grid-column: 2 / 4 } .xpi-b .acts { grid-column: 3; grid-row: 1; opacity: 1 } .xpi-pv .pv-b { grid-template-columns: 84px minmax(0, 1fr) } }
`

export function ItineraryTab({ e }: { e: Experience }) {
  const [view, setView] = useState<View>('builder')
  const [editing, setEditing] = useState<Partial<ActivityBlock> & { dayId: string } | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const [drop, setDrop] = useState<Drop>(null)
  const data = useDB(d => {
    const days = d.itineraryDays.filter(x => x.experienceId === e.id).sort((a, b) => a.dayIndex - b.dayIndex)
    const blocks = d.activities.filter(a => a.experienceId === e.id)
    const facs = Object.fromEntries(d.facilitators.map(f => [f.id, f.name]))
    return { days, blocks, facs, facList: d.facilitators.filter(f => e.facilitatorIds.includes(f.id)), canWrite: core.can('experiences.write', d), published: workspace.publicApi.itinerary(e.id, d) }
  }, [e.id])
  const { days, canWrite } = data
  const blocksOf = (dayId: string) => data.blocks.filter(b => b.dayId === dayId).sort((a, b) => a.order - b.order)
  const length = diffDays(e.endDate, e.startDate) + 1
  const tz = tzLabel(e.timezone, e.startDate)
  const internalCount = data.blocks.filter(b => b.internalNote.trim()).length
  const wasPublished = e.itineraryStatus === 'published'
  const afterEdit = () => { if (wasPublished) toast('Itinerary moved back to draft. Publish again to share the change with participants.', { tone: 'info' }) }

  const guard = () => { if (!canWrite) { toast("Your role can't edit the itinerary (needs experiences.write).", { tone: 'bad' }); return false } return true }
  const doDrop = (dayId: string, index: number) => {
    const id = drag; setDrag(null); setDrop(null)
    if (!id || !guard()) return
    const b = data.blocks.find(x => x.id === id); if (!b) return
    const list = blocksOf(dayId)
    const from = list.findIndex(x => x.id === id)
    const to = from >= 0 && from < index ? index - 1 : index
    if (b.dayId === dayId && from === to) return
    experiences.reorderBlock(id, dayId, to)
    const day = days.find(x => x.id === dayId)
    toast(b.dayId === dayId ? `Moved "${b.title}"` : `Moved "${b.title}" to ${day?.title ?? 'another day'}`)
  }
  const onOver = (ev: React.DragEvent, dayId: string, index: number) => { if (!drag) return; ev.preventDefault(); ev.stopPropagation(); ev.dataTransfer.dropEffect = 'move'; const r = (ev.currentTarget as HTMLElement).getBoundingClientRect(); const i = ev.clientY > r.top + r.height / 2 ? index + 1 : index; if (drop?.dayId !== dayId || drop.index !== i) setDrop({ dayId, index: i }) }
  const remove = (b: ActivityBlock) => { if (!guard()) return; const copy = { ...b }; experiences.deleteBlock(b.id); toast(`Removed "${b.title}"`, { action: { label: 'Undo', onClick: () => attempt(() => experiences.saveBlock(copy)) } }) }
  const move = (b: ActivityBlock, list: ActivityBlock[], dir: -1 | 1) => {
    if (!guard()) return
    const i = list.findIndex(x => x.id === b.id)
    // moveBlock swaps order values; fall back to a full renumber if earlier edits left duplicate orders
    if (new Set(list.map(x => x.order)).size === list.length) experiences.moveBlock(b.id, dir); else experiences.reorderBlock(b.id, b.dayId, i + dir)
    requestAnimationFrame(() => { const el = document.querySelector<HTMLButtonElement>(`[data-mv="${b.id}:${dir}"]`); (el && !el.disabled ? el : document.querySelector<HTMLButtonElement>(`[data-mv="${b.id}:${-dir}"]`))?.focus() })
  }
  const moveTo = (b: ActivityBlock, dayId: string) => { if (!guard()) return; experiences.reorderBlock(b.id, dayId, blocksOf(dayId).length); toast(`Moved "${b.title}" to ${days.find(x => x.id === dayId)?.title}`) }
  const sortDay = (day: ItineraryDay) => { if (!guard()) return; blocksOf(day.id).sort((a, b) => a.start.localeCompare(b.start)).forEach((b, i) => experiences.reorderBlock(b.id, day.id, i)); toast(`${day.title} sorted by start time`) }
  const removeDay = async (day: ItineraryDay) => {
    if (!guard()) return
    const n = blocksOf(day.id).length
    if (!await confirm({ title: `Remove ${day.title}?`, danger: true, confirmLabel: 'Remove day', body: n ? `Its ${n} activit${n === 1 ? 'y is' : 'ies are'} removed too. This can't be undone.` : 'This day has no activities.' })) return
    experiences.removeDay(day.id); toast(`${day.title} removed`)
  }
  const publish = (v: boolean) => attempt(() => experiences.publishItinerary(e.id, v), v ? 'Itinerary published to the participant portal preview. The live website needs the approved integration.' : 'Itinerary moved back to draft')

  const builder = <div className="col gap12">
    {!days.length && <div className="panel"><Empty icon="calendar" title="No days yet" body={`Add the first day to start planning. ${e.title} runs ${length} day${length === 1 ? '' : 's'}.`} action={<Btn variant="primary" icon="plus" perm="experiences.write" onClick={() => experiences.addDay(e.id)}>Add day 1</Btn>} /></div>}
    {days.map((day, di) => {
      const list = blocksOf(day.id)
      const date = addDays(e.startDate, day.dayIndex)
      const unsorted = list.some((b, i) => i > 0 && b.start < list[i - 1].start && list[i - 1].start <= list[i - 1].end)
      return <section key={day.id} className={cx('xpi-day', drop?.dayId === day.id && 'over')}
        onDragOver={ev => { if (!drag) return; ev.preventDefault(); if (drop?.dayId !== day.id) setDrop({ dayId: day.id, index: list.length }) }}
        onDrop={ev => { ev.preventDefault(); doDrop(day.id, drop?.dayId === day.id ? drop.index : list.length) }}>
        <div className="xpi-dh">
          <div className="xpi-dn"><div><small>Day</small><b>{di + 1}</b></div></div>
          <div className="grow" style={{ minWidth: 0 }}>
            <DayTitle day={day} disabled={!canWrite} />
            <div className="xs faint">{fmtShort(date, true)}{day.dayIndex >= length && <span style={{ color: 'var(--warn)' }}> · after the retreat ends</span>} · {list.length} activit{list.length === 1 ? 'y' : 'ies'}</div>
          </div>
          {unsorted && <Btn size="xs" variant="ghost" icon="sort" onClick={() => sortDay(day)} title="Order differs from start times">Sort by time</Btn>}
          <Btn size="sm" variant="ghost" icon="plus" perm="experiences.write" onClick={() => setEditing({ dayId: day.id, experienceId: e.id })} className="hide-m">Activity</Btn>
          <MoreMenu items={[
            { label: 'Add activity', icon: 'plus', perm: 'experiences.write', onClick: () => setEditing({ dayId: day.id, experienceId: e.id }) },
            { label: 'Sort by start time', icon: 'sort', perm: 'experiences.write', onClick: () => sortDay(day), disabled: list.length < 2 },
            { sep: true },
            { label: 'Remove day', icon: 'trash', danger: true, perm: 'experiences.write', onClick: () => removeDay(day) },
          ]} />
        </div>
        <div className="xpi-list">
          {list.map((b, i) => { const k = kindOf(b.kind); const et = orgEquivalent(date, b.start, e.timezone); return <div key={b.id}>
            {drop?.dayId === day.id && drop.index === i && drag !== b.id && <div className="xpi-ind" />}
            <div className={cx('xpi-b', drag === b.id && 'dragging')} draggable={canWrite}
              onDragStart={ev => { setDrag(b.id); ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', b.id) }}
              onDragEnd={() => { setDrag(null); setDrop(null) }}
              onDragOver={ev => onOver(ev, day.id, i)}
              onDrop={ev => { ev.preventDefault(); ev.stopPropagation(); doDrop(day.id, drop?.dayId === day.id ? drop.index : i) }}>
              <span className="grip" aria-hidden="true" title="Drag to reorder"><Icon name="drag" size={14} /></span>
              <div className="tcol"><div className="strong tnum small">{clock(b.start)}</div><div className="xs faint tnum">to {clock(b.end)}{b.end < b.start ? ' (+1)' : ''}</div>{et && <div className="xs faint tnum" title="Organisation time (Northern Virginia)">{et}</div>}</div>
              <div className="bcol" style={{ minWidth: 0 }}>
                <div className="row gap8 wrap"><button type="button" className="strong" style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }} onClick={() => setEditing(b)}>{b.title}</button><span className="kind"><i style={{ background: k.color }} />{k.label}</span></div>
                <div className="xs faint">{[b.location, b.facilitatorId ? data.facs[b.facilitatorId] : ''].filter(Boolean).join(' · ') || 'No location set'}</div>
                {b.description && <div className="small muted mt4">{b.description}</div>}
                {b.publicNote && <div className="xpi-note pub"><Icon name="eye" /><span><span className="faint">Participants see:</span> {b.publicNote}</span></div>}
                {b.internalNote && <div className="xpi-note int"><Icon name="lock" /><span><span className="faint">Internal:</span> {b.internalNote}</span></div>}
              </div>
              <div className="acts">
                <Btn size="xs" variant="ghost" icon="chevronUp" title="Move up" data-mv={`${b.id}:-1`} disabled={!canWrite || i === 0} onClick={() => move(b, list, -1)} />
                <Btn size="xs" variant="ghost" icon="chevronDown" title="Move down" data-mv={`${b.id}:1`} disabled={!canWrite || i === list.length - 1} onClick={() => move(b, list, 1)} />
                <MoreMenu items={[
                  { label: 'Edit', icon: 'edit', perm: 'experiences.write', onClick: () => setEditing(b) },
                  ...(days.length > 1 ? [{ header: 'Move to' }, ...days.filter(x => x.id !== day.id).map(x => ({ label: `Day ${x.dayIndex + 1}: ${x.title}`, icon: 'chevron', perm: 'experiences.write' as const, onClick: () => moveTo(b, x.id) }))] : []),
                  { sep: true },
                  { label: 'Delete', icon: 'trash', danger: true, perm: 'experiences.write', onClick: () => remove(b) },
                ]} label={`Actions for ${b.title}`} />
              </div>
            </div>
          </div> })}
          {drop?.dayId === day.id && drop.index >= list.length && <div className="xpi-ind" />}
          {!list.length && <div className="xs faint" style={{ padding: '8px 10px' }}>{drag ? 'Drop here' : 'No activities yet.'}</div>}
          {canWrite && <button type="button" className="xpi-add" onClick={() => setEditing({ dayId: day.id, experienceId: e.id, start: list.at(-1)?.end ?? '09:00' })}><Icon name="plus" size={14} />Add activity</button>}
        </div>
      </section>
    })}
    {days.length > 0 && <Btn icon="plus" perm="experiences.write" onClick={() => { experiences.addDay(e.id); toast(`Day ${days.length + 1} added`) }}>Add day {days.length + 1}{days.length >= length ? ' (beyond the retreat dates)' : ''}</Btn>}
  </div>

  const preview = <ParticipantPreview e={e} days={days} blocksOf={blocksOf} />

  return <div className="col gap16">
    <style>{CSS}</style>
    <div className="panel"><div className="panel-b row wrap gap12">
      <div className="col gap4" style={{ minWidth: 0 }}>
        <div className="row gap8"><span className="strong">Itinerary</span>{e.itineraryStatus === 'published' ? <Badge tone="ok">Published</Badge> : <Badge>Draft</Badge>}</div>
        <div className="xs faint"><Icon name="clock" size={12} style={{ verticalAlign: -2 }} /> Times in {tz}{e.timezone !== 'America/New_York' && ' with Northern Virginia time beneath'} · {days.length} day{days.length === 1 ? '' : 's'} · {data.blocks.length} activities{internalCount ? ` · ${internalCount} internal notes (never shown to participants)` : ''}</div>
      </div>
      <span className="grow" />
      <Seg value={view} onChange={setView} label="View" options={[{ id: 'builder', label: 'Builder', icon: 'edit' }, { id: 'split', label: 'Side by side', icon: 'layers' }, { id: 'preview', label: 'Participant view', icon: 'eye' }]} />
      {e.itineraryStatus === 'published'
        ? <Btn perm="experiences.publish" icon="undo" onClick={() => publish(false)}>Unpublish</Btn>
        : <Btn variant="primary" icon="globe" perm="experiences.publish" disabled={!data.blocks.length} onClick={() => publish(true)}>Publish itinerary</Btn>}
    </div></div>
    {!canWrite && <Callout tone="info">You can view the itinerary. Editing needs experiences.write.</Callout>}
    {view === 'builder' && builder}
    {view === 'preview' && preview}
    {view === 'split' && <div className="grid g2" style={{ alignItems: 'start' }}>{builder}<div style={{ position: 'sticky', top: 64 }}>{preview}</div></div>}

    {editing && <BlockEditor e={e} b={editing} days={days} facs={data.facList} onClose={() => setEditing(null)} onSaved={afterEdit} />}
  </div>
}

function DayTitle({ day, disabled }: { day: ItineraryDay; disabled: boolean }) {
  const [v, setV] = useState(day.title)
  const [prev, setPrev] = useState(day.title)
  if (prev !== day.title) { setPrev(day.title); setV(day.title) }
  const commit = () => { const t = v.trim(); if (!t) { setV(day.title); return } if (t !== day.title) { experiences.updateDay(day.id, { title: t }); toast('Day renamed') } }
  return <input className="xpi-title" aria-label="Day title" value={v} disabled={disabled} onChange={ev => setV(ev.target.value)} onBlur={commit} onKeyDown={ev => { if (ev.key === 'Enter') (ev.target as HTMLInputElement).blur(); if (ev.key === 'Escape') { setV(day.title); (ev.target as HTMLInputElement).blur() } }} />
}

function ParticipantPreview({ e, days, blocksOf }: { e: Experience; days: ItineraryDay[]; blocksOf: (id: string) => ActivityBlock[] }) {
  // Mirrors workspace.publicApi.itinerary: title, date, start, end, title, location and participant-facing note only.
  const shaped = days.map(day => ({ title: day.title, date: addDays(e.startDate, day.dayIndex), blocks: blocksOf(day.id).map(a => ({ start: a.start, end: a.end, title: a.title, location: a.location, note: a.publicNote })) }))
  return <div className="col gap8">
    <div className="row gap8 small"><Icon name="eye" /><span className="strong">What participants see</span>{e.itineraryStatus === 'published' ? <Badge tone="ok" plain>Visible in their portal</Badge> : <Badge tone="gold" plain>Draft · not yet visible</Badge>}</div>
    <div className="xpi-pv">
      <div style={{ padding: '20px 20px 14px', borderBottom: '1px solid #DCCFBC' }}>
        <div style={{ fontFamily: 'var(--brand-font)', letterSpacing: '.22em', fontSize: 11.5 }}>SAHRA &amp; SOUL</div>
        <div style={{ fontFamily: 'var(--brand-font)', fontSize: 20, marginTop: 8 }}>{e.title}</div>
        <div style={{ fontSize: 12.5, color: '#6B6255', marginTop: 4 }}>Your itinerary · all times are local ({tzLabel(e.timezone, e.startDate)})</div>
      </div>
      <div style={{ padding: '6px 20px 18px' }}>
        {shaped.map((day, i) => <div key={i} style={{ marginTop: 14 }}>
          <div style={{ fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', color: '#8A8070' }}>Day {i + 1} · {fmtShort(day.date, true)}</div>
          <h4 style={{ margin: '2px 0 6px' }}>{day.title}</h4>
          {day.blocks.map((b, j) => <div key={j} className="pv-b"><span className="pv-t">{clock(b.start)} – {clock(b.end)}</span><span><span style={{ fontWeight: 600 }}>{b.title}</span>{b.location && <span style={{ color: '#6B6255' }}> · {b.location}</span>}{b.note && <div style={{ color: '#4A4238', fontSize: 13, marginTop: 2 }}>{b.note}</div>}</span></div>)}
          {!day.blocks.length && <div className="pv-b"><span className="pv-t">—</span><span style={{ color: '#8A8070' }}>Details to come</span></div>}
        </div>)}
        {!shaped.length && <div style={{ color: '#8A8070', fontSize: 13, paddingTop: 14 }}>Your itinerary will appear here once it is ready.</div>}
        <div style={{ fontSize: 11.5, color: '#8A8070', borderTop: '1px solid #DCCFBC', marginTop: 18, paddingTop: 10 }}>Preview. Internal notes, facilitator assignments and team details are never included.</div>
      </div>
    </div>
  </div>
}

function BlockEditor({ e, b, days, facs, onClose, onSaved }: { e: Experience; b: Partial<ActivityBlock> & { dayId: string }; days: ItineraryDay[]; facs: { id: string; name: string; role: string }[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ dayId: b.dayId, start: b.start ?? '09:00', end: b.end ?? addHour(b.start ?? '09:00'), title: b.title ?? '', kind: b.kind ?? 'activity' as ActivityBlock['kind'], location: b.location ?? '', facilitatorId: b.facilitatorId ?? '', description: b.description ?? '', publicNote: b.publicNote ?? '', internalNote: b.internalNote ?? '' })
  const set = (p: Partial<typeof f>) => setF(x => ({ ...x, ...p }))
  const [tried, setTried] = useState(false)
  const err = { title: !f.title.trim() ? 'Give the activity a title' : '', time: !f.start || !f.end ? 'Set a start and end time' : '' }
  const overnight = f.end && f.start && f.end < f.start
  const day = days.find(x => x.id === f.dayId)
  const date = day ? addDays(e.startDate, day.dayIndex) : e.startDate
  const save = () => {
    setTried(true); if (err.title || err.time) return
    const moved = b.id && b.dayId !== f.dayId
    const ok = attempt(() => {
      experiences.saveBlock({ ...(b.id ? { id: b.id } : {}), experienceId: e.id, dayId: b.id ? b.dayId : f.dayId, start: f.start, end: f.end, title: f.title.trim(), kind: f.kind, location: f.location.trim(), facilitatorId: f.facilitatorId || undefined, description: f.description.trim(), publicNote: f.publicNote.trim(), internalNote: f.internalNote.trim() })
      if (moved && b.id) experiences.reorderBlock(b.id, f.dayId, 999)
      return true
    }, b.id ? 'Activity saved' : 'Activity added')
    if (ok) { onSaved(); onClose() }
  }
  return <Modal open onClose={onClose} size="wide" title={b.id ? 'Edit activity' : 'New activity'} sub={`Times are local to ${tzLabel(e.timezone, e.startDate)}`}
    footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" perm="experiences.write" onClick={save}>{b.id ? 'Save activity' : 'Add activity'}</Btn></>}>
    <div className="form-grid">
      <Field label="Title" className="full" error={tried ? err.title || undefined : undefined}><input className="input" data-autofocus value={f.title} onChange={ev => set({ title: ev.target.value })} placeholder="e.g. Fajr and morning reminder" /></Field>
      <Field label="Day"><select className="select" value={f.dayId} onChange={ev => set({ dayId: ev.target.value })}>{days.map(d => <option key={d.id} value={d.id}>Day {d.dayIndex + 1} · {d.title}</option>)}</select></Field>
      <Field label="Kind"><select className="select" value={f.kind} onChange={ev => set({ kind: ev.target.value as ActivityBlock['kind'] })}>{KINDS.map(k => <option key={k.id} value={k.id}>{k.label}</option>)}</select></Field>
      <Field label="Starts" error={tried ? err.time || undefined : undefined} hint={orgEquivalent(date, f.start, e.timezone) ? `${orgEquivalent(date, f.start, e.timezone)} in Northern Virginia` : undefined}><input type="time" className="input" value={f.start} onChange={ev => set({ start: ev.target.value })} /></Field>
      <Field label="Ends" hint={overnight ? 'Ends after midnight' : undefined}><input type="time" className="input" value={f.end} onChange={ev => set({ end: ev.target.value })} /></Field>
      <Field label="Location"><input className="input" value={f.location} onChange={ev => set({ location: ev.target.value })} placeholder="e.g. Guesthouse (demo)" /></Field>
      <Field label="Facilitator"><select className="select" value={f.facilitatorId} onChange={ev => set({ facilitatorId: ev.target.value })}><option value="">None</option>{facs.map(x => <option key={x.id} value={x.id}>{x.name} · {x.role}</option>)}</select></Field>
      <Field label="Description" className="full"><textarea className="textarea" style={{ minHeight: 56 }} value={f.description} onChange={ev => set({ description: ev.target.value })} /></Field>
      <Field label={<span className="row gap4"><Icon name="eye" size={13} />Participant-facing note</span>} className="full" hint="Shown to participants in their itinerary."><textarea className="textarea" style={{ minHeight: 56 }} value={f.publicNote} onChange={ev => set({ publicNote: ev.target.value })} placeholder="e.g. Comfortable shoes. Bring water." /></Field>
      <Field label={<span className="row gap4"><Icon name="lock" size={13} />Internal note</span>} className="full" hint="Team only. Never shown to participants or on the website."><textarea className="textarea" style={{ minHeight: 56, background: 'color-mix(in srgb, var(--warn-soft) 55%, var(--raised))' }} value={f.internalNote} onChange={ev => set({ internalNote: ev.target.value })} placeholder="e.g. Confirm driver names 48h before." /></Field>
    </div>
  </Modal>
}
function addHour(t: string) { const [h, m] = t.split(':').map(Number); return `${String(Math.min(23, (h || 0) + 1)).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}` }
