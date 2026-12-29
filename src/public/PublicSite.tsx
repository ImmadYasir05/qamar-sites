// Sahra & Soul 2.0: a clearly labelled, fictional preview of the customer-facing site, rendered outside the
// admin shell at #/site/... and driven by the same store through workspace.publicApi (published content only).
import { useEffect, useState, type ReactNode } from 'react'
import { useDB } from '@/data/db'
import { workspace } from '@/services'
import { href } from '@/lib/router'
import { fmtRange, fmtDate, fmtMoney, dateInTz, timeInTz, today, weekdayName, weekday, fmtTzAbbr } from '@/lib/format'
import { SITE_CSS } from './siteCss'
import { PublicForm, FORM_ROUTES } from './Forms'

type Listing = ReturnType<typeof workspace.publicApi.listings>[number]

export default function PublicSite({ parts, query }: { parts: string[]; query: URLSearchParams }) {
  const [a, b] = parts
  const key = parts.join('/')
  useEffect(() => {
    const s = query.get('s')
    const t = setTimeout(() => { if (s) document.getElementById(`ps-${s}`)?.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0) }, 30)
    return () => clearTimeout(t)
  }, [key, query])
  useEffect(() => { const prev = document.title; return () => { document.title = prev } }, [])
  const preview = query.get('preview') === '1'
  let page: ReactNode
  let dark = false
  if (!a) { page = <Home />; dark = true }
  else if (a === 'experience' && b) { page = <ExperiencePage slug={b} preview={preview} />; dark = true }
  else if (a === 'page' && b) page = <ContentPage slug={b} preview={preview} />
  else {
    const route = FORM_ROUTES.find(r => r.match(parts))
    page = route ? <PublicForm key={key} formKey={route.formKey} slug={route.slug(parts)} /> : <NotFound />
  }
  return <div className="ps">
    <style>{SITE_CSS}</style>
    <div className="ps-demo" role="note"><div className="ps-w"><i aria-hidden="true" /><span>Demonstration preview of Sahra &amp; Soul 2.0 · fictional data · not the live site · nothing is sent or charged</span><a href={href('/website')}>Back to Command</a></div></div>
    <Header dark={dark} />
    <main id="ps-main">{page}</main>
    <Footer />
  </div>
}

export const go = (to: string) => href(`/site${to}`)
export function scrollToSection(id: string) {
  if (window.location.hash.replace(/\?.*/, '') !== '#/site') { window.location.hash = `#/site?s=${id}`; return }
  document.getElementById(`ps-${id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
}

function Header({ dark }: { dark: boolean }) {
  const [open, setOpen] = useState(false)
  useEffect(() => { const h = () => setOpen(false); window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h) }, [])
  const nav = (id: string) => () => { setOpen(false); scrollToSection(id) }
  return <header className={`ps-hdr${dark ? ' dark' : ''}`}>
    <div className="ps-w" style={{ position: 'relative' }}>
      <div className="ps-bar">
        <a className="ps-brand" href={go('')} aria-label="Sahra and Soul home">SAHRA&amp;SOUL</a>
        <nav className="ps-links" aria-label="Main">
          <button onClick={nav('retreats')}>Retreats</button>
          <button onClick={nav('fajr')}>Fajr Move Club</button>
          <a href={go('/training')}>Training</a>
          <button onClick={nav('faq')}>FAQ</button>
        </nav>
        <div className="row" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <a className={`ps-btn sm ${dark ? 'light' : 'dark'}`} href={go('/newsletter')}>Join free</a>
          <button className="ps-burger" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">{open ? <path d="M4 4l10 10M14 4L4 14" /> : <path d="M3 6h12M3 12h12" />}</svg>
          </button>
        </div>
      </div>
      {open && <div className="ps-menu" role="menu">
        <button onClick={nav('retreats')}>Retreats</button>
        <button onClick={nav('fajr')}>Fajr Move Club</button>
        <a href={go('/training')}>Personal training</a>
        <a href={go('/join/football')}>Soul Strikers FC</a>
        <a href={go('/newsletter')}>Join the newsletter</a>
      </div>}
    </div>
  </header>
}

function Footer() {
  return <footer className="ps-foot"><div className="ps-w">
    <div className="ps-brand">SAHRA&amp;SOUL</div>
    <p className="ps-it" style={{ fontSize: 22, color: '#C9C2B4', marginTop: 8 }}>Where y(our) potential is vast.</p>
    <p style={{ marginTop: 22, maxWidth: 640 }}>A demonstration of the Sahra &amp; Soul 2.0 platform with fictional data. It is not sahraandsoul.com: forms save into the demo only, no email is sent and nothing is charged.</p>
    <p style={{ marginTop: 14 }}><a href={href('/website')} style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Back to Command</a></p>
  </div></footer>
}

// ---------------------------------------------------------------- home
function Home() {
  const data = useDB(d => ({
    hero: workspace.publicApi.page('home-hero', d),
    listings: workspace.publicApi.listings(d).filter(l => !l.endDate || l.endDate >= today()),
    fajr: workspace.publicApi.page('fajrmoveclub', d),
    classes: workspace.publicApi.schedule(d),
    passTypes: d.passTypes.filter(p => p.active),
    strength: workspace.publicApi.page('sahra-and-strength', d),
    strikers: workspace.publicApi.page('soul-strikers-fc', d),
    academy: workspace.publicApi.page('sahra-academy', d),
    faqs: d.content.filter(c => c.type === 'faq' && c.status === 'published').sort((x, y) => x.order - y.order),
  }))
  useEffect(() => { document.title = 'Sahra & Soul 2.0 · Demonstration preview' }, [])
  const tagline = data.hero?.excerpt ?? 'Where y(our) potential is vast.'
  const words = 'FAITH ✦ STRENGTH ✦ ADVENTURE ✦ RESILIENCE ✦ '
  return <>
    <section className="ps-hero">
      <div className="ps-stars" aria-hidden="true" />
      <div className="ps-w">
        <p className="ps-eyebrow ps-rise" style={{ color: 'var(--gold)' }}>{data.hero?.fields?.eyebrow ? `${data.hero.fields.eyebrow} · ` : ''}Women's strength and wellness collective</p>
        <h1 className="ps-h1 ps-rise d2"><Tagline text={tagline} /></h1>
        <p className="lede ps-rise d3">{data.hero?.body}</p>
        <div className="ps-hero-cta ps-rise d3">
          <button className="ps-btn light" onClick={() => scrollToSection('retreats')}>{data.hero?.fields?.cta ?? 'Upcoming retreats'} <span className="ar" aria-hidden="true">→</span></button>
          <a className="ps-btn ghost" href={go('/newsletter')}>Join free</a>
        </div>
        <div className="ps-hero-foot"><span>DMV &amp; worldwide</span><span>Retreats · Training · Football · Academy</span></div>
      </div>
      <div className="ps-marquee" aria-hidden="true"><div className="ps-track"><span>{words.repeat(3)}</span><span>{words.repeat(3)}</span></div></div>
    </section>

    <section className="ps-sec" id="ps-retreats" style={{ scrollMarginTop: 48 }}><div className="ps-w">
      <div className="ps-sec-h"><div><p className="ps-eyebrow" style={{ color: 'var(--muted)' }}>Retreats &amp; experiences</p><h2 className="ps-h2">Upcoming</h2></div><p className="ps-note" style={{ maxWidth: 360 }}>Places are intentionally limited. Many experiences are by application so every group can be held well.</p></div>
      {data.listings.length ? <div className="ps-rows">{data.listings.map(l => <ListingRow key={l.slug} l={l} />)}</div> : <p className="ps-note">New experiences are announced in the newsletter first.</p>}
    </div></section>

    <section id="ps-fajr" style={{ scrollMarginTop: 48 }}><div className="ps-w">
      <div className="ps-panel dark">
        <span className="ps-pill on-dark">Sahra &amp; Strength</span>
        <h2 className="ps-h2s" style={{ marginTop: 20 }}>Fajr Move Club</h2>
        <p className="ps-it" style={{ fontSize: 'clamp(22px,3vw,30px)', color: 'var(--gold)', marginTop: 10 }}>{data.fajr?.excerpt ?? 'Class after Fajr at masjids across Northern Virginia.'}</p>
        <div className="ps-cols">
          <div>
            <p className="ps-lbl">Next classes</p>
            {data.classes.length ? <ul className="ps-list">{data.classes.slice(0, 6).map(c => <li key={c.start}><span className="t">{weekdayName(weekday(dateInTz(c.start)))} {fmtDate(dateInTz(c.start), { year: false })}</span><span style={{ flex: 1 }}>{c.location}<span style={{ display: 'block', fontSize: 12.5, color: '#8E877A' }}>about {timeInTz(c.start)} · after Fajr <Mark ok={c.verified} light /></span></span></li>)}</ul> : <p style={{ color: '#C9C2B4' }}>The next schedule is announced soon.</p>}
            <p style={{ marginTop: 14, fontSize: 13.5, color: '#A9A293' }}>{data.fajr?.body}</p>
          </div>
          <div>
            <p className="ps-lbl">Passes</p>
            <div className="ps-cards" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>{data.passTypes.map(p => <div key={p.id} className="ps-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}><h3 style={{ margin: 0, fontSize: 18 }}>{p.name}</h3><span style={{ fontWeight: 300, fontSize: 28, letterSpacing: '-.02em' }}>{fmtMoney(p.price)}</span></div>
              <p style={{ marginTop: 6, fontSize: 14 }}>{p.description}</p>
            </div>)}</div>
            <a className="ps-btn light" style={{ marginTop: 18 }} href={go('/fajr-pass')}>Get a pass <span className="ar" aria-hidden="true">→</span></a>
            <p style={{ marginTop: 10, fontSize: 12.5, color: '#8E877A' }}>Prices as listed on the Fajr Move Club page. No payment is taken in this preview.</p>
          </div>
        </div>
      </div>
    </div></section>

    <section className="ps-sec" id="ps-divisions" style={{ scrollMarginTop: 48 }}><div className="ps-w">
      <p className="ps-eyebrow" style={{ color: 'var(--muted)' }}>One collective</p>
      <h2 className="ps-h2" style={{ marginBottom: 34 }}>Find your way in</h2>
      <div className="ps-cards">
        <div className="ps-card light">
          <span className="ps-pill">Sahra &amp; Strength</span>
          <h3 style={{ marginTop: 18 }}>{data.strength?.title ?? 'Personal training'}</h3>
          <p>{data.strength?.excerpt ?? 'One-on-one coaching with Ameena.'}</p>
          <a className="ps-btn dark sm" style={{ marginTop: 20 }} href={go('/training')}>Apply for training</a>
        </div>
        <div className="ps-card light">
          <span className="ps-pill">Soul Strikers FC <span style={{ opacity: .6 }}>· unconfirmed</span></span>
          <h3 style={{ marginTop: 18 }}>{data.strikers?.title ?? 'Football for sisters'}</h3>
          <p>{data.strikers?.excerpt ?? 'A football club for sisters, beginners welcome. Season details are still to be confirmed.'}</p>
          <a className="ps-btn line sm" style={{ marginTop: 20 }} href={go('/join/football')}>Register interest</a>
        </div>
        <div className="ps-card light">
          <span className="ps-pill">Sahra Academy <span style={{ opacity: .6 }}>· unconfirmed</span></span>
          <h3 style={{ marginTop: 18 }}>{data.academy?.title ?? 'Learning, for every age'}</h3>
          <p>{data.academy?.excerpt ?? 'Educational experiences and resources are being planned. Join the newsletter to hear first.'}</p>
          <a className="ps-btn line sm" style={{ marginTop: 20 }} href={go('/newsletter')}>Hear first</a>
        </div>
      </div>
    </div></section>

    {data.faqs.length > 0 && <section className="ps-sec" id="ps-faq" style={{ paddingTop: 0, scrollMarginTop: 48 }}><div className="ps-w">
      <div className="ps-panel sand">
        <p className="ps-eyebrow" style={{ color: 'var(--muted)' }}>Questions</p>
        <h2 className="ps-h2s">Good to know</h2>
        <div className="ps-faq" style={{ marginTop: 22, borderTop: '1px solid #CFC2AE' }}>{data.faqs.map(f => <details key={f.id}><summary>{f.title}</summary><p>{f.body}</p></details>)}</div>
      </div>
    </div></section>}

    <section style={{ background: 'var(--night)', color: 'var(--paper)' }}><div className="ps-w" style={{ padding: '72px 20px' }}>
      <p className="ps-eyebrow" style={{ color: 'var(--gold)' }}>The newsletter</p>
      <h2 className="ps-h2" style={{ maxWidth: 760 }}>Be first to hear about the next journey.</h2>
      <p style={{ color: '#C9C2B4', marginTop: 16, maxWidth: 560 }}>Early access to tickets, the WhatsApp community invite and reminders worth opening. Unsubscribe any time.</p>
      <a className="ps-btn light" style={{ marginTop: 28 }} href={go('/newsletter')}>Join free <span className="ar" aria-hidden="true">→</span></a>
    </div></section>
  </>
}
function Tagline({ text }: { text: string }) {
  const i = text.indexOf('(our)')
  if (i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<span className="gold">(our)</span>{text.slice(i + 5)}</>
}
export function Mark({ ok, light, what }: { ok: boolean; light?: boolean; what?: string }) {
  return <span className={`ps-mark${ok ? '' : ' demo'}`} style={light ? { color: ok ? 'var(--gold)' : '#8E877A' } : undefined} title={ok ? `${what ?? 'Checked'} against sahraandsoul.com on Dec 29, 2026` : 'Fictional demonstration detail'}>{ok ? 'Verified' : 'Demo'}</span>
}
function ListingRow({ l }: { l: Listing }) {
  return <a className="ps-row" href={go(`/experience/${l.slug}`)}>
    <span className="d">{l.startDate && l.endDate ? fmtRange(l.startDate, l.endDate) : 'Dates to come'}</span>
    <span className="n">{l.title}</span>
    <span className="go" aria-hidden="true">→</span>
    <span className="m">
      <span className={`ps-pill${l.statusLabel === 'Sold out' || l.statusLabel === 'Full' ? ' gold' : ''}`}>{l.statusLabel}</span>
      {l.placesLeft !== undefined && <span className="ps-pill gold">{l.placesLeft === 0 ? 'No places left' : `${l.placesLeft} place${l.placesLeft === 1 ? '' : 's'} left`}</span>}
      {l.destination && <span>{l.destination}</span>}
      <span>· {l.isFree ? 'Free' : l.price ? fmtMoney(l.price) : 'Price to come'}</span>
      <Mark ok={l.verified} what="Title, place and dates checked" />
    </span>
  </a>
}

// ---------------------------------------------------------------- experience detail
function ExperiencePage({ slug, preview }: { slug: string; preview: boolean }) {
  const r = useDB(d => {
    const listing = workspace.publicApi.listings(d).find(l => l.slug === slug)
    const draftEntry = !listing && preview ? d.content.find(c => c.slug === slug && (c.type === 'experience' || c.type === 'event')) : undefined
    const expId = listing?.experienceId ?? draftEntry?.linkedExperienceId
    const e = d.experiences.find(x => x.id === expId)
    return { listing, draftEntry, e, itinerary: expId ? workspace.publicApi.itinerary(expId, d) : null }
  }, [slug, preview])
  useEffect(() => { document.title = `${r.listing?.title ?? r.draftEntry?.title ?? 'Not found'} · Sahra & Soul 2.0 preview` }, [r.listing?.title, r.draftEntry?.title])
  if (!r.listing && !r.draftEntry) return <NotFound body="This experience isn’t published. Drafts only appear to staff through Preview in Command." />
  const title = r.listing?.title ?? r.draftEntry!.title
  const excerpt = r.listing?.excerpt ?? r.draftEntry!.excerpt
  const body = r.listing?.body ?? r.draftEntry!.body
  const e = r.e
  const status = r.listing?.statusLabel ?? 'Draft'
  const full = status === 'Sold out' || status === 'Full' || status === 'Waitlist open'
  const apply = e?.applicationRequired ?? r.listing?.applicationRequired
  const price = r.listing ? (r.listing.isFree ? 'Free' : r.listing.price ? fmtMoney(r.listing.price) : 'To come') : e?.isFree ? 'Free' : e?.price ? fmtMoney(e.price) : 'To come'
  const verified = r.listing?.verified ?? !!e?.verification.verified
  const tzNote = e && e.timezone !== 'America/New_York' ? ` · times in local time (${fmtTzAbbr(`${e.startDate}T12:00:00Z`, e.timezone)})` : ''
  return <>
    {r.draftEntry && <div className="ps-ribbon">Draft preview for staff · not visible to the public</div>}
    <section className="ps-dhero"><div className="ps-stars" aria-hidden="true" /><div className="ps-w" style={{ position: 'relative' }}>
      <a href={go('')} className="ps-note" style={{ color: '#A9A293' }}>← All experiences</a>
      <p className="ps-eyebrow" style={{ color: 'var(--gold)', marginTop: 22 }}>{e?.category ?? 'Experience'}{e?.destination ? ` · ${e.destination}` : ''}</p>
      <h1 className="ps-h1 ps-rise">{title}</h1>
      <div className="ps-dmeta ps-rise d2">
        {e && <span>{fmtRange(e.startDate, e.endDate)}{e.startTime ? ` · ${e.startTime}–${e.endTime}` : ''}</span>}
        <span className={`ps-pill on-dark${full ? ' gold' : ''}`}>{status}</span>
        {r.listing?.placesLeft !== undefined && <span className="ps-pill on-dark gold">{r.listing.placesLeft} left</span>}
        <Mark ok={verified} light what="Title, place and dates checked" />
      </div>
    </div></section>
    <div className="ps-w"><div className="ps-detail">
      <article>
        {excerpt && <p className="ps-lead">{excerpt}</p>}
        <div className="ps-prose">{body.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
        <dl className="ps-facts">
          {e && <div><dt>Dates</dt><dd>{fmtRange(e.startDate, e.endDate)} <Mark ok={verified} /></dd></div>}
          {e?.destination && <div><dt>Where</dt><dd>{e.destination}</dd></div>}
          <div><dt>Price</dt><dd>{price}{verified && price !== 'Free' && price !== 'To come' && <> <Mark ok={false} /></>}</dd></div>
          <div><dt>How to join</dt><dd>{apply ? 'By application' : 'Open registration'}</dd></div>
          {e?.applicationDeadline && apply && <div><dt>Applications close</dt><dd>{fmtDate(e.applicationDeadline, { year: true })}</dd></div>}
        </dl>
        <h2 className="ps-h2s" style={{ fontSize: 'clamp(26px,4vw,40px)', margin: '40px 0 14px' }}>The days</h2>
        {r.itinerary?.length ? <>
          <p className="ps-note" style={{ marginBottom: 14 }}>A shape of the journey{tzNote}. Final timings are shared with the group.</p>
          {r.itinerary.map((day, i) => <div key={i} className="ps-day">
            <h4><span>Day {i + 1} · {fmtDate(day.date, { year: false })}</span>{day.title}</h4>
            {day.blocks.map((b, k) => <div key={k} className="ps-blk"><span className="t">{b.start}–{b.end}</span><span>{b.title}{b.location && <span className="ps-note" style={{ display: 'block' }}>{b.location}</span>}{b.note && <span className="ps-note" style={{ display: 'block', color: 'var(--rust)' }}>{b.note}</span>}</span></div>)}
          </div>)}
        </> : <p className="ps-note">The day-by-day itinerary is shared once it is finalised. Accepted participants receive it in their welcome pack.</p>}
      </article>
      <aside className="ps-aside" aria-label="Join this experience">
        <p className="ps-lbl" style={{ color: 'var(--muted)' }}>{apply ? 'By application' : 'Registration'}</p>
        <div className="price">{price}</div>
        {e?.deposit && apply && <p className="ps-note" style={{ marginTop: 6 }}>{fmtMoney(e.deposit)} deposit after acceptance</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '16px 0' }}><span className={`ps-pill${full ? ' gold' : ''}`}>{status}</span>{r.listing?.placesLeft !== undefined && <span className="ps-pill gold">{r.listing.placesLeft} places left</span>}</div>
        {apply ? <>
          {r.draftEntry ? <button className="ps-btn dark block" disabled>Apply</button> : <a className="ps-btn dark block" href={go(`/apply/${slug}`)}>{full ? 'Join the waitlist' : 'Apply'} <span className="ar" aria-hidden="true">→</span></a>}
          <p className="ps-note" style={{ marginTop: 12 }}>Every application is read by a person. Nothing is charged until you are accepted.</p>
        </> : <p className="ps-note">Ticketing for open events needs the approved payment integration, so registration is not live in this preview. Retreat applications are.</p>}
        {r.draftEntry && <p className="ps-note" style={{ marginTop: 12, color: 'var(--rust)' }}>Draft: applications open once it is published.</p>}
      </aside>
    </div></div>
  </>
}

function ContentPage({ slug, preview }: { slug: string; preview: boolean }) {
  const c = useDB(d => workspace.publicApi.page(slug, d) ?? (preview ? d.content.find(x => x.slug === slug) : undefined), [slug, preview])
  useEffect(() => { document.title = `${c?.title ?? 'Not found'} · Sahra & Soul 2.0 preview` }, [c?.title])
  if (!c) return <NotFound />
  return <>
    {c.status !== 'published' && <div className="ps-ribbon">Draft preview for staff · not visible to the public</div>}
    <div className="ps-w" style={{ padding: '56px 20px 80px', maxWidth: 820 }}>
      <p className="ps-eyebrow" style={{ color: 'var(--muted)' }}>{c.type === 'journal' ? 'Journal' : c.type[0].toUpperCase() + c.type.slice(1)}</p>
      <h1 className="ps-h2" style={{ marginBottom: 20 }}>{c.title}</h1>
      {c.excerpt && <p className="ps-lead">{c.excerpt}</p>}
      <div className="ps-prose">{c.body.split(/\n\s*\n/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div>
    </div>
  </>
}

function NotFound({ body = 'The page you were looking for isn’t here.' }: { body?: string }) {
  return <div className="ps-w" style={{ padding: '80px 20px', minHeight: '50vh' }}>
    <p className="ps-eyebrow" style={{ color: 'var(--muted)' }}>Not found</p>
    <h1 className="ps-h2">Nothing here yet.</h1>
    <p style={{ marginTop: 16, color: 'var(--muted)', maxWidth: 520 }}>{body}</p>
    <a className="ps-btn dark" style={{ marginTop: 26 }} href={go('')}>Back to the homepage</a>
  </div>
}
