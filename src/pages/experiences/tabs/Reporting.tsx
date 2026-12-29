import type { Experience } from '@/data/types'
import { useDB } from '@/data/db'
import { experiences, finance, core } from '@/services'
import { Btn, Panel, Capacity, Empty, toast } from '@/ui/kit'
import { HBars, Funnel, BarChart, Legend } from '@/ui/charts'
import { csv, download, fmtMoney, fmtPct, fmtDateTime, major } from '@/lib/format'

const SOURCE_LABEL: Record<string, string> = { website: 'Website', jotform: 'Jotform (import)', 'google-forms': 'Google Forms (import)', manual: 'Added by team', 'demo-public-form': 'Website (demo form)' }

export function ReportingTab({ e }: { e: Experience }) {
  const isEvent = e.type === 'event'
  const data = useDB(d => {
    const fill = experiences.fill(e, d)
    const apps = d.applications.filter(a => a.experienceId === e.id)
    const pars = d.participants.filter(p => p.experienceId === e.id)
    const active = pars.filter(p => p.status !== 'cancelled')
    const regs = d.registrations.filter(r => r.experienceId === e.id)
    const att = d.attendance.filter(a => a.experienceId === e.id)
    const items = active.flatMap(p => p.checklist)
    const labels = [...new Set(items.map(i => i.label))]
    const sources = Object.entries(apps.reduce<Record<string, number>>((a, x) => { a[x.source] = (a[x.source] ?? 0) + 1; return a }, {})).sort((a, b) => b[1] - a[1])
    return {
      fill, apps, pars, active, regs, att, sources,
      checklist: labels.map(l => ({ label: l, done: items.filter(i => i.label === l && i.done).length, total: items.filter(i => i.label === l).length })),
      fin: core.can('finance.read', d) ? finance.experienceFinance(e.id, d) : null,
      exportRows: (isEvent ? regs.filter(r => r.status !== 'cancelled').map(r => { const c = d.contacts.find(x => x.id === r.contactId); return [c?.firstName ?? '', c?.lastName ?? '', c?.email ?? '', c?.city ?? '', r.status, att.some(a => a.contactId === r.contactId) ? 'yes' : 'no'] })
        : active.map(p => { const c = d.contacts.find(x => x.id === p.contactId); const inv = d.invoices.find(i => i.experienceId === e.id && i.contactId === p.contactId); return [c?.firstName ?? '', c?.lastName ?? '', c?.email ?? '', c?.city ?? '', p.status, `${p.checklist.filter(i => i.done).length}/${p.checklist.length}`, inv ? finance.invoiceStatus(inv, d) : 'no invoice', d.rooms.find(r => r.id === p.roomId)?.name ?? '', p.status === 'attended' || att.some(a => a.contactId === p.contactId) ? 'yes' : 'no'] })),
    }
  }, [e.id])
  const completed = experiences.phase(e) === 'completed'
  const exportCsv = () => {
    if (!core.can('contacts.export')) { toast('Your role cannot export people (needs contacts.export).', { tone: 'bad' }); return }
    const head = isEvent ? ['First name', 'Last name', 'Email (fictional)', 'City', 'Registration', 'Checked in'] : ['First name', 'Last name', 'Email (fictional)', 'City', 'Status', 'Checklist', 'Payment', 'Room', 'Attended']
    download(`${e.slug}-${isEvent ? 'registrations' : 'participants'}.csv`, csv([head, ...data.exportRows]))
    toast(`Exported ${data.exportRows.length} rows (fictional data)`)
  }
  const { fill, fin } = data
  const occupancy = fill.capacity ? fill.taken / fill.capacity : 0
  const attendedN = isEvent ? data.att.length : data.pars.filter(p => p.status === 'attended').length + data.att.filter(a => !data.pars.some(p => p.contactId === a.contactId && p.status === 'attended')).length
  const base = isEvent ? data.regs.filter(r => r.status === 'registered').length : data.active.length

  return <div className="col gap16">
    <div className="row wrap gap8"><span className="small muted">Every figure is computed from the demo records for this {isEvent ? 'event' : 'retreat'}. Money is converted to USD at demo rates.</span><span className="grow" /><Btn size="sm" icon="download" perm="contacts.export" onClick={exportCsv} disabled={!data.exportRows.length}>Export {isEvent ? 'registrations' : 'participants'} CSV</Btn></div>
    <div className="grid g2">
      <Panel title="Occupancy" sub={`${fill.taken} of ${fill.capacity} places · ${fmtPct(occupancy)}`}>
        <Capacity taken={fill.taken} capacity={fill.capacity} />
        <div className="grid g3 mt16">
          <div><div className="xs faint">{isEvent ? 'Registered' : 'Participants'}</div><div className="strong tnum" style={{ fontSize: 18 }}>{fill.taken}</div></div>
          <div><div className="xs faint">Waitlist</div><div className="strong tnum" style={{ fontSize: 18 }}>{fill.waitlist}</div></div>
          <div><div className="xs faint">{completed || isEvent ? 'Attended' : 'Cancelled'}</div><div className="strong tnum" style={{ fontSize: 18 }}>{completed || isEvent ? attendedN : data.pars.filter(p => p.status === 'cancelled').length}</div></div>
        </div>
      </Panel>
      <Panel title={isEvent ? 'Registration funnel' : 'Application conversion'} sub={isEvent ? 'Registered to checked in' : 'From application to confirmed place'}>
        {isEvent ? <Funnel steps={[{ label: 'Registrations (incl. waitlist and cancelled)', value: data.regs.length }, { label: 'Registered', value: data.regs.filter(r => r.status === 'registered').length }, { label: 'Checked in', value: data.att.length }]} />
          : data.apps.length ? <Funnel steps={[
            { label: 'Applied', value: data.apps.length },
            { label: 'Reviewed', value: data.apps.filter(a => a.status !== 'new').length },
            { label: 'Accepted', value: data.apps.filter(a => a.status === 'accepted').length },
            { label: 'Confirmed (paid deposit)', value: data.active.filter(p => p.status === 'confirmed' || p.status === 'attended').length },
          ]} /> : <div className="small faint">No applications recorded for this experience.</div>}
      </Panel>
      {!isEvent && <Panel title="Preparation checklist completion" sub="Across active participants">
        {data.checklist.length ? <HBars rows={data.checklist.map(c => ({ label: c.label, value: c.total ? Math.round(c.done / c.total * 100) : 0, note: `${c.done}/${c.total}`, color: c.done === c.total ? 'var(--ok)' : undefined }))} max={100} fmt={n => `${n}%`} /> : <div className="small faint">No checklists yet.</div>}
      </Panel>}
      <Panel title="Revenue and cost" sub="USD at demo rates">
        {!fin ? <div className="small faint">Hidden for your role (needs finance.read).</div> : fin.billedRc.amount || fin.costForecast.amount || fin.received.amount ? <>
          <BarChart labels={['Revenue', 'Cost']} height={180} stacked={false} fmt={n => fmtMoney({ amount: n * 100, currency: 'USD' }, { compact: true, noCents: true })}
            series={[{ key: 'a', label: 'Billed / forecast', color: 'color-mix(in srgb, var(--olive) 45%, var(--surface-3))', values: [major(fin.billedRc), major(fin.costForecast)] }, { key: 'b', label: 'Received / actual', color: 'var(--olive)', values: [major(fin.received), major(fin.costActual)] }]} />
          <div className="row between mt8"><Legend series={[{ label: 'Billed / forecast', color: 'color-mix(in srgb, var(--olive) 45%, var(--surface-3))' }, { label: 'Received / actual', color: 'var(--olive)' }]} /><span className="small">Projected margin <span className="strong tnum" style={{ color: fin.projectedMargin.amount < 0 ? 'var(--bad)' : undefined }}>{fmtMoney(fin.projectedMargin, { noCents: true })}</span></span></div>
        </> : <Empty icon="coins" title="No financial data yet" />}
      </Panel>
      {!isEvent && data.sources.length > 0 && <Panel title="Where applications came from">
        <HBars rows={data.sources.map(([s, n]) => ({ label: SOURCE_LABEL[s] ?? s, value: n }))} />
      </Panel>}
      {(completed || isEvent) && <Panel title="Attendance" sub={completed ? 'Recorded at the experience' : 'Check-ins so far'}>
        <div className="strong tnum" style={{ fontSize: 22 }}>{attendedN}<span className="faint" style={{ fontSize: 14 }}> / {base}</span></div>
        <div className="small muted">{base ? `${fmtPct(Math.min(1, attendedN / base))} of ${isEvent ? 'registered' : 'participants'} attended` : 'Nobody registered'}</div>
        {isEvent && data.att.length > 0 && <div className="xs faint mt8">Last check-in: {fmtDateTime(data.att.map(a => a.at).sort().at(-1)!)} ET</div>}
      </Panel>}
    </div>
  </div>
}
