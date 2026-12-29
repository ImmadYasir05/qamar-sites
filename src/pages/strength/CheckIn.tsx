// Fajr Move Club class check-in (Demo Scene 4). Mobile-first: one column, large touch targets, works at 390px.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PageProps } from '@/shell/routes'
import type { Attendance, ClassPass, Contact, PassType, Session } from '@/data/types'
import { PageHeader, Btn, Badge, Avatar, SearchInput, Callout, Progress, Verified, Empty, Simulated, attempt, confirm, toast } from '@/ui/kit'
import { Icon } from '@/ui/icons'
import { useDB, getDB } from '@/data/db'
import { programmes, core } from '@/services'
import { navigate } from '@/lib/router'
import { addDays, dateInTz, fmtDate, fmtMoney, fullName, relTime, timeInTz, today } from '@/lib/format'
import { fajrSessions, isLive, isPast, sessionTime } from './shared'

const CSS = `
.ci { max-width: 620px; margin: 0 auto; display: flex; flex-direction: column; gap: 12px }
.ci-card { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px }
.ci-card.flush { padding: 0; overflow: hidden }
.ci-h { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--line); font-weight: 600; font-size: 13px }
.ci-row { display: flex; align-items: center; gap: 12px; padding: 10px 16px; min-height: 62px; width: 100%; border: 0; background: none; text-align: left; color: inherit; font: inherit }
button.ci-row { cursor: pointer } button.ci-row:hover, button.ci-row:focus-visible { background: var(--surface-2) }
.ci-row + .ci-row { border-top: 1px solid var(--line) }
.ci-name { font-weight: 600; font-size: 14.5px; line-height: 1.3 }
.ci-sub { font-size: 12.5px; color: var(--text-2); margin-top: 1px }
.ci-search .input { height: 50px; font-size: 16px; padding-left: 40px; border-radius: 12px; background: var(--raised) }
.ci-search > svg { left: 14px !important; width: 18px !important; height: 18px !important }
.ci-search .btn.icon { right: 8px !important; height: 32px; width: 32px }
.btn.ci-btn { height: 52px; font-size: 15px; border-radius: 12px; width: 100%; justify-content: center; font-weight: 600 }
.btn.ci-tap { height: 40px; min-width: 92px; border-radius: 10px; justify-content: center }
.ci-sel { height: 46px !important; font-size: 15px; border-radius: 10px !important }
.ci-count { font-size: 30px; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums; line-height: 1 }
.ci-state { border-radius: 14px; padding: 18px 16px; border: 1px solid var(--line) }
.ci-state.ok { background: var(--ok-soft); border-color: color-mix(in srgb, var(--ok) 28%, transparent) }
.ci-state.info { background: var(--info-soft); border-color: color-mix(in srgb, var(--info) 25%, transparent) }
.ci-state.bad { background: var(--bad-soft); border-color: color-mix(in srgb, var(--bad) 25%, transparent) }
.ci-state.warn { background: var(--warn-soft); border-color: color-mix(in srgb, var(--warn) 25%, transparent) }
.ci-ico { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; flex: none }
.ci-ico svg { width: 22px; height: 22px }
.ci-ico.ok { background: var(--ok); color: var(--text-inv) } .ci-ico.bad { background: var(--bad); color: var(--text-inv) } .ci-ico.info { background: var(--info); color: var(--text-inv) } .ci-ico.warn { background: var(--warn); color: var(--text-inv) }
.ci-credits { display: flex; align-items: center; gap: 8px; font-variant-numeric: tabular-nums; font-size: 15px; font-weight: 600; margin-top: 12px }
.ci-credits s { color: var(--text-3); font-weight: 500; text-decoration: none }
.ci-kv { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; font-size: 13px; margin: 12px 0 0 }
.ci-kv dt { color: var(--text-3) } .ci-kv dd { margin: 0; font-weight: 550 }
.ci-actions { display: grid; gap: 8px; margin-top: 14px }
@media (min-width: 560px) { .ci-actions.two { grid-template-columns: 1fr 1fr } }
.ci-nav { display: grid; grid-template-columns: 46px minmax(0, 1fr) 46px; gap: 6px }
.ci-nav .btn { height: 46px; width: 46px; border-radius: 10px; justify-content: center }
.ci-plain { display: flex; align-items: center; gap: 12px; flex: 1; min-width: 0; border: 0; background: none; padding: 0; text-align: left; cursor: pointer; color: inherit; font: inherit }
`

type Result =
  | { kind: 'success'; contactId: string; attendanceId: string; passName: string; before: string; after: string; at: string; dropIn: boolean; sold?: boolean }
  | { kind: 'duplicate'; contactId: string; message: string }
  | { kind: 'no-pass'; contactId: string }
  | { kind: 'error'; contactId: string; message: string }

/** In-progress class, else the next one today or tomorrow, else the most recent. */
function pickDefault(list: Session[]) {
  const now = new Date().toISOString(), t = today(), tm = addDays(t, 1)
  const live = list.find(isLive)
  if (live) return live.id
  const next = list.find(s => s.start > now && [t, tm].includes(dateInTz(s.start)))
  if (next) return next.id
  const recent = [...list].reverse().find(s => s.start <= now)
  return (recent ?? list.find(s => s.start > now))?.id ?? ''
}
const endOfDayLabel = (iso: string) => fmtDate(dateInTz(new Date(new Date(iso).getTime() - 1000).toISOString()), { weekday: true })

export default function CheckIn({ params }: PageProps) {
  const fajr = useDB(d => fajrSessions(d))
  const scheduled = useMemo(() => fajr.filter(s => s.status === 'scheduled'), [fajr])
  const defaultId = useMemo(() => pickDefault(scheduled), [scheduled])
  const sessionId = params[0] || defaultId
  const session = useDB(d => d.sessions.find(s => s.id === sessionId), [sessionId])
  const canCheckIn = useDB(() => core.can('classes.checkin'))
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState<string | undefined>()
  const [result, setResult] = useState<Result | null>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  // bring the validation or result card into view (e.g. after a one-tap check-in from the roster)
  useEffect(() => { if (selected) cardRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }) }, [selected, result])

  // reset the flow when the class changes
  useEffect(() => { setSelected(undefined); setResult(null); setQ('') }, [sessionId])

  const options = useMemo(() => {
    const t = today(), from = addDays(t, -14), to = addDays(t, 21)
    return fajr.filter(s => { const day = dateInTz(s.start); return (day >= from && day <= to && s.status === 'scheduled') || s.id === sessionId })
  }, [fajr, sessionId])
  const locNames = useDB(d => Object.fromEntries(d.locations.map(l => [l.id, l.name])) as Record<string, string>)
  const idx = options.findIndex(s => s.id === sessionId)
  const go = (id?: string) => { if (id) navigate(`/strength/checkin/${id}`, { replace: true }) }

  const view = useDB(d => {
    if (!session) return null
    const att = d.attendance.filter(a => a.sessionId === session.id).sort((a, b) => b.at.localeCompare(a.at))
    const attended = new Set(att.map(a => a.contactId))
    const regs = d.registrations.filter(r => r.sessionId === session.id && r.status === 'registered')
    const waitlisted = d.registrations.filter(r => r.sessionId === session.id && r.status === 'waitlisted').length
    const notArrived = regs.filter(r => !attended.has(r.contactId)).map(r => {
      const c = d.contacts.find(x => x.id === r.contactId)
      const bp = programmes.bestPass(r.contactId, session, d)
      return { id: r.contactId, name: fullName(c), pass: bp ? `${programmes.passType(bp.passTypeId, d).name} · ${programmes.creditsLabel(bp)}` : '' }
    }).sort((a, b) => a.name.localeCompare(b.name))
    const checkedIn = att.map(a => {
      const c = d.contacts.find(x => x.id === a.contactId)
      const p = a.passId ? d.passes.find(x => x.id === a.passId) : undefined
      return { att: a, name: fullName(c), pass: p ? programmes.passType(p.passTypeId, d).name : 'Drop-in, no pass' }
    })
    return { checkedIn, notArrived, registered: regs.length, waitlisted, location: d.locations.find(l => l.id === session.locationId) }
  }, [session])

  const hits = useDB(d => {
    if (!session || q.trim().length < 2) return []
    return programmes.memberLookup(q, d).map(c => {
      const bp = programmes.bestPass(c.id, session, d)
      return { c, bp, label: bp ? `${programmes.passType(bp.passTypeId, d).name} · ${programmes.creditsLabel(bp)}` : 'No valid pass for this class', inClass: d.attendance.some(a => a.sessionId === session.id && a.contactId === c.id) }
    })
  }, [q, session])

  const member = useDB((d): MemberView | null => {
    if (!selected || !session) return null
    const c = d.contacts.find(x => x.id === selected)
    if (!c) return null
    const bp = programmes.bestPass(c.id, session, d)
    const latest = programmes.passesFor(c.id, d)[0]
    const reason = bp ? '' : latest ? programmes.isPassValidFor(latest, session, d).reason : 'No class pass on file.'
    const existing = d.attendance.find(a => a.sessionId === session.id && a.contactId === c.id)
    return { c, bp, latest, reason, existing, bpType: bp ? programmes.passType(bp.passTypeId, d) : undefined, latestType: latest ? programmes.passType(latest.passTypeId, d) : undefined }
  }, [selected, session])

  if (!session) return <>
    <PageHeader title="Check-in" crumbs={[{ label: 'Sahra & Strength', to: '/strength' }, { label: 'Check-in' }]} />
    <Empty icon="qr" title={params[0] ? 'Class not found' : 'No Fajr Move Club classes scheduled'} body="Choose a class from the Strength schedule." action={<Btn to="/strength?tab=classes">Open the class schedule</Btn>} />
  </>

  const cancelled = session.status === 'cancelled'
  const live = isLive(session), past = isPast(session)
  const inCount = view?.checkedIn.length ?? 0
  const capLeft = session.capacity - inCount

  const doCheckIn = (contactId: string, opts: { passId?: string; dropIn?: boolean } = {}, sold = false) => {
    setSelected(contactId)
    const d = getDB()
    const s = d.sessions.find(x => x.id === session.id)!
    const pass = opts.passId ? d.passes.find(p => p.id === opts.passId) : programmes.bestPass(contactId, s, d)
    const before = pass ? programmes.creditsLabel(pass) : ''
    try {
      const r = programmes.checkIn(contactId, session.id, opts)
      const used = r.passId ? getDB().passes.find(p => p.id === r.passId) : undefined
      const att = getDB().attendance.find(a => a.id === r.attendanceId)
      setResult({ kind: 'success', contactId, attendanceId: r.attendanceId, passName: used ? programmes.passType(used.passTypeId).name : 'Drop-in, no pass', before, after: r.creditsLeft, at: att?.at ?? new Date().toISOString(), dropIn: !r.passId, sold })
      setQ('')
    } catch (e) {
      if (e instanceof programmes.CheckInError) {
        if (e.code === 'duplicate') setResult({ kind: 'duplicate', contactId, message: e.message })
        else if (e.code === 'no-pass') setResult({ kind: 'no-pass', contactId })
        else setResult({ kind: 'error', contactId, message: e.message })
      } else toast((e as Error).message, { tone: 'bad' })
    }
  }
  const sellAndCheckIn = (contactId: string) => {
    const now = new Date().toISOString()
    // a daily pass starts now if the class is later today, otherwise on the class itself
    const start = now < session.start && dateInTz(now) === dateInTz(session.start) ? now : session.start
    const pid = attempt(() => programmes.sellPass(contactId, 'pt_daily', start))
    if (pid) doCheckIn(contactId, { passId: pid }, true)
  }
  const undo = (attendanceId: string, name: string) => {
    const ok = attempt(() => { programmes.undoCheckIn(attendanceId); return true }, `Check-in undone for ${name}. Credit returned.`)
    if (ok) setResult(r => r?.kind === 'success' && r.attendanceId === attendanceId ? null : r)
  }
  const nextPerson = () => { setSelected(undefined); setResult(null); setQ(''); setTimeout(() => searchRef.current?.querySelector('input')?.focus(), 30) }
  const pick = (id: string) => { setSelected(id); setResult(null); setQ('') }
  const daily = getDB().passTypes.find(p => p.id === 'pt_daily')

  return <>
    <style>{CSS}</style>
    <PageHeader title="Check-in" sub="Fajr Move Club · find a member, confirm their pass, check them in."
      crumbs={[{ label: 'Sahra & Strength', to: '/strength' }, { label: 'Classes', to: '/strength?tab=classes' }, { label: 'Check-in' }]}
      actions={<Btn size="sm" icon="list" to={`/strength?tab=classes&session=${session.id}`}>Class details</Btn>} />

    <div className="ci">
      {/* ---- class */}
      <div className="ci-card">
        <div className="ci-nav">
          <Btn icon="chevronLeft" title="Previous class" disabled={idx <= 0} onClick={() => go(options[idx - 1]?.id)} />
          <select className="select ci-sel" value={session.id} onChange={e => go(e.target.value)} aria-label="Choose class">
            {options.map(s => { const day = dateInTz(s.start); return <option key={s.id} value={s.id}>{day === today() ? 'Today' : fmtDate(day, { weekday: true })} · {locNames[s.locationId ?? ''] ?? 'Class'} · {timeInTz(s.start)}{s.status === 'cancelled' ? ' (cancelled)' : ''}</option> })}
          </select>
          <Btn icon="chevron" title="Next class" disabled={idx < 0 || idx >= options.length - 1} onClick={() => go(options[idx + 1]?.id)} />
        </div>
        <div className="row mt12" style={{ alignItems: 'flex-start' }}>
          <div className="grow">
            <div className="strong" style={{ fontSize: 16 }}>{view?.location?.name ?? 'Location to be confirmed'}</div>
            <div className="small muted">{fmtDate(dateInTz(session.start), { weekday: true, year: true })} · {sessionTime(session)}</div>
            <div className="xs faint">Class follows Fajr; iqama varies by masjid.</div>
            <div className="row wrap mt8 gap4">
              {cancelled ? <Badge tone="bad">Cancelled</Badge> : live ? <Badge tone="ok">In progress</Badge> : past ? <Badge>Ended {relTime(session.end)}</Badge> : <Badge tone="info">Starts {relTime(session.start)}</Badge>}
              <Verified compact v={{ verified: session.verified, fields: ['date', 'location'], source: 'sahraandsoul.com/fajrmoveclub', checkedAt: '2026-12-29T15:00:00.000Z', note: session.notes }} />
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="ci-count">{inCount}<span className="faint" style={{ fontSize: 17, fontWeight: 500 }}> / {session.capacity}</span></div>
            <div className="xs faint mt4">checked in</div>
          </div>
        </div>
        <div className="mt12"><Progress value={inCount} max={session.capacity} tone={capLeft <= 0 ? 'rust' : capLeft <= 3 ? 'warn' : undefined} /></div>
        <div className="row between xs faint mt4"><span>{view?.registered ?? 0} registered{view?.waitlisted ? ` · ${view.waitlisted} waitlisted` : ''}</span><span>{capLeft > 0 ? `${capLeft} places left` : 'At capacity'}</span></div>
      </div>

      {cancelled && <Callout tone="bad">This class was cancelled. Check-in is closed.</Callout>}
      {!canCheckIn && <Callout tone="info"><strong>View only.</strong> Your role can see the roster but can't check people in (needs classes.checkin).</Callout>}

      {/* ---- lookup */}
      <div data-guide="checkin-search" ref={searchRef}>
        <SearchInput className="ci-search" value={q} onChange={v => { setQ(v); if (v) { setSelected(undefined); setResult(null) } }} placeholder="Name, email or phone" />
      </div>

      {q.trim().length >= 2 && <div className="ci-card flush" role="listbox" aria-label="Matching members">
        {hits.map(h => <button key={h.c.id} className="ci-row" onClick={() => pick(h.c.id)} role="option" aria-selected={false}>
          <Avatar name={fullName(h.c)} size="lg" />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="ci-name ellipsis">{fullName(h.c)}</div>
            <div className="ci-sub ellipsis">{h.label}</div>
          </div>
          {h.inClass ? <Badge tone="ok">Checked in</Badge> : h.bp ? <span className="verified"><Icon name="checkCircle" />Valid</span> : <span className="unverified"><Icon name="warn" />No pass</span>}
          <Icon name="chevron" />
        </button>)}
        {!hits.length && <div className="ci-row"><div className="grow"><div className="ci-name">No member found</div><div className="ci-sub">Search by first or last name, email or phone digits. New people are added from Community.</div></div></div>}
      </div>}
      {q.trim().length === 1 && <div className="xs faint" style={{ paddingLeft: 4 }}>Keep typing…</div>}

      {/* ---- validation + result */}
      {member && !q && <div ref={cardRef} style={{ scrollMarginTop: 70 }}><MemberCard
        member={member} result={result && result.contactId === member.c.id ? result : null}
        disabled={cancelled || !canCheckIn} dailyPrice={daily ? fmtMoney(daily.price) : '$20'}
        onCheckIn={() => doCheckIn(member.c.id)} onSell={() => sellAndCheckIn(member.c.id)} onDropIn={() => doCheckIn(member.c.id, { dropIn: true })}
        onUndo={id => undo(id, fullName(member.c))} onNext={nextPerson} /></div>}

      {/* ---- roster */}
      <div className="ci-card flush">
        <div className="ci-h"><Icon name="checks" /><span className="grow">Checked in</span><span className="faint tnum">{inCount}</span></div>
        {view?.checkedIn.map(r => <div key={r.att.id} className="ci-row">
          <Avatar name={r.name} size="lg" />
          <div className="grow" style={{ minWidth: 0 }}><div className="ci-name ellipsis">{r.name}</div><div className="ci-sub ellipsis">{timeInTz(r.att.at)} · {r.pass}</div></div>
          <Btn variant="ghost" icon="undo" title={`Undo check-in for ${r.name}`} perm="classes.checkin" onClick={async () => { if (await confirm({ title: `Undo check-in for ${r.name}?`, body: 'The attendance record is removed and any class credit goes back on their pass.', confirmLabel: 'Undo check-in' })) undo(r.att.id, r.name) }} />
        </div>)}
        {!inCount && <div className="ci-row"><span className="faint small">Nobody checked in yet.</span></div>}
      </div>

      <div className="ci-card flush">
        <div className="ci-h"><Icon name="people" /><span className="grow">Registered, not arrived</span><span className="faint tnum">{view?.notArrived.length ?? 0}</span></div>
        {view?.notArrived.map(r => <div key={r.id} className="ci-row">
          <button className="ci-plain" onClick={() => pick(r.id)} title={`Review ${r.name}'s pass`}>
            <Avatar name={r.name} size="lg" />
            <div className="grow" style={{ minWidth: 0 }}><div className="ci-name ellipsis">{r.name}</div><div className="ci-sub ellipsis">{r.pass || <span style={{ color: 'var(--warn)' }}>No valid pass for this class</span>}</div></div>
          </button>
          <Btn className="ci-tap" variant={r.pass ? 'primary' : 'default'} perm="classes.checkin" disabled={cancelled} onClick={() => doCheckIn(r.id)}>Check in</Btn>
        </div>)}
        {!view?.notArrived.length && <div className="ci-row"><span className="faint small">{view?.registered ? 'Everyone registered has arrived.' : 'No advance registrations. Walk-ins are checked in from search.'}</span></div>}
      </div>
      <div className="xs faint" style={{ textAlign: 'center', padding: '4px 0 12px' }}>Each person can be checked in once per class, so a credit is never used twice. Pass sales here are simulated; no card is charged.</div>
    </div>
  </>
}

type MemberView = { c: Contact; bp?: ClassPass; latest?: ClassPass; reason: string; existing?: Attendance; bpType?: PassType; latestType?: PassType }

function MemberCard({ member, result, disabled, dailyPrice, onCheckIn, onSell, onDropIn, onUndo, onNext }: { member: MemberView; result: Result | null; disabled: boolean; dailyPrice: string; onCheckIn: () => void; onSell: () => void; onDropIn: () => void; onUndo: (attendanceId: string) => void; onNext: () => void }) {
  const name = fullName(member.c)
  const head = <div className="row" style={{ gap: 12 }}>
    <Avatar name={name} size="lg" />
    <div className="grow" style={{ minWidth: 0 }}><div className="ci-name ellipsis" style={{ fontSize: 16 }}>{name}</div><div className="ci-sub ellipsis">{member.c.email}</div></div>
    <Btn variant="ghost" size="sm" icon="x" title="Clear selection" onClick={onNext} />
  </div>
  const sellActions = <div className="ci-actions">
    <Btn className="ci-btn" variant="primary" icon="wallet" perm="classes.checkin" disabled={disabled} onClick={onSell}>Sell daily pass ({dailyPrice}, simulated)</Btn>
    <Btn className="ci-btn" icon="user" perm="classes.checkin" disabled={disabled} onClick={onDropIn}>Record drop-in without pass</Btn>
  </div>

  if (result?.kind === 'success') return <div className="ci-state ok" role="status" aria-live="polite">
    <div className="row" style={{ gap: 12 }}>
      <span className="ci-ico ok"><Icon name="check" /></span>
      <div className="grow" style={{ minWidth: 0 }}><div className="ci-name" style={{ fontSize: 16 }}>{name} is checked in</div><div className="ci-sub">at {timeInTz(result.at)} · {result.passName}</div></div>
    </div>
    {result.dropIn
      ? <div className="ci-credits">Drop-in recorded <span className="faint small" style={{ fontWeight: 400 }}>· no pass credit used</span></div>
      : result.before && result.before !== 'Unlimited'
        ? <div className="ci-credits" aria-label={`${result.before}, now ${result.after}`}><s>{result.before}</s><Icon name="chevron" size={14} /><span>{result.after}</span></div>
        : <div className="ci-credits">Unlimited <span className="faint small" style={{ fontWeight: 400 }}>· no credit deducted</span></div>}
    {result.sold && <div className="row wrap mt8 small"><Simulated>Simulated sale · no card charged</Simulated><span className="muted">Daily class pass {dailyPrice}. Confirmation email is a preview, not sent.</span></div>}
    <div className="ci-actions two">
      <Btn className="ci-btn" variant="primary" icon="search" onClick={onNext}>Next person</Btn>
      <Btn className="ci-btn" icon="undo" perm="classes.checkin" onClick={() => onUndo(result.attendanceId)}>Undo</Btn>
    </div>
  </div>

  if (result?.kind === 'duplicate' || member.existing) {
    const p = member.existing?.passId ? getDB().passes.find(x => x.id === member.existing!.passId) : undefined
    return <div className="ci-state info" role="status">
      <div className="row" style={{ gap: 12 }}>
        <span className="ci-ico info"><Icon name="checks" /></span>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="ci-name" style={{ fontSize: 16 }}>Already checked in · no second credit used</div>
          <div className="ci-sub">{name}{member.existing ? ` checked in at ${timeInTz(member.existing.at)}` : ''}{p ? ` · ${programmes.creditsLabel(p)}` : member.existing ? ' · drop-in' : ''}</div>
        </div>
      </div>
      <div className="ci-actions two">
        <Btn className="ci-btn" variant="primary" icon="search" onClick={onNext}>Next person</Btn>
        {member.existing && <Btn className="ci-btn" icon="undo" perm="classes.checkin" onClick={() => onUndo(member.existing!.id)}>Undo check-in</Btn>}
      </div>
    </div>
  }

  if (result?.kind === 'no-pass') return <div className="ci-state warn" role="status">
    {head}
    <div className="row mt12" style={{ gap: 10, alignItems: 'flex-start' }}>
      <Icon name="warn" size={18} />
      <div className="grow"><div className="strong">No valid pass for this class</div><div className="small muted">{member.reason}</div></div>
    </div>
    {sellActions}
    <div className="xs faint mt8">The sale is a simulated record. A real sale would go through Stripe Checkout and a verified webhook.</div>
  </div>

  if (result?.kind === 'error') return <div className="ci-state bad" role="alert">
    {head}
    <div className="row mt12" style={{ gap: 10 }}><Icon name="warn" size={18} /><div className="strong grow">{result.message}</div></div>
    <div className="ci-actions"><Btn className="ci-btn" onClick={onNext}>Back to search</Btn></div>
  </div>

  // validation card before checking in
  const ok = !!member.bp
  const p = member.bp ?? member.latest
  const pt = member.bpType ?? member.latestType
  return <div className="ci-card" style={{ borderColor: ok ? 'color-mix(in srgb, var(--ok) 35%, var(--line))' : 'color-mix(in srgb, var(--warn) 35%, var(--line))' }}>
    {head}
    <div className="row mt12" style={{ padding: '10px 12px', borderRadius: 10, background: ok ? 'var(--ok-soft)' : 'var(--warn-soft)', gap: 10, color: ok ? 'var(--ok)' : 'var(--warn)' }}>
      <Icon name={ok ? 'checkCircle' : 'warn'} size={18} />
      <span className="strong grow">{ok ? 'Valid for this class' : member.reason}</span>
    </div>
    {p && pt && <dl className="ci-kv">
      <dt>{ok ? 'Pass' : 'Latest pass'}</dt><dd>{pt.name}</dd>
      <dt>Credits</dt><dd className="tnum">{programmes.creditsLabel(p)}</dd>
      <dt>Valid until</dt><dd>{p.expiresAt ? `${endOfDayLabel(p.expiresAt)}, end of day` : 'No expiry'}</dd>
      <dt>Status</dt><dd>{p.status === 'active' ? 'Active' : p.status === 'pending-payment' ? 'Awaiting payment' : p.status === 'expired' ? 'Expired' : 'Cancelled'}</dd>
    </dl>}
    {!p && <div className="small muted mt12">No class pass on file for this person.</div>}
    {ok
      ? <div className="ci-actions"><Btn className="ci-btn" variant="primary" icon="check" perm="classes.checkin" disabled={disabled} onClick={onCheckIn} data-autofocus>Check in</Btn></div>
      : sellActions}
  </div>
}
