import { useState } from 'react'
import type { Experience, Room } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, core } from '@/services'
import { Btn, Badge, Modal, Field, Panel, Empty, Avatar, Capacity, attempt, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { fullName } from '@/lib/format'

export function AccommodationTab({ e }: { e: Experience }) {
  const [adding, setAdding] = useState(false)
  const data = useDB(d => {
    const pars = d.participants.filter(p => p.experienceId === e.id && p.status !== 'cancelled').map(p => ({ p, c: d.contacts.find(c => c.id === p.contactId) })).sort((a, b) => fullName(a.c).localeCompare(fullName(b.c)))
    const rooms = d.rooms.filter(r => r.experienceId === e.id)
    return { pars, rooms, canWrite: core.can('experiences.write', d) }
  }, [e.id])
  const props = [...new Set(data.rooms.map(r => r.property))]
  const occupants = (r: Room) => data.pars.filter(x => x.p.roomId === r.id)
  const unassigned = data.pars.filter(x => !x.p.roomId || !data.rooms.some(r => r.id === x.p.roomId))
  const beds = data.rooms.reduce((a, r) => a + r.capacity, 0)
  const assign = (pid: string, rid?: string, name?: string) => attempt(() => experiences.assignRoom(pid, rid), rid ? `${name ?? 'Participant'} assigned` : `${name ?? 'Participant'} moved to unassigned`)
  const unassign = (pid: string, rid: string, name: string) => { if (attempt(() => { experiences.assignRoom(pid, undefined); return true })) toast(`${name} removed from the room`, { action: { label: 'Undo', onClick: () => attempt(() => experiences.assignRoom(pid, rid)) } }) }

  return <div className="col gap16">
    <div className="stats">
      <div className="stat"><div className="k">Rooms</div><div className="v">{data.rooms.length}</div><div className="d">{props.length} propert{props.length === 1 ? 'y' : 'ies'}</div></div>
      <div className="stat"><div className="k">Beds</div><div className="v">{beds}</div><div className="d">{beds - (data.pars.length - unassigned.length)} free</div></div>
      <div className="stat"><div className="k">Assigned</div><div className="v">{data.pars.length - unassigned.length}<span className="faint" style={{ fontSize: 14 }}> / {data.pars.length}</span></div><div className="d"><Capacity taken={data.pars.length - unassigned.length} capacity={Math.max(1, data.pars.length)} compact /></div></div>
      <div className="stat"><div className="k">Unassigned</div><div className="v" style={{ color: unassigned.length ? 'var(--warn)' : undefined }}>{unassigned.length}</div><div className="d">{beds < data.pars.length ? `${data.pars.length - beds} more beds needed` : 'Enough beds for everyone'}</div></div>
    </div>
    <div className="row wrap gap8"><span className="small muted">Fictional rooms and properties. Real rooming lists go to the hotel through a secure channel, never by email from here.</span><span className="grow" /><Btn size="sm" icon="plus" perm="experiences.write" onClick={() => setAdding(true)}>Add room</Btn></div>

    {!data.rooms.length ? <div className="panel"><Empty icon="bed" title="No rooms yet" body="Add rooms by property, then assign participants. Capacity is enforced." action={<Btn variant="primary" icon="plus" perm="experiences.write" onClick={() => setAdding(true)}>Add room</Btn>} /></div>
      : <div className="grid g-main" style={{ alignItems: 'start' }}>
        <div className="col gap16">{props.map(prop => { const rooms = data.rooms.filter(r => r.property === prop); const used = rooms.reduce((a, r) => a + occupants(r).length, 0), cap = rooms.reduce((a, r) => a + r.capacity, 0); return <Panel key={prop} title={<span className="row gap8"><Icon name="bed" />{prop}</span>} sub={`${rooms.length} rooms · ${used} of ${cap} beds used`}>
          <div className="grid g3">{rooms.map(r => { const occ = occupants(r); const full = occ.length >= r.capacity; return <div key={r.id} style={{ border: '1px solid var(--line)', borderRadius: 8, padding: 10, background: 'var(--raised)' }}>
            <div className="row between"><span className="strong">{r.name}</span><Badge tone={full ? 'rust' : occ.length ? 'olive' : 'neutral'} plain>{occ.length}/{r.capacity}</Badge></div>
            {r.notes && <div className="xs faint mt4">{r.notes}</div>}
            <div className="col gap4 mt8">{occ.map(x => <div key={x.p.id} className="row gap8 small"><Avatar name={fullName(x.c)} /><span className="grow ellipsis">{fullName(x.c)}</span>{data.canWrite && <Btn size="xs" variant="ghost" icon="x" title={`Remove ${fullName(x.c)}`} onClick={() => unassign(x.p.id, r.id, fullName(x.c))} />}</div>)}
              {Array.from({ length: Math.max(0, r.capacity - occ.length) }).map((_, i) => <div key={i} className="row gap8 xs faint" style={{ height: 24 }}><span className="avatar" style={{ background: 'transparent', border: '1px dashed var(--line-2)' }} />Free bed</div>)}</div>
            {!full && data.canWrite && unassigned.length > 0 && <select className="select sm mt8" value="" aria-label={`Assign someone to ${r.name}`} onChange={ev => { const x = unassigned.find(u => u.p.id === ev.target.value); if (x) assign(x.p.id, r.id, fullName(x.c)) }}>
              <option value="">Assign someone…</option>{unassigned.map(x => <option key={x.p.id} value={x.p.id}>{fullName(x.c)}</option>)}</select>}
          </div> })}</div>
        </Panel> })}</div>
        <Panel title="Unassigned" sub={unassigned.length ? 'Pick a room for each person' : undefined} tight>
          {unassigned.length ? <div className="divide">{unassigned.map(x => <div key={x.p.id} className="list-row">
            <Avatar name={fullName(x.c)} /><span className="grow small ellipsis">{fullName(x.c)}{x.p.status === 'pending-payment' && <span className="faint xs"> · awaiting payment</span>}</span>
            <select className="select sm" style={{ width: 130 }} value="" disabled={!data.canWrite} aria-label={`Room for ${fullName(x.c)}`} onChange={ev => assign(x.p.id, ev.target.value, fullName(x.c))}>
              <option value="">Choose room</option>{data.rooms.map(r => { const n = occupants(r).length; return <option key={r.id} value={r.id} disabled={n >= r.capacity}>{r.name} ({n}/{r.capacity}){n >= r.capacity ? ' · full' : ''}</option> })}</select>
          </div>)}</div> : <div className="panel-b small faint row gap8"><Icon name="checkCircle" style={{ color: 'var(--ok)' }} />Everyone has a room.</div>}
        </Panel>
      </div>}
    {adding && <AddRoomModal e={e} props={props} onClose={() => setAdding(false)} />}
  </div>
}

function AddRoomModal({ e, props, onClose }: { e: Experience; props: string[]; onClose: () => void }) {
  const [f, setF] = useState({ property: props[0] ?? `${e.destination.split(',')[0]} hotel (demo)`, name: '', capacity: '2' })
  const ok = f.property.trim() && f.name.trim() && Number(f.capacity) > 0
  const save = () => { if (!ok) return; if (attempt(() => { experiences.addRoom(e.id, f.property.trim(), f.name.trim(), Math.round(Number(f.capacity))); return true }, `${f.name} added`)) onClose() }
  return <Modal open onClose={onClose} title="Add room" sub="Fictional records only." footer={<><Btn onClick={onClose}>Cancel</Btn><Btn variant="primary" disabled={!ok} perm="experiences.write" onClick={save}>Add room</Btn></>}>
    <div className="form-grid">
      <Field label="Property" className="full"><input className="input" list="xp-props" value={f.property} onChange={ev => setF({ ...f, property: ev.target.value })} /><datalist id="xp-props">{props.map(p => <option key={p} value={p} />)}</datalist></Field>
      <Field label="Room name"><input className="input" data-autofocus value={f.name} placeholder="e.g. Room 6" onChange={ev => setF({ ...f, name: ev.target.value })} onKeyDown={ev => { if (ev.key === 'Enter') save() }} /></Field>
      <Field label="Beds"><input className="input" type="number" min={1} max={8} value={f.capacity} onChange={ev => setF({ ...f, capacity: ev.target.value })} /></Field>
    </div>
  </Modal>
}
