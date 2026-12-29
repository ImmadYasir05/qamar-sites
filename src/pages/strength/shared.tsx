// Helpers shared by the Strength, check-in and coaching pages (and reused by Football and Academy).
import { useMemo, useState } from 'react'
import type { DB, Session, Contact } from '@/data/types'
import { Avatar, SearchInput } from '@/ui/kit'
import { dateInTz, fmtDate, fullName, timeInTz } from '@/lib/format'
import { useDB } from '@/data/db'
import { programmes } from '@/services'

export const MASJID_IDS = ['loc_mic', 'loc_mas', 'loc_mcl', 'loc_dah']
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const locName = (d: DB, id?: string) => d.locations.find(l => l.id === id)?.name ?? 'No location'
export const sessionDay = (s: Session) => dateInTz(s.start)
export const sessionTime = (s: Session) => `${timeInTz(s.start)}–${timeInTz(s.end)}`
export const sessionWhen = (s: Session) => `${fmtDate(sessionDay(s), { weekday: true })} · ${sessionTime(s)}`
export const isPast = (s: Session) => s.end < new Date().toISOString()
export const isLive = (s: Session) => { const n = new Date().toISOString(); return s.start <= n && n < s.end }
export const fajrSessions = (d: DB) => d.sessions.filter(s => s.kind === 'fajr').sort((a, b) => a.start.localeCompare(b.start))
export const contactOf = (d: DB, id?: string) => d.contacts.find(c => c.id === id)

/** A compact contact picker used in modals (sell a pass, grant access, add a coaching client). */
export function ContactPicker({ value, onChange, placeholder = 'Search by name, email or phone', filter }: { value?: string; onChange: (id: string | undefined) => void; placeholder?: string; filter?: (c: Contact) => boolean }) {
  const [q, setQ] = useState('')
  const picked = useDB(d => d.contacts.find(c => c.id === value), [value])
  const hits = useMemo(() => programmes.memberLookup(q).filter(c => !filter || filter(c)), [q, filter])
  if (picked) return <div className="row" style={{ padding: '6px 8px', border: '1px solid var(--line-2)', borderRadius: 7, background: 'var(--raised)' }}>
    <Avatar name={fullName(picked)} /><div className="grow"><div className="strong">{fullName(picked)}</div><div className="xs faint ellipsis">{picked.email}</div></div>
    <button className="btn ghost xs" onClick={() => { onChange(undefined); setQ('') }}>Change</button>
  </div>
  return <div>
    <SearchInput value={q} onChange={setQ} placeholder={placeholder} autoFocus />
    {q.trim().length >= 2 && <div className="divide mt4" style={{ border: '1px solid var(--line)', borderRadius: 7, maxHeight: 220, overflowY: 'auto' }}>
      {hits.map(c => <button key={c.id} className="list-row" style={{ width: '100%', border: 0, background: 'none', textAlign: 'left' }} onClick={() => onChange(c.id)}>
        <Avatar name={fullName(c)} /><div className="grow"><div className="strong">{fullName(c)}</div><div className="xs faint ellipsis">{c.email}{c.phone ? ` · ${c.phone}` : ''}</div></div>
      </button>)}
      {!hits.length && <div className="small faint" style={{ padding: 10 }}>No matching contacts.</div>}
    </div>}
  </div>
}
