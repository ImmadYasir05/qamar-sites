// Multi-step creation wizard for retreats and events. Creates a draft through experiences.createExperience.
import { useMemo, useState } from 'react'
import type { DivisionId, ExperienceType } from '@/data/types'
import { useDB, getDB } from '@/data/db'
import { experiences } from '@/services'
import { Btn, Callout, Field, Modal, Switch, UserSelect, attempt, Badge, A, KV, Verified } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { navigate } from '@/lib/router'
import { addDays, diffDays, fmtMoney, fmtRange, fmtDate, today, cx } from '@/lib/format'
import { TZ_OPTIONS, TYPE_LABEL, tzLabel, MoneyInput, parseMoney, FacilitatorPicker, clock } from './shared'

const DIVS: { id: DivisionId; name: string }[] = [{ id: 'soul', name: 'Sahra & Soul' }, { id: 'strength', name: 'Sahra & Strength' }, { id: 'strikers', name: 'Soul Strikers FC' }, { id: 'academy', name: 'Sahra Academy' }]
const RETREAT_CATS = ['International retreat', 'Volunteer retreat', 'Spiritual journey', 'Weekend retreat', 'Day retreat', 'Teaching retreat']
const EVENT_CATS = ['Community walk', 'Workshop', 'Community', 'Day retreat', 'Halaqa', 'Fundraiser']
type Step = 'basics' | 'dates' | 'pricing' | 'story' | 'review'
const STEPS: { id: Step; label: string }[] = [{ id: 'basics', label: 'Basics' }, { id: 'dates', label: 'Dates & capacity' }, { id: 'pricing', label: 'Pricing' }, { id: 'story', label: 'Description' }, { id: 'review', label: 'Review' }]

export function NewExperienceWizard({ type, onClose }: { type: ExperienceType; onClose: () => void }) {
  const isEvent = type === 'event'
  const me = getDB().settings.currentUserId
  const locations = useDB(d => d.locations)
  const [step, setStep] = useState<Step>('basics')
  const [seen, setSeen] = useState<Step[]>(['basics'])
  const [tried, setTried] = useState(false)
  const start0 = addDays(today(), isEvent ? 21 : 90)
  const [f, setF] = useState({
    title: '', division: (type === 'academy' ? 'academy' : 'soul') as DivisionId, category: isEvent ? 'Workshop' : 'International retreat', destination: '', locationId: '', timezone: isEvent ? 'America/New_York' : 'Asia/Dhaka',
    startDate: start0, endDate: isEvent ? start0 : addDays(start0, 7), startTime: isEvent ? '18:30' : '', endTime: isEvent ? '20:30' : '',
    capacity: isEvent ? '40' : '16', applicationRequired: !isEvent, applicationDeadline: isEvent ? '' : addDays(start0, -45), waitlistEnabled: true,
    isFree: false, price: isEvent ? '15' : '', deposit: '', summary: '', description: '', leadId: me, facilitatorIds: ['f_ameena'] as string[],
  })
  const set = (p: Partial<typeof f>) => setF(x => ({ ...x, ...p }))
  const errs: Record<Step, Record<string, string>> = {
    basics: { title: !f.title.trim() ? 'Give it a title' : '', destination: !f.destination.trim() ? 'Where is it?' : '' },
    dates: {
      start: !f.startDate ? 'Required' : '', end: !f.endDate ? 'Required' : f.endDate < f.startDate ? 'Ends before it starts' : '',
      capacity: !(Number(f.capacity) > 0) ? 'Enter at least 1' : '',
      deadline: f.applicationRequired && !f.applicationDeadline ? 'Set a deadline (you can change it later)' : f.applicationRequired && f.applicationDeadline > f.startDate ? 'Deadline is after the start date' : '',
      time: isEvent && f.startTime && f.endTime && f.endTime <= f.startTime && f.startDate === f.endDate ? 'End time is before the start time' : '',
    },
    pricing: {
      price: !f.isFree && !(Number(f.price) > 0) ? 'Enter a price or mark it free' : '',
      deposit: !f.isFree && f.deposit && Number(f.deposit) >= Number(f.price) ? 'Deposit should be less than the price' : '',
    },
    story: { summary: !f.summary.trim() ? 'A one-line summary is used on listings' : '' },
    review: {},
  }
  const stepOk = (s: Step) => !Object.values(errs[s]).some(Boolean)
  const idx = STEPS.findIndex(s => s.id === step)
  const go = (s: Step) => { setStep(s); setTried(false); setSeen(x => x.includes(s) ? x : [...x, s]) }
  const next = () => { if (!stepOk(step)) { setTried(true); return } go(STEPS[idx + 1].id) }
  const err = (k: string) => tried ? errs[step][k] || undefined : undefined
  const conflicts = useDB(d => f.startDate && f.endDate && f.endDate >= f.startDate ? experiences.conflicts({ start: f.startDate, end: f.endDate, leadId: f.leadId, locationId: f.locationId || undefined }, d) : [], [f.startDate, f.endDate, f.leadId, f.locationId])
  const leadName = useDB(d => d.users.find(u => u.id === f.leadId)?.name ?? 'Unassigned', [f.leadId])
  const facNames = useDB(d => f.facilitatorIds.map(id => d.facilitators.find(x => x.id === id)?.name).filter(Boolean).join(', '), [f.facilitatorIds.join()])
  const nights = f.startDate && f.endDate ? diffDays(f.endDate, f.startDate) : 0
  const price = parseMoney(f.price, 'USD'), deposit = parseMoney(f.deposit, 'USD')
  const allOk = STEPS.every(s => stepOk(s.id))
  const tzList = TZ_OPTIONS
  const locs = useMemo(() => locations.filter(l => l.kind !== 'online' || isEvent), [locations, isEvent])

  const create = () => {
    if (!allOk) { const bad = STEPS.find(s => !stepOk(s.id))!; go(bad.id); setTried(true); return }
    const e = attempt(() => experiences.createExperience({
      type, division: f.division, title: f.title.trim(), status: 'draft', category: f.category, destination: f.destination.trim(), locationId: f.locationId || undefined, timezone: f.timezone,
      startDate: f.startDate, endDate: f.endDate, startTime: isEvent ? f.startTime || undefined : undefined, endTime: isEvent ? f.endTime || undefined : undefined,
      capacity: Math.round(Number(f.capacity)), applicationRequired: f.applicationRequired, applicationDeadline: f.applicationRequired ? f.applicationDeadline : undefined,
      price: f.isFree ? undefined : price, deposit: f.isFree ? undefined : deposit, isFree: f.isFree, waitlistEnabled: f.waitlistEnabled,
      summary: f.summary.trim(), description: f.description.trim(), facilitatorIds: f.facilitatorIds, leadId: f.leadId,
    }), r => `${r.title} created as a draft`)
    if (e) { onClose(); navigate(`/experiences/${e.id}`) }
  }

  const noun = isEvent ? 'event' : type === 'academy' ? 'Academy experience' : 'retreat'
  return <Modal open onClose={onClose} size="wide" title={`New ${noun}`} sub={`Step ${idx + 1} of ${STEPS.length} · saved as a draft until you publish it`}
    footer={<>
      {idx > 0 && <Btn icon="chevronLeft" onClick={() => go(STEPS[idx - 1].id)}>Back</Btn>}
      <span className="grow" />
      <Btn variant="ghost" onClick={onClose}>Cancel</Btn>
      {step !== 'review' ? <Btn variant="primary" iconRight="chevron" onClick={next}>Continue</Btn> : <Btn variant="primary" icon="check" perm="experiences.write" onClick={create}>Create draft {noun}</Btn>}
    </>}>
    <div className="xp-steps" role="tablist" aria-label="Steps">
      {STEPS.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={s.id === step} className={cx(s.id === step && 'on', i < idx && 'done')} disabled={!seen.includes(s.id)} onClick={() => go(s.id)}><i />{s.label}</button>)}
    </div>

    {step === 'basics' && <div className="form-grid">
      <Field label="Title" className="full" error={err('title')}><input className="input" data-autofocus value={f.title} placeholder={isEvent ? 'e.g. Ramadan Prep Circle' : 'e.g. Rooted & Rising: Malaysia'} onChange={e => set({ title: e.target.value })} /></Field>
      <Field label="Division" hint={f.division === 'academy' || f.division === 'strikers' ? 'Offerings in this division are not yet confirmed by the founder.' : undefined}>
        <select className="select" value={f.division} onChange={e => set({ division: e.target.value as DivisionId })}>{DIVS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
      <Field label="Category"><select className="select" value={f.category} onChange={e => set({ category: e.target.value })}>{(isEvent ? EVENT_CATS : RETREAT_CATS).map(c => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Destination" error={err('destination')}><input className="input" value={f.destination} placeholder={isEvent ? 'e.g. Falls Church, VA' : "e.g. Cox's Bazar, Bangladesh"} onChange={e => set({ destination: e.target.value })} /></Field>
      <Field label="Venue" hint="Optional. Used to check clashes at the same place."><select className="select" value={f.locationId} onChange={e => set({ locationId: e.target.value })}><option value="">No saved venue</option>{locs.map(l => <option key={l.id} value={l.id}>{l.name}{l.city ? ` · ${l.city}` : ''}</option>)}</select></Field>
      <Field label="Local time zone" hint={<>Times on the itinerary and transport are shown in {tzLabel(f.timezone, f.startDate)}.</>} className="full">
        <select className="select" value={f.timezone} onChange={e => set({ timezone: e.target.value })}>{tzList.map(t => <option key={t.id} value={t.id}>{t.label} · {tzLabel(t.id, f.startDate)}</option>)}</select></Field>
      <Field label="Lead"><UserSelect className="select" value={f.leadId} allowEmpty={false} onChange={v => set({ leadId: v ?? me })} /></Field>
      <Field label="Facilitators" className="full"><FacilitatorPicker value={f.facilitatorIds} onChange={v => set({ facilitatorIds: v })} /></Field>
    </div>}

    {step === 'dates' && <div className="col gap16">
      <div className="form-grid">
        <Field label="Start date" error={err('start')}><input type="date" className="input" value={f.startDate} onChange={e => set({ startDate: e.target.value, endDate: f.endDate < e.target.value ? e.target.value : f.endDate })} /></Field>
        <Field label="End date" error={err('end')} hint={nights > 0 ? `${nights} night${nights === 1 ? '' : 's'}` : isEvent ? 'Same day' : undefined}><input type="date" className="input" value={f.endDate} min={f.startDate} onChange={e => set({ endDate: e.target.value })} /></Field>
        {isEvent && <><Field label="Start time" hint={tzLabel(f.timezone, f.startDate)} error={err('time')}><input type="time" className="input" value={f.startTime} onChange={e => set({ startTime: e.target.value })} /></Field>
          <Field label="End time"><input type="time" className="input" value={f.endTime} onChange={e => set({ endTime: e.target.value })} /></Field></>}
        <Field label="Capacity" error={err('capacity')} hint={isEvent ? 'Registrations beyond this go to the waitlist.' : 'An intentionally small group is the norm for retreats.'}><input type="number" min={1} className="input" value={f.capacity} onChange={e => set({ capacity: e.target.value })} /></Field>
        <div className="col gap12" style={{ justifyContent: 'flex-end' }}>
          <Switch checked={f.applicationRequired} onChange={v => set({ applicationRequired: v })} label="Application required" />
          <Switch checked={f.waitlistEnabled} onChange={v => set({ waitlistEnabled: v })} label="Waitlist when full" />
        </div>
        {f.applicationRequired && <Field label="Application deadline" error={err('deadline')} hint="Applications stay open until this date. Every decision is made by a person."><input type="date" className="input" value={f.applicationDeadline} max={f.startDate} onChange={e => set({ applicationDeadline: e.target.value })} /></Field>}
      </div>
      {conflicts.length > 0 ? <Callout tone="warn"><div className="strong">Possible clashes</div><div className="mt4">{leadName} or this venue is already committed on these dates:</div>
        <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{conflicts.map((c, i) => <li key={i}><A to={c.href} className="strong">{c.label}</A> <span className="faint">· {c.when.includes('T') ? fmtDate(c.when.slice(0, 10)) : c.when.replace(' to ', ' – ')}</span></li>)}</ul>
        <div className="mt4 faint xs">You can still create it; this is a warning, not a block.</div></Callout>
        : f.startDate && f.endDate >= f.startDate && <Callout tone="ok">No clashes with {leadName}'s other retreats{f.locationId ? ' or this venue' : ''} on {fmtRange(f.startDate, f.endDate)}.</Callout>}
    </div>}

    {step === 'pricing' && <div className="col gap16">
      <Switch checked={f.isFree} onChange={v => set({ isFree: v })} label={`This ${noun} is free`} />
      {!f.isFree && <div className="form-grid">
        <Field label="Price per person" error={err('price')}><MoneyInput currency="USD" value={f.price} onChange={v => set({ price: v })} invalid={!!err('price')} /></Field>
        <Field label="Deposit" error={err('deposit')} hint="Optional. Collected on acceptance; the balance follows in instalments."><MoneyInput currency="USD" value={f.deposit} onChange={v => set({ deposit: v })} /></Field>
      </div>}
      <Callout tone="info">Prices here are demonstration values. The public site does not publish retreat prices, so nothing entered here is shown to the public until the founder confirms it. Payment links need the approved Stripe integration.</Callout>
      {!f.isFree && price && deposit && <div className="small muted">Balance after deposit: <span className="strong tnum">{fmtMoney({ amount: price.amount - deposit.amount, currency: 'USD' })}</span>, usually split into two instalments before departure.</div>}
    </div>}

    {step === 'story' && <div className="form-grid">
      <Field label="Summary" className="full" error={err('summary')} hint={`${f.summary.length}/200 · used on listings, cards and emails`}><textarea className="textarea" style={{ minHeight: 60 }} maxLength={200} value={f.summary} onChange={e => set({ summary: e.target.value })} placeholder="One or two sentences that capture the experience." /></Field>
      <Field label="Description" className="full" hint="The full story for the detail page. You can refine it later in the website editor."><textarea className="textarea" style={{ minHeight: 160 }} value={f.description} onChange={e => set({ description: e.target.value })} /></Field>
    </div>}

    {step === 'review' && <div className="col gap16">
      <div className="row wrap gap8"><Badge tone="neutral">Draft</Badge><Badge tone="info" plain>{TYPE_LABEL[type]}</Badge><Verified v={{ verified: false, fields: [], note: 'New records are demonstration data until checked against the live site.' }} compact /></div>
      <div className="panel"><div className="panel-b">
        <div className="strong" style={{ fontSize: 15 }}>{f.title || 'Untitled'}</div>
        <div className="small muted mt4">{f.summary}</div>
        <div className="mt12"><KV items={[
          ['Division', DIVS.find(d => d.id === f.division)?.name],
          ['Category', f.category],
          ['Destination', f.destination],
          ['Dates', <>{fmtRange(f.startDate, f.endDate)}{isEvent && f.startTime ? `, ${clock(f.startTime)}–${clock(f.endTime)}` : ''}</>],
          ['Local time', tzLabel(f.timezone, f.startDate)],
          ['Capacity', `${f.capacity} places${f.waitlistEnabled ? ' · waitlist on' : ''}`],
          ['Admission', f.applicationRequired ? `By application · closes ${fmtDate(f.applicationDeadline, { year: true })}` : 'Open registration'],
          ['Price', f.isFree ? 'Free' : <>{fmtMoney(price)}{deposit ? ` · ${fmtMoney(deposit)} deposit` : ''} <span className="faint xs">(demo)</span></>],
          ['Lead', leadName],
          ['Facilitators', facNames || '—'],
        ]} /></div>
      </div></div>
      {conflicts.length > 0 && <Callout tone="warn">{conflicts.length} possible clash{conflicts.length === 1 ? '' : 'es'} on these dates: {conflicts.map(c => c.label).join(', ')}.</Callout>}
      <div className="row gap8 small muted"><Icon name="info" />A linked website entry is created as a draft at the same time. Nothing is published to sahraandsoul.com.</div>
    </div>}
  </Modal>
}
