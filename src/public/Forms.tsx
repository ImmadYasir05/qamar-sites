// Public multi-step forms. Each completed step saves progress (POST /public/v1/partials) so the team can see
// unfinished applications; leaving early marks the partial abandoned; submitting files it in Command.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { PublicFormKey, Experience } from '@/data/types'
import { useDB, getDB, replaceDB } from '@/data/db'
import { workspace, applications } from '@/services'
import { href } from '@/lib/router'
import { fmtMoney, fmtRange, fmtDate, today } from '@/lib/format'

type Opt = { value: string; label: string; sub?: string }
type FieldDef = { name: string; label: string; type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'radio' | 'checks' | 'checkbox' | 'date'; required?: boolean; options?: Opt[]; hint?: string; placeholder?: string; full?: boolean; autoComplete?: string; min?: string; two?: boolean }
type StepDef = { title: string; intro?: string; fields: FieldDef[]; review?: boolean; note?: ReactNode }
interface FormDef { key: PublicFormKey; eyebrow: string; title: string; lede: ReactNode; steps: StepDef[]; submit: string; experience?: Experience; waitlist?: boolean }
type Values = Record<string, string>

export const FORM_ROUTES: { match: (p: string[]) => boolean; formKey: PublicFormKey; slug: (p: string[]) => string | undefined }[] = [
  { match: p => p[0] === 'apply' && !!p[1], formKey: 'retreat-application', slug: p => p[1] },
  { match: p => p[0] === 'join' && p[1] === 'football', formKey: 'football-registration', slug: () => undefined },
  { match: p => p[0] === 'training', formKey: 'training-application', slug: () => undefined },
  { match: p => p[0] === 'fajr-pass', formKey: 'fajr-pass', slug: () => undefined },
  { match: p => p[0] === 'newsletter', formKey: 'newsletter', slug: () => undefined },
]
const go = (to: string) => href(`/site${to}`)
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const ABOUT: StepDef = {
  title: 'About you', intro: 'So we know who we are speaking with. We only use these details for this request.',
  fields: [
    { name: 'firstName', label: 'First name', type: 'text', required: true, autoComplete: 'given-name' },
    { name: 'lastName', label: 'Last name', type: 'text', required: true, autoComplete: 'family-name' },
    { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email', full: true, hint: 'If you have applied before, use the same email so we can connect your history.' },
    { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel', hint: 'Optional. For a quick call if needed.' },
    { name: 'city', label: 'City', type: 'text', required: true, autoComplete: 'address-level2' },
    { name: 'region', label: 'State or region', type: 'select', required: true, options: [{ value: 'VA', label: 'Virginia' }, { value: 'MD', label: 'Maryland' }, { value: 'DC', label: 'Washington, DC' }, { value: 'Other', label: 'Somewhere else' }] },
  ],
}
const HEARD: FieldDef = { name: 'heard', label: 'How did you hear about us?', type: 'select', options: ['Instagram', 'A friend or family member', 'My masjid', 'A Sahra & Soul event', 'Search', 'Other'].map(v => ({ value: v, label: v })) }
const NEWS: FieldDef = { name: 'newsletter', label: 'Send me the Sahra & Soul newsletter. I can unsubscribe at any time.', type: 'checkbox', full: true }

function buildDef(key: PublicFormKey, ctx: { exp?: Experience; label?: string; passTypes: Opt[]; masjids: Opt[] }): FormDef {
  switch (key) {
    case 'retreat-application': {
      const e = ctx.exp!
      const waitlist = ['Sold out', 'Full', 'Waitlist open'].includes(ctx.label ?? '')
      return {
        key, eyebrow: waitlist ? 'Waitlist application' : 'Application', title: e.title, experience: e, waitlist,
        lede: <>{fmtRange(e.startDate, e.endDate)} · {e.destination}. {waitlist ? 'Places are currently full, so your application joins the waitlist and is read in order.' : 'Every application is read by a person. Nothing is charged until you are accepted.'}</>,
        submit: waitlist ? 'Join the waitlist' : 'Send application',
        steps: [ABOUT,
          { title: 'Your intention', intro: 'There are no right answers. Tell us in your own words.', fields: [
            { name: 'why', label: `Why does ${e.title.split(':')[0]} call to you?`, type: 'textarea', required: true, full: true },
            { name: 'hope', label: 'What do you hope to give, or take home?', type: 'textarea', full: true },
            { ...HEARD, full: true },
          ] },
          { title: 'Group and travel', intro: 'This helps us hold the group well.', fields: [
            { name: 'travelled', label: 'Have you been on a Sahra & Soul retreat before?', type: 'radio', required: true, two: true, full: true, options: [{ value: 'Yes', label: 'Yes' }, { value: 'Not yet', label: 'Not yet' }] },
            { name: 'rooming', label: 'Rooming', type: 'radio', required: true, full: true, options: [{ value: 'Happy to be paired', label: 'Happy to be paired with a sister', sub: 'We pair thoughtfully.' }, { value: 'With a friend', label: 'I would like to room with a friend' }] },
            { name: 'friend', label: 'Friend’s name', type: 'text', hint: 'Only if you would like to room together.' },
            { name: 'notes', label: 'Anything else we should know?', type: 'textarea', full: true, hint: 'Please do not share health, passport or ID details here.' },
          ], note: <div className="ps-callout lock"><strong>Restricted secure workflow (production only).</strong> Passport, health and emergency-contact details are requested only after acceptance, through an approved secure form. This preview never collects them.</div> },
          { title: 'Review', review: true, fields: [NEWS] },
        ],
      }
    }
    case 'academy-interest': {
      const e = ctx.exp
      return {
        key, eyebrow: 'Academy interest · unconfirmed offering', title: e?.title ?? 'Sahra Academy', experience: e,
        lede: 'Sahra Academy offerings are still being confirmed. Register your interest and we will be in touch.', submit: 'Register interest',
        steps: [ABOUT, { title: 'Teaching and review', review: true, fields: [
          { name: 'role', label: 'Which describes you?', type: 'radio', required: true, full: true, options: ['Weekend-school teacher', 'Parent', 'Sunday school helper', 'Other'].map(v => ({ value: v, label: v })) },
          { name: 'ages', label: 'Age group you work with', type: 'select', options: ['Under 6', '6 to 8', '9 to 12', 'Teens', 'Adults'].map(v => ({ value: v, label: v })) },
          { name: 'hope', label: 'What would you love to learn?', type: 'textarea', full: true },
          NEWS,
        ] }],
      }
    }
    case 'training-application': return {
      key, eyebrow: 'Sahra & Strength', title: 'Personal training application', lede: 'One-on-one coaching with Ameena, a NASM Certified Personal Trainer, built around your timeline with weekly check-ins.', submit: 'Send application',
      steps: [ABOUT,
        { title: 'Your goals', fields: [
          { name: 'goal', label: 'Your main goal', type: 'radio', required: true, full: true, two: true, options: ['Build strength', 'Feel fitter day to day', 'Learn to lift with confidence', 'Return to training after a break'].map(v => ({ value: v, label: v })) },
          { name: 'level', label: 'Training experience', type: 'radio', required: true, full: true, options: [{ value: 'New to training', label: 'New to training' }, { value: 'Some experience', label: 'Some experience', sub: 'I train now and then.' }, { value: 'Regular', label: 'I train regularly' }] },
          { name: 'format', label: 'Preferred format', type: 'select', required: true, options: ['In person (Northern Virginia)', 'Online', 'A mix of both'].map(v => ({ value: v, label: v })) },
          { name: 'days', label: 'Days per week you can train', type: 'select', required: true, options: ['1', '2', '3', '4+'].map(v => ({ value: v, label: v })) },
          { name: 'more', label: 'Anything else about your goals?', type: 'textarea', full: true, hint: 'Please do not include medical details here.' },
        ] },
        { title: 'Review', review: true, fields: [NEWS], note: <div className="ps-callout lock"><strong>Health questions are not collected here.</strong> In production, injuries, conditions and medical clearance are handled through an approved secure intake after your consultation.</div> },
      ],
    }
    case 'football-registration': return {
      key, eyebrow: 'Soul Strikers FC · unconfirmed offering', title: 'Register your interest', lede: 'A football club for sisters, beginners welcome. Season dates, venue and fees are still being confirmed, so this registers interest only.', submit: 'Register interest',
      steps: [ABOUT,
        { title: 'Playing', fields: [
          { name: 'level', label: 'Football experience', type: 'radio', required: true, full: true, options: [{ value: 'Never played', label: 'Never played', sub: 'Very welcome.' }, { value: 'Played casually', label: 'Played casually' }, { value: 'Played on a team', label: 'Played on a team' }] },
          { name: 'group', label: 'Group you would like', type: 'select', required: true, options: ['Development', 'Intermediate', 'Not sure yet'].map(v => ({ value: v, label: v })) },
          { name: 'position', label: 'Position you are curious about', type: 'select', options: ['Not sure', 'Goalkeeper', 'Defence', 'Midfield', 'Attack'].map(v => ({ value: v, label: v })) },
          { name: 'volunteer', label: 'Could you help the club?', type: 'checks', full: true, two: true, options: ['Kit lead', 'Carpool lead', 'Photography', 'Match-day setup'].map(v => ({ value: v, label: v })) },
          { ...HEARD, full: true },
        ] },
        { title: 'Review', review: true, fields: [NEWS] },
      ],
    }
    case 'fajr-pass': return {
      key, eyebrow: 'Fajr Move Club', title: 'Get a class pass', lede: 'Class after Fajr at four masjids across Northern Virginia. This preview records your request; no payment is taken.', submit: 'Request pass',
      steps: [ABOUT,
        { title: 'Your pass', fields: [
          { name: 'pass', label: 'Pass', type: 'radio', required: true, full: true, options: ctx.passTypes },
          { name: 'masjid', label: 'Where you will usually come', type: 'select', required: true, options: [...ctx.masjids, { value: 'Different each week', label: 'Different each week' }] },
          { name: 'start', label: 'First class', type: 'date', required: true, min: today() },
        ] },
        { title: 'Review', review: true, fields: [NEWS], note: <div className="ps-callout"><strong>No payment in this preview.</strong> In production you would pay securely at checkout, and your pass appears on the check-in list at the masjid door. Here a pending request is saved for the team.</div> },
      ],
    }
    case 'newsletter':
    default: return {
      key: 'newsletter', eyebrow: 'The newsletter', title: 'Join the collective', lede: 'Early access to tickets, the WhatsApp community invite and reminders worth opening.', submit: 'Join',
      steps: [{ title: 'Your details', fields: [
        ABOUT.fields[0], ABOUT.fields[1], { ...ABOUT.fields[2], hint: undefined },
        { name: 'interests', label: 'I am interested in', type: 'checks', full: true, two: true, options: ['Retreats', 'Fajr Move Club', 'Personal training', 'Soul Strikers FC', 'Sahra Academy'].map(v => ({ value: v, label: v })) },
        { name: 'newsletter', label: 'Yes, send me the Sahra & Soul newsletter. I can unsubscribe at any time.', type: 'checkbox', required: true, full: true },
      ] }],
    }
  }
}

export function PublicForm({ formKey, slug }: { formKey: PublicFormKey; slug?: string }) {
  const ctx = useDB(d => {
    const listing = slug ? workspace.publicApi.listings(d).find(l => l.slug === slug) : undefined
    const exp = listing ? d.experiences.find(e => e.id === listing.experienceId) : undefined
    return {
      listing, exp,
      passTypes: d.passTypes.filter(p => p.active).map(p => ({ value: p.id, label: `${p.name} · ${fmtMoney(p.price)}`, sub: p.description })),
      masjids: d.locations.filter(l => l.kind === 'masjid').map(l => ({ value: l.name, label: l.name })),
    }
  }, [slug])
  if (formKey === 'retreat-application') {
    if (!ctx.listing || !ctx.exp) return <Closed title="Applications aren’t open for this one" body="This experience isn’t published, or it has been taken down. See what is open now." />
    if (!ctx.listing.applicationRequired) return <Closed title="No application needed" body="This event is open registration. Ticketing needs the approved payment integration, so it is not live in this preview." />
  }
  const key = formKey === 'retreat-application' && ctx.exp?.division === 'academy' ? 'academy-interest' : formKey
  const def = buildDef(key, { exp: ctx.exp, label: ctx.listing?.statusLabel, passTypes: ctx.passTypes, masjids: ctx.masjids })
  return <FormRunner def={def} storeKey={`ps:partial:${key}:${slug ?? ''}`} />
}

function Closed({ title, body }: { title: string; body: string }) {
  return <div className="ps-w ps-form-wrap"><div className="ps-form"><p className="ps-eyebrow" style={{ color: 'var(--muted)' }}>Applications</p><h1 className="ps-h2">{title}</h1><p style={{ marginTop: 14, color: 'var(--muted)' }}>{body}</p><a className="ps-btn dark" style={{ marginTop: 24 }} href={go('')}>See what’s open</a></div></div>
}

// Abandonment is deferred a moment so React's development double-mount does not mark a resumed form abandoned.
const pendingAbandon = new Map<string, ReturnType<typeof setTimeout>>()
function flush() { replaceDB(getDB()) } // persist immediately (the store normally debounces saves)

function FormRunner({ def, storeKey }: { def: FormDef; storeKey: string }) {
  const total = def.steps.length
  const init = () => {
    try {
      const id = sessionStorage.getItem(storeKey)
      const p = id ? getDB().partials.find(x => x.id === id) : undefined
      if (p && (p.status === 'in-progress' || p.status === 'abandoned')) return { id: p.id, values: { ...p.answers }, step: Math.min(Math.max(0, p.step - 1), total - 1), resumed: true }
      if (id) sessionStorage.removeItem(storeKey)
    } catch { /* storage blocked */ }
    return { id: undefined as string | undefined, values: {} as Values, step: 0, resumed: false }
  }
  const [s0] = useState(init)
  const [values, setValues] = useState<Values>(s0.values)
  const [step, setStep] = useState(s0.step)
  const [partialId, setPartialId] = useState<string | undefined>(s0.id)
  const [resumed, setResumed] = useState(s0.resumed)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [savedAt, setSavedAt] = useState<string | null>(null)
  const [done, setDone] = useState<ReturnType<typeof applications.submitPublicForm> | null>(null)
  const submitted = useRef(false)
  const idRef = useRef(partialId); idRef.current = partialId
  const top = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => { document.title = `${def.title} · Sahra & Soul 2.0 preview` }, [def.title])
  // Leaving before finishing: mark the saved partial abandoned (on route change, tab close or reload).
  useEffect(() => {
    if (idRef.current) { clearTimeout(pendingAbandon.get(idRef.current)); pendingAbandon.delete(idRef.current) }
    const onUnload = () => { if (idRef.current && !submitted.current) { applications.markAbandoned(idRef.current); flush() } }
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('beforeunload', onUnload)
      const id = idRef.current
      if (id && !submitted.current) pendingAbandon.set(id, setTimeout(() => { pendingAbandon.delete(id); applications.markAbandoned(id) }, 400))
    }
  }, [])

  const cur = def.steps[step]
  const set = (name: string, v: string) => { setValues(x => ({ ...x, [name]: v })); if (errors[name]) setErrors(e => { const n = { ...e }; delete n[name]; return n }) }
  const validate = (st: StepDef) => {
    const errs: Record<string, string> = {}
    for (const f of st.fields) {
      const v = (values[f.name] ?? '').trim()
      if (f.required && !v) errs[f.name] = f.type === 'checkbox' ? 'Please tick this box to continue.' : f.type === 'radio' || f.type === 'select' ? 'Please choose one.' : 'Please fill this in.'
      else if (f.type === 'email' && v && !EMAIL_RE.test(v)) errs[f.name] = 'That email doesn’t look quite right.'
      else if (f.type === 'tel' && v && !/^[+\d][\d\s().-]{6,}$/.test(v)) errs[f.name] = 'Enter a phone number, or leave it blank.'
      else if (f.type === 'date' && v && f.min && v < f.min) errs[f.name] = `Choose ${fmtDate(f.min, { year: true })} or later.`
    }
    if (st.fields.some(f => f.name === 'friend') && values.rooming === 'With a friend' && !values.friend?.trim()) errs.friend = 'Add your friend’s name, or choose to be paired.'
    return errs
  }
  const focusFirstError = () => setTimeout(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 20)
  const scrollTop = () => top.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  const name = [values.firstName, values.lastName].filter(Boolean).join(' ') || undefined
  const snapshot = (): Values => ({ ...values, ...(def.experience ? { experience: def.experience.title } : {}) })

  const next = () => {
    const errs = validate(cur)
    setErrors(errs)
    if (Object.keys(errs).length) { focusFirstError(); return }
    if (step === total - 1) return submit()
    // Save progress after each completed step (POST /public/v1/partials in production).
    const id = applications.savePartial({ id: partialId, formKey: def.key, step: step + 2, answers: snapshot(), name, email: values.email?.trim() || undefined })
    setPartialId(id); try { sessionStorage.setItem(storeKey, id) } catch { /* ignore */ }
    setSavedAt(new Date().toISOString())
    setStep(step + 1); scrollTop()
  }
  const back = () => { setErrors({}); setStep(Math.max(0, step - 1)); scrollTop() }
  const startOver = () => {
    if (partialId) applications.markAbandoned(partialId)
    try { sessionStorage.removeItem(storeKey) } catch { /* ignore */ }
    setPartialId(undefined); setValues({}); setStep(0); setResumed(false); setErrors({}); setSavedAt(null)
  }
  const display = (f: FieldDef, v: string) => {
    if (f.type === 'checkbox') return v === 'true' ? 'Yes' : 'No'
    if (f.options) return v.split('|').filter(Boolean).map(x => f.options!.find(o => o.value === x)?.label ?? x).join(', ')
    if (f.type === 'date' && v) return fmtDate(v, { year: true })
    return v
  }
  const allFields = def.steps.flatMap(st => st.fields)
  const submit = () => {
    const person = { firstName: values.firstName.trim(), lastName: values.lastName.trim(), email: values.email.trim().toLowerCase(), city: values.city?.trim(), region: values.region, phone: values.phone?.trim() || undefined, newsletter: values.newsletter === 'true' }
    const answers = [
      ...(def.experience ? [{ q: 'Experience', a: def.experience.title }] : []),
      ...allFields.filter(f => !ABOUT.fields.some(a => a.name === f.name) && f.name !== 'newsletter' && (values[f.name] ?? '') !== '').map(f => ({ q: f.label, a: display(f, values[f.name]) })),
      ...(def.waitlist ? [{ q: 'Waitlist', a: 'Applied while places were full' }] : []),
      ...(def.key === 'fajr-pass' ? [{ q: 'Payment', a: 'None taken (demonstration). Pending pass request.' }] : []),
    ]
    submitted.current = true
    const out = applications.submitPublicForm({ formKey: def.key, partialId, experienceId: def.experience?.id, person, answers })
    try { sessionStorage.removeItem(storeKey) } catch { /* ignore */ }
    flush()
    setDone(out); scrollTop()
  }

  if (done) return <div className="ps-w ps-form-wrap" ref={top}><div className="ps-form"><div className="ps-card-form ps-done" role="status">
    <p className="ps-eyebrow" style={{ color: 'var(--muted)' }}>{def.eyebrow}</p>
    <h1 className="ps-h2s">{def.key === 'newsletter' ? `Welcome, ${values.firstName}.` : def.key === 'fajr-pass' ? 'Request received.' : `Thank you, ${values.firstName}.`}</h1>
    <p style={{ marginTop: 14, color: 'var(--muted)', maxWidth: 520, marginInline: 'auto' }}>{
      def.key === 'newsletter' ? 'You are on the list. In production a welcome email would follow; in this preview nothing is sent.'
      : def.key === 'fajr-pass' ? 'Your pass request is saved for the team. No payment was taken, and no confirmation email is sent from this preview.'
      : `Your ${def.waitlist ? 'waitlist application' : def.key === 'football-registration' || def.key === 'academy-interest' ? 'interest' : 'application'} is in. Every one is read by a person, and nothing is decided automatically.`}</p>
    {done.ref && <div className="ref">Reference {done.ref}</div>}
    {done.matched && <p className="ps-note">We matched this to your existing record by email.</p>}
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 22 }}>
      <a className="ps-btn dark" href={href(done.applicationId ? `/applications/${done.applicationId}` : `/community/${done.contactId}`)}>See it arrive in Command <span className="ar" aria-hidden="true">→</span></a>
      <a className="ps-btn line" href={go('')}>Back to the homepage</a>
    </div>
    <p className="ps-note" style={{ marginTop: 18 }}>Demonstration only: saved to the fictional demo data in this browser.</p>
  </div></div></div>

  return <div className="ps-w ps-form-wrap" ref={top} style={{ scrollMarginTop: 48 }}>
    <div className="ps-form">
      {def.experience ? <a className="ps-note" href={go(`/experience/${def.experience.slug}`)}>← {def.experience.title}</a> : <a className="ps-note" href={go('')}>← Sahra &amp; Soul</a>}
      <p className="ps-eyebrow" style={{ color: 'var(--rust)', marginTop: 20 }}>{def.eyebrow}</p>
      <h1 className="ps-h2" style={{ fontSize: 'clamp(34px,6vw,58px)' }}>{def.title}</h1>
      <p style={{ marginTop: 12, color: 'var(--muted)', maxWidth: 620 }}>{def.lede}</p>

      {total > 1 && <ol className="ps-steps" aria-label="Progress">{def.steps.map((st, i) => <li key={st.title} className={i === step ? 'on' : i < step ? 'done' : ''} aria-current={i === step ? 'step' : undefined}>
        {i < step ? <button onClick={() => { setErrors({}); setStep(i) }} aria-label={`Back to step ${i + 1}: ${st.title}`}><span className="bar" /><span className="lab">{i + 1}. {st.title}</span></button> : <><span className="bar" /><span className="lab">{i + 1}. {st.title}</span></>}
      </li>)}</ol>}
      {resumed && step > 0 && <div className="ps-callout" role="status">Welcome back. We kept your answers from earlier. <button className="ps-linkbtn" onClick={startOver}>Start over</button></div>}

      <form ref={formRef} className="ps-card-form" key={step} noValidate onSubmit={e => { e.preventDefault(); next() }} aria-labelledby="ps-step-h">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}><h2 id="ps-step-h">{cur.title}</h2>{total > 1 && <span className="ps-note">Step {step + 1} of {total}</span>}</div>
        {cur.intro && <p className="ps-hint" style={{ marginTop: 6 }}>{cur.intro}</p>}
        {cur.review && <dl className="ps-review">{def.steps.slice(0, -1).flatMap((st, si) => st.fields.filter(f => values[f.name]).map(f => <div key={f.name}><dt>{f.label} <button type="button" className="ps-linkbtn" style={{ fontSize: 12 }} onClick={() => setStep(si)}>Edit</button></dt><dd>{display(f, values[f.name])}</dd></div>))}</dl>}
        <div className="ps-grid">{cur.fields.map(f => <FieldView key={f.name} f={f} value={values[f.name] ?? ''} error={errors[f.name]} onChange={v => set(f.name, v)} />)}</div>
        {cur.note}
        <div className="ps-actions">
          {step > 0 ? <button type="button" className="ps-btn line sm" onClick={back}>Back</button> : <span />}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {savedAt && step < total - 1 && <span className="ps-saved" aria-live="polite">Progress saved</span>}
            <button type="submit" className="ps-btn dark">{step === total - 1 ? def.submit : 'Continue'} <span className="ar" aria-hidden="true">→</span></button>
          </div>
        </div>
      </form>
      <p className="ps-note" style={{ marginTop: 14, textAlign: 'center' }}>{total > 1 ? 'Your progress is saved after each step. ' : ''}Demonstration preview: nothing is sent or charged.</p>
    </div>
  </div>
}

function FieldView({ f, value, error, onChange }: { f: FieldDef; value: string; error?: string; onChange: (v: string) => void }) {
  const id = `ps-f-${f.name}`
  const describe = error ? `${id}-err` : f.hint ? `${id}-hint` : undefined
  const label = <>{f.label}{!f.required && f.type !== 'checkbox' && f.type !== 'checks' && <span className="opt"> (optional)</span>}</>
  const foot = <>{error ? <span className="ps-err" id={`${id}-err`}>{error}</span> : f.hint && <span className="ps-hint" id={`${id}-hint`}>{f.hint}</span>}</>
  const cls = `ps-field${error ? ' bad' : ''}${f.full ? ' full' : ''}`
  if (f.type === 'radio' || f.type === 'checks') {
    const sel = value.split('|').filter(Boolean)
    return <fieldset className={cls} aria-describedby={describe}>
      <legend>{label}</legend>
      <div className={`ps-opts${f.two ? ' two' : ''}`} style={{ marginTop: 6 }}>{f.options!.map((o, i) => <label key={o.value} className="ps-opt">
        <input type={f.type === 'radio' ? 'radio' : 'checkbox'} name={f.name} value={o.value} checked={sel.includes(o.value)} aria-invalid={error && i === 0 ? true : undefined}
          onChange={e => onChange(f.type === 'radio' ? o.value : (e.target.checked ? [...sel, o.value] : sel.filter(x => x !== o.value)).join('|'))} />
        <span>{o.label}{o.sub && <span className="s">{o.sub}</span>}</span>
      </label>)}</div>
      {foot}
    </fieldset>
  }
  if (f.type === 'checkbox') return <div className={cls}>
    <label className="ps-opt" htmlFor={id}><input id={id} type="checkbox" checked={value === 'true'} aria-invalid={error ? true : undefined} aria-describedby={describe} onChange={e => onChange(e.target.checked ? 'true' : '')} /><span>{f.label}</span></label>
    {foot}
  </div>
  const common = { id, value, 'aria-invalid': error ? true : undefined, 'aria-describedby': describe, 'aria-required': f.required || undefined, className: 'ps-in', autoComplete: f.autoComplete }
  return <div className={cls}>
    <label htmlFor={id}>{label}</label>
    {f.type === 'textarea' ? <textarea {...common} rows={4} onChange={e => onChange(e.target.value)} placeholder={f.placeholder} />
      : f.type === 'select' ? <select {...common} onChange={e => onChange(e.target.value)}><option value="">Choose</option>{f.options!.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      : <input {...common} type={f.type} min={f.min} inputMode={f.type === 'tel' ? 'tel' : f.type === 'email' ? 'email' : undefined} onChange={e => onChange(e.target.value)} placeholder={f.placeholder} />}
    {foot}
  </div>
}
